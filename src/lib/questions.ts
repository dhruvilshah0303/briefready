// Turns open decisions into a short, ranked list of questions.
// Questions are written by templates (our code), not by the AI.

import { CHECKLIST, CHECKLIST_BY_ID, forNoun, projectNoun } from "./checklist";
import { isShortTime } from "./rules";
import { businessQuestions } from "./business";
import type { DecisionState, Item, Question } from "./types";

export const SHOW_FIRST = 5;
export const MAX_QUESTIONS = 8;
/** Up to two business-type questions may be added on top (see business.ts). */
export const MAX_WITH_BUSINESS = 10;

// Words that leave a list open: “doctors’ names, beds availability, etc”.
const OPEN_LIST = /^(etc|and so on|and more|a few|several|lots of|a lot of|kuch)$/i;

const clean = (q: string) => q.trim().replace(/[.,!?;:]+$/, "");

/** The client's words for a question, or null if they're too long to quote nicely. */
function quoteList(items: Item[]): string | null {
  const words = [...new Set(items.flatMap((i) => i.quotes.map(clean)))].slice(0, 2);
  if (!words.length || words.some((w) => w.length > 45)) return null;
  return words.map((w) => `“${w}”`).join(" and ");
}

export function buildQuestions(items: Item[], states: DecisionState[], request = ""): Question[] {
  const qs: Question[] = [];
  const noun = projectNoun(items);
  const tension = items.find((i) => i.tension && i.label === "unclear");
  if (tension) {
    const featureQuote = items
      .filter((i) => i.decision === "features" && i.label !== "missing")
      .flatMap((i) => i.quotes.map(clean))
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
    const def = CHECKLIST_BY_ID[s.id];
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

  const order = new Map(CHECKLIST.map((d, i) => [d.id, i]));
  const ranked = qs
    .sort((a, b) => {
      if (a.id === "q-tension") return -1;
      if (b.id === "q-tension") return 1;
      // within a tier, things the client mentioned vaguely come before things never mentioned
      const au = states.find((s) => s.id === a.decision)?.status === "unclear" ? 0 : 1;
      const bu = states.find((s) => s.id === b.decision)?.status === "unclear" ? 0 : 1;
      return a.tier - b.tier || au - bu || (order.get(a.decision)! - order.get(b.decision)!);
    });
  // Business-type questions go right after the “blocks start” ones: testers said these
  // were what they most wanted asked. The checklist question they make redundant is dropped.
  const biz = businessQuestions(request, items, noun);
  if (biz.length) {
    const replaced = new Set<string>(biz.map((b) => b.decision).filter((d) => d === "services"));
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
