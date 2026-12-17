// Turns open decisions into a short, ranked list of questions.
// Questions are written by templates (our code), not by the AI.

import { checklistFor, decisionDef, forNoun, projectNoun } from "./checklist";
import { isShortTime } from "./rules";
import { businessQuestions } from "./business";
import type { DecisionState, Item, ProjectType, Question } from "./types";

export const SHOW_FIRST = 5;
export const MAX_QUESTIONS = 8;
/** Up to two business-type questions may be added on top (see business.ts). */
export const MAX_WITH_BUSINESS = 10;

// Words that leave a list open: “doctors’ names, beds availability, etc”.
const OPEN_LIST = /^(etc|and so on|and more|a few|several|lots of|a lot of|kuch)$/i;

const clean = (q: string) => q.trim().replace(/[.,!?;:]+$/, "");

/** The client's words for a question, or null if they're too long to quote nicely. */
function quoteList(items: Item[]): string | null {
  // Only words that really are in the client's text: an AI quote that failed the
  // quote check (e.g. “•8,000” for “₹8,000”) must never be put in the client's mouth.
  const words = [...new Set(items.filter((i) => i.verified).flatMap((i) => (i.spans.length ? i.spans.map((s) => s.text) : i.quotes).map(clean)))].slice(0, 2);
  if (!words.length || words.some((w) => w.length > 45)) return null;
  return words.map((w) => `“${w}”`).join(" and ");
}

export function buildQuestions(items: Item[], states: DecisionState[], request = "", type: ProjectType = "website"): Question[] {
  const qs: Question[] = [];
  const noun = projectNoun(items, type);
  const tension = items.find((i) => i.tension && i.label === "unclear" && !i.superseded);
  // Once the client (or the user) has given a real budget later, the clash question has done its job.
  const budgetAnsweredLater = items.some(
    (i) => i.decision === "budget" && i.label === "confirmed" && !i.superseded && (i.source === "reply" || i.source === "user" || i.edited),
  );
  if (tension && !budgetAnsweredLater) {
    // Quote a feature the client clearly asked for, never a vague word like “somehow”.
    const featureQuote = items
      .filter((i) => i.decision === "features" && i.label === "confirmed" && i.verified && !i.superseded)
      .flatMap((i) => (i.spans.length ? i.spans.map((s) => s.text) : i.quotes).map(clean))
      .find((q) => q.length <= 45);
    const what = featureQuote ? `the features you asked for (like “${featureQuote}”)` : "all the features you asked for";
    qs.push({
      id: "q-tension",
      decision: "budget",
      tier: 1,
      text: `If the budget is tight, what matters most to you: the deadline, or ${what}?`,
      examples: ["The deadline", "The features", "Let’s discuss"],
    });
  }

  for (const s of states) {
    if (s.status === "settled") continue;
    const def = decisionDef(s.id, type);
    if (s.status === "conflict") {
      // Round Trip v2: two answers disagree. Ask which one stands, quoting both.
      const sides = items.filter((i) => s.itemIds.includes(i.id) && i.conflict && !i.resolved);
      const said = (i: Item) => `“${clean(i.spans[0]?.text ?? i.quotes[0] ?? i.title)}”`;
      const first = sides.find((i) => !i.reply) ?? sides[0];
      const later = sides.filter((i) => i !== first).at(-1);
      if (first && later) {
        qs.push({
          id: `q-${s.id}`,
          decision: s.id,
          tier: 1,
          text: `Earlier you said ${said(first)}, but later ${said(later)}. Which one should we go with for ${def.title.toLowerCase()}?`,
          examples: [clean(first.spans[0]?.text ?? first.title), clean(later.spans[0]?.text ?? later.title), "Let’s discuss"],
        });
        continue;
      }
    }
    const related = items.filter((i) => s.itemIds.includes(i.id) && i.label === "unclear" && !i.tension);
    const quoted = related.length ? quoteList(related) : null;
    const short = s.id === "deadline" && related.some((i) => i.quotes.some(isShortTime));
    const listed = items
      .filter((i) => s.itemIds.includes(i.id) && i.label === "confirmed")
      .flatMap((i) => i.quotes.map((q) => clean(q).replace(/^(including|include|with|like|and|also)\s+/i, "")))
      .filter((q) => q.length <= 45)
      .slice(0, 3);
    const openList = s.id === "features" && related.length > 0 && related.every((i) => i.quotes.every((q) => OPEN_LIST.test(clean(q))));
    const text = forNoun(
      short && quoted
        ? `You mentioned ${quoted}. That is very little time. What must be ready by then (a first demo, or the full ${noun}), and by what date do you need everything?`
        : openList && listed.length
          ? `You listed ${listed.map((q) => `“${q}”`).join(", ")} and then ${quoted}. What else should the ${noun} show or let people do? A full list helps us quote correctly.`
          : openList && quoted
            ? `You wrote ${quoted}. Which features do you need exactly? A full list helps us quote correctly.`
            : quoted
          ? def.askUnclear.replace("{q}", quoted)
          : def.ask,
      noun,
    );
    // budget question already covered by the tension question? keep both, but tension first
    qs.push({ id: `q-${s.id}`, decision: s.id, tier: def.tier, text, examples: def.examples });
  }

  const order = new Map(checklistFor(type).map((d, i) => [d.id, i]));
  const ranked = qs
    .sort((a, b) => {
      // a conflict between two answers comes first, then the clash
      const conflict = (q: Question) => states.find((s) => s.id === q.decision)?.status === "conflict" && q.id !== "q-tension";
      if (conflict(a) !== conflict(b)) return conflict(a) ? -1 : 1;
      if (a.id === "q-tension") return -1;
      if (b.id === "q-tension") return 1;
      // within a tier, things the client mentioned vaguely come before things never mentioned
      const st = (q: Question) => states.find((s) => s.id === q.decision)?.status;
      const au = st(a) === "conflict" ? -1 : st(a) === "unclear" ? 0 : 1;
      const bu = st(b) === "conflict" ? -1 : st(b) === "unclear" ? 0 : 1;
      return a.tier - b.tier || au - bu || ((order.get(a.decision) ?? 99) - (order.get(b.decision) ?? 99));
    });
  // Business-type questions go right after the “blocks start” ones: testers said these
  // were what they most wanted asked. The checklist question they make redundant is dropped.
  const biz = businessQuestions(request, items, noun);
  if (biz.length) {
    // A business question makes the generic question on the same topic redundant (but never a conflict question).
    const replaced = new Set<string>(biz.map((b) => b.decision).filter((d) => d === "services" || d === "payments" || d === "slots" || d === "catalog"));
    for (const d of [...replaced]) if (states.find((x) => x.id === d)?.status === "conflict") replaced.delete(d);
    const rest = ranked.filter((q) => !replaced.has(q.decision));
    const at = rest.findIndex((q) => q.id !== "q-tension" && q.tier > 1);
    rest.splice(at === -1 ? rest.length : at, 0, ...biz);
    return rest.slice(0, Math.min(MAX_WITH_BUSINESS, MAX_QUESTIONS + biz.length));
  }
  return ranked.slice(0, MAX_QUESTIONS);
}

/** The questions as a message the user can paste into WhatsApp or email. */
export function questionsMessage(questions: Question[]): string {
  const lines = questions.map((q, i) => `${i + 1}. ${q.text}`);
  return [
    "Hi! Thanks for reaching out. Before I share a quote and timeline, a few quick questions:",
    "",
    ...lines,
    "",
    "Thanks!",
  ].join("\n");
}
