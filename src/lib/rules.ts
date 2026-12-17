// Rule checks that don't need the AI: vague words (English + common Hinglish),
// explicit dates, money and counts. These also power rule-only mode when the
// AI is unavailable.

import type { DecisionId, VagueHit } from "./types";
import { splitSentences, sentenceIndexAt, type Sentence } from "./text";

interface VagueDef {
  terms: string[];
  decision: DecisionId;
  reason: string;
  kind?: "cheap" | "rush";
}

// ~60 words and phrases. Each has a reason the user sees.
export const VAGUE: VagueDef[] = [
  {
    terms: ["modern", "sleek", "stylish", "trendy", "fancy", "premium look", "classy", "elegant"],
    decision: "design",
    reason: "A matter of taste. No example or reference is given.",
  },
  {
    terms: ["simple", "clean", "minimal", "minimalist", "simple sa", "simple si", "basic"],
    decision: "design",
    reason: "‘Simple’ can mean very different things. No example is given.",
  },
  {
    terms: ["beautiful", "attractive", "nice", "good looking", "good-looking", "eye-catching", "catchy", "cool", "achha sa", "accha sa", "badhiya", "mast", "ekdum mast"],
    decision: "design",
    reason: "Describes a feeling, not something we can check.",
  },
  {
    terms: ["professional", "unique", "creative", "out of the box"],
    decision: "design",
    reason: "Subjective. What makes it ‘professional’ or ‘unique’ isn’t described.",
  },
  {
    terms: ["user-friendly", "user friendly", "easy to use", "intuitive", "smooth", "seamless"],
    decision: "features",
    reason: "Sounds clear but can’t be tested without details.",
  },
  {
    terms: ["quickly", "asap", "as soon as possible", "urgent", "urgently", "soon", "at the earliest", "jaldi", "jaldi se", "turant", "immediately", "right away"],
    decision: "deadline",
    reason: "No actual date or duration is given.",
    kind: "rush",
  },
  {
    terms: [
      "cheap", "affordable", "low budget", "budget is low", "budget is tight", "tight budget", "limited budget",
      "budget is limited", "small budget", "budget is small", "minimum budget", "minimal budget", "on a budget",
      "budget friendly", "budget-friendly", "low cost", "low-cost", "inexpensive", "economical", "reasonable",
      "not too expensive", "sasta", "kam budget", "budget kam", "kam paise",
    ],
    decision: "budget",
    reason: "No amount or range is given.",
    kind: "cheap",
  },
  {
    terms: ["a few", "several", "lots of", "a lot of", "etc", "and so on", "and more", "kuch"],
    decision: "features",
    reason: "Not specific: how many, and which ones?",
  },
  {
    terms: ["somehow", "something like", "kind of", "sort of", "maybe", "probably", "if possible"],
    decision: "features",
    reason: "Uncertain wording. It could mean more than one thing.",
  },
  {
    terms: [
      "scalable", "secure", "high quality", "top quality", "best quality", "proper",
      "fully functional", "fully working", "fully functioning", "full-fledged", "full fledged",
      "end to end", "end-to-end", "complete solution", "production ready", "production-ready",
    ],
    decision: "done",
    reason: "A quality word with nothing measurable attached.",
  },
];

// Words that make a nearby vague word measurable ("quickly, by 20 Dec").
const MONTHS = "jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sep(t(ember)?)?|oct(ober)?|nov(ember)?|dec(ember)?";
export const DATE_RE = new RegExp(
  String.raw`\b(\d{1,2}(st|nd|rd|th)?\s+(of\s+)?(${MONTHS})\b|(${MONTHS})\s+\d{1,2}(st|nd|rd|th)?\b|\d{1,2}[\/\-.]\d{1,2}([\/\-.]\d{2,4})?\b|within\s+\d+\s+(days?|weeks?|months?)|in\s+\d+\s+(days?|weeks?|months?)|\d+\s+(days?|weeks?|months?))`,
  "i",
);
export const MONEY_RE =
  /(₹\s?\d[\d,]*(\.\d+)?\s*(k|lakh|lakhs|l)?|\brs\.?\s?\d[\d,]*\s*(k|lakh|lakhs)?|\binr\s?\d[\d,]*|\$\s?\d[\d,]*|\b\d[\d,]*\s?(k|lakh|lakhs|rupees|rs|inr)\b)/i;
export const PAGECOUNT_RE =
  /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|single)[\s-]+(pages?|page site|screens?)\b/i;

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const VAGUE_INDEX = VAGUE.flatMap((d) => d.terms.map((t) => ({ term: t, def: d }))).sort(
  (a, b) => b.term.length - a.term.length, // longest first, so "budget is tight" beats "tight"
);

/** Is there something measurable (date, amount, count) in the same sentence? */
function measurable(sentence: Sentence | undefined, decision: DecisionId): boolean {
  if (!sentence) return false;
  if (decision === "deadline") return DATE_RE.test(sentence.text);
  if (decision === "budget") return MONEY_RE.test(sentence.text);
  if (decision === "features" || decision === "pages") return /\b\d+\b/.test(sentence.text) && PAGECOUNT_RE.test(sentence.text);
  return false;
}

export interface VagueResult extends VagueHit {
  kind?: "cheap" | "rush";
}

/**
 * A very short timeline: any number of hours, “today/tonight”, or up to 3 days.
 * It is a real time limit, but far too short for most projects, so we treat it
 * as Unclear and ask what must be ready by then.
 */
const NUM = "\\d+|a few|a couple of|couple of|few|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve";
export const SHORT_TIME_RE = new RegExp(
  [
    String.raw`\b(?:(?:within|in|under|in the next|next)\s+)?(?:${NUM})\s+(?:hours?|hrs?)\b`,
    String.raw`\b(?:by|before)\s+(?:today|tonight|tomorrow|end of (?:the )?day|eod)\b|\btoday itself\b`,
    String.raw`\b(?:within|in|under)\s+(?:1|2|3|a|one|two|three|a couple of)\s+days?\b`,
  ].join("|"),
  "gi",
);
// “food delivered within 2 hours” is a feature, not the project deadline.
const SERVICE_TIME_BEFORE = /\b(deliver(ed|s|ing)?|ship(ped|s|ping)?|respond(ed|s)?|reply|replies|arrive[sd]?|reach(es)?|open|opens|closes?|ready to eat)\b[\w\s]{0,15}$/i;
const SHORT_REASON = "That is very little time for this kind of project. Check what must be ready by then: a first demo, or the full product?";

/** Find vague words. Skips a word if its sentence also gives something measurable. */
export function findVague(text: string): VagueResult[] {
  const sentences = splitSentences(text);
  const taken: Array<[number, number]> = [];
  const hits: VagueResult[] = [];
  // Very short timelines count as rush, even though they contain a number.
  for (const m of text.matchAll(SHORT_TIME_RE)) {
    const start = m.index!;
    const end = start + m[0].length;
    if (SERVICE_TIME_BEFORE.test(text.slice(Math.max(0, start - 30), start))) continue;
    if (taken.some(([s, e]) => start < e && end > s)) continue;
    taken.push([start, end]);
    hits.push({ start, end, text: m[0], reason: SHORT_REASON, decision: "deadline", kind: "rush" });
  }
  for (const { term, def } of VAGUE_INDEX) {
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(term)}(?![\\p{L}\\p{N}])`, "giu");
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      const start = m.index;
      const end = start + m[0].length;
      if (taken.some(([s, e]) => start < e && end > s)) continue;
      const sentence = sentences[sentenceIndexAt(sentences, start)];
      if (measurable(sentence, def.decision)) continue;
      taken.push([start, end]);
      hits.push({ start, end, text: m[0], reason: def.reason, decision: def.decision, kind: def.kind });
    }
  }
  return hits.sort((a, b) => a.start - b.start);
}

export const isShortTime = (s: string) => new RegExp(SHORT_TIME_RE.source, "i").test(s);

/**
 * Remove vague words from a Confirmed item's title, so the brief never shows
 * “Simple website” or “Modern website” as if those words were agreed facts.
 * Returns the original title if nothing would be left.
 */
export function stripVague(title: string): string {
  let t = title;
  for (const { term } of VAGUE_INDEX) {
    t = t.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(term)}(?![\\p{L}\\p{N}])`, "giu"), " ");
  }
  t = t.replace(/\s+/g, " ").replace(/^[\s,–-]+|[\s,–-]+$/g, "").trim();
  if (!t) return title;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export interface Fact {
  decision: DecisionId;
  start: number;
  end: number;
  text: string;
  title: string;
}

/** Explicit, checkable facts: dates, money, page counts. */
export function findFacts(text: string): Fact[] {
  const facts: Fact[] = [];
  const add = (re: RegExp, decision: DecisionId, title: (s: string) => string) => {
    const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
    let m: RegExpExecArray | null;
    while ((m = g.exec(text))) {
      const t = m[0].trimEnd();
      facts.push({ decision, start: m.index, end: m.index + t.length, text: t, title: title(t) });
    }
  };
  add(DATE_RE, "deadline", (s) => `Deadline: ${s.replace(new RegExp(`\\b(${MONTHS})\\b`, "gi"), (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())}`);
  add(MONEY_RE, "budget", (s) => `Budget: ${s}`);
  // “budget is of 10000”: a plain number right after the word budget.
  for (const m of text.matchAll(/\bbudget\b[^.\d\n]{0,20}?(\d{1,3}(?:,\d{2,3})+|\d{4,})\b/gi)) {
    const start = m.index! + m[0].length - m[1].length;
    const end = start + m[1].length;
    if (facts.some((f) => f.decision === "budget" && start < f.end && end > f.start)) continue;
    facts.push({ decision: "budget", start, end, text: m[1], title: `Budget: ${m[1]}` });
  }
  add(PAGECOUNT_RE, "pages", (s) => `Pages: ${s}`);
  // A list of pages: “Pages: Home, Menu and Contact”, “pages like Home, About, Contact”.
  for (const m of text.matchAll(/\b(?:[Pp]ages?|[Ss]creens?|PAGES?)\s*(?:(?:are|like|include|including|needed|will be)\s*[:\-]?|[:\-])\s*((?:[A-Z][\w’'-]*(?:\s+[A-Za-z][\w’'-]*){0,2})(?:\s*,\s*(?:and\s+)?[A-Za-z][\w’'-]*(?:\s+[A-Za-z][\w’'-]*){0,2}){0,10}(?:\s*,?\s*(?:and|&)\s+[A-Za-z][\w’'-]*(?:\s+[A-Za-z][\w’'-]*){0,2})?)/g)) {
    const list = m[1].trim();
    if (!/,|\band\b|&/.test(list)) continue; // one word is not a list
    const start = m.index!;
    const end = m.index! + m[0].length;
    if (facts.some((f) => f.decision === "pages" && start < f.end && end > f.start)) continue;
    facts.push({ decision: "pages", start, end, text: m[0], title: `Pages: ${list}` });
  }
  // App platforms named outright: “Android”, “iOS”, “Android and iPhone”.
  add(/\b(?:android(?:\s+(?:and|&)\s+(?:ios|iphone))?|(?:ios|iphone)(?:\s+(?:and|&)\s+android)?)\b/i, "platforms", (s) => `Platforms: ${s.replace(/\bios\b/i, "iOS").replace(/\bandroid\b/i, "Android").replace(/\biphone\b/i, "iPhone")}`);
  return facts;
}

/** Sentences that mention a checklist topic (used in rule-only mode). */
export function findMentions(text: string, keywords: RegExp): Sentence[] {
  return splitSentences(text).filter((s) => keywords.test(s.text));
}
