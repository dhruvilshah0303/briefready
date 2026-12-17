// Plain-code fact values used to compare answers (Round Trip v2): dates, amounts and pages.
// Two answers on the same topic are compared by these values, never by the AI.

import { DATE_RE, MONEY_RE } from "./rules";

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};
const monthOf = (w: string) => MONTHS[w.toLowerCase().slice(0, 3)];

/** Calendar dates mentioned in a text, as "day-month" keys (years ignored). Durations as "in N unit". */
export function dateValues(text: string): string[] {
  const out = new Set<string>();
  const re = new RegExp(DATE_RE.source, "gi");
  for (const m of text.matchAll(re)) {
    const s = m[0].toLowerCase();
    const dayMonth = s.match(/(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([a-z]+)/);
    const monthDay = s.match(/([a-z]+)\s+(\d{1,2})/);
    const numeric = s.match(/(\d{1,2})[/\-.](\d{1,2})/);
    const relative = s.match(/(\d+)\s+(day|week|month)/);
    if (dayMonth && monthOf(dayMonth[2])) out.add(`${+dayMonth[1]}-${monthOf(dayMonth[2])}`);
    else if (monthDay && monthOf(monthDay[1])) out.add(`${+monthDay[2]}-${monthOf(monthDay[1])}`);
    else if (numeric) out.add(`${+numeric[1]}-${+numeric[2]}`);
    else if (relative) out.add(`in ${+relative[1]} ${relative[2]}`);
  }
  return [...out];
}

/** Rupee (or plain budget) amounts in a text, as numbers. “15k” = 15000, “1.5 lakh” = 150000. */
export function amountValues(text: string): number[] {
  const out: number[] = [];
  const parse = (s: string) => {
    const m = s.toLowerCase().match(/(\d[\d,]*(?:\.\d+)?)\s*(k|lakh|lakhs|l)?\b/);
    if (!m) return null;
    let n = parseFloat(m[1].replace(/,/g, ""));
    if (m[2] === "k") n *= 1000;
    else if (m[2]) n *= 100000;
    return Number.isFinite(n) ? n : null;
  };
  for (const m of text.matchAll(new RegExp(MONEY_RE.source, "gi"))) {
    // “1.5 lakh”: the money pattern starts at “5 lakh”, so take the “1.” in front too.
    const pre = text.slice(0, m.index).match(/(\d+\.)$/);
    const n = parse((pre ? pre[1] : "") + m[0]);
    if (n !== null) out.push(n);
  }
  if (!out.length) {
    const m = text.match(/\bbudget\b[^.\d\n]{0,20}?(\d{1,3}(?:,\d{2,3})+|\d{4,})/i);
    if (m) out.push(parseFloat(m[1].replace(/,/g, "")));
  }
  return out;
}

const PAGE_WORDS = /\b(pages?|screens?)\b/i;

/** Page names (“Home, Menu and Contact”) or a page count, from a text about pages. */
export function pageValues(text: string): { names: string[]; count: number | null } {
  const count = text.match(/\b(\d+)[\s-]+(?:pages?|screens?)\b/i);
  const afterColon = text.split(/:/).slice(1).join(":") || (PAGE_WORDS.test(text) ? text.replace(/.*?\b(?:pages?|screens?)\b\s*(?:like|are|is|-)?/i, "") : text);
  const names = afterColon
    .split(/,|\band\b|&|\//i)
    .map((s) => s.replace(/\b(pages?|screens?|the|a|an|page)\b/gi, "").replace(/[^\p{L}\p{N} ]/gu, "").trim().toLowerCase())
    .filter((s) => s && s.length <= 30 && !/^\d+$/.test(s));
  return { names: [...new Set(names)].sort(), count: count ? +count[1] : names.length > 1 ? names.length : null };
}

/** App platforms named in a text: android, ios, web. */
export function platformValues(text: string): string[] {
  const out = new Set<string>();
  if (/\bandroid\b/i.test(text)) out.add("android");
  if (/\b(ios|iphones?|ipads?|apple)\b/i.test(text)) out.add("ios");
  if (/\b(web app|web version|browser|desktop)\b/i.test(text)) out.add("web");
  return [...out].sort();
}

export type FactTopic = "deadline" | "budget" | "pages" | "platforms";
export const FACT_TOPICS: FactTopic[] = ["deadline", "budget", "pages", "platforms"];

/**
 * Do two texts about the same topic give the same value?
 * "same" / "different", or "unknown" when either side has no value we can read.
 */
export function compareFacts(topic: FactTopic, a: string, b: string): "same" | "different" | "unknown" {
  if (topic === "deadline") {
    const x = dateValues(a);
    const y = dateValues(b);
    if (!x.length || !y.length) return "unknown";
    return x.some((v) => y.includes(v)) ? "same" : "different";
  }
  if (topic === "budget") {
    const x = amountValues(a);
    const y = amountValues(b);
    if (!x.length || !y.length) return "unknown";
    return x.some((p) => y.some((q) => Math.abs(p - q) <= 0.05 * Math.max(p, q))) ? "same" : "different";
  }
  if (topic === "platforms") {
    const x = platformValues(a);
    const y = platformValues(b);
    if (!x.length || !y.length) return "unknown";
    return x.join("|") === y.join("|") ? "same" : "different";
  }
  const x = pageValues(a);
  const y = pageValues(b);
  if (x.names.length > 1 && y.names.length > 1) return x.names.join("|") === y.names.join("|") ? "same" : "different";
  if (x.count && y.count) return x.count === y.count ? "same" : "different";
  return "unknown";
}

/** Words that say the client is changing an earlier answer on purpose. */
export const CHANGE_WORDS =
  /\b(instead|change[ds]?|changing|now|actually|revised?|updated?|new (date|deadline|budget)|postpone[ds]?|extend(ed)?|move[ds]?|moving|push(ed)? (it|back)|rather|anymore|any more|increase[ds]?|reduce[ds]?|can go up to|let'?s make it|make it|correction|sorry,? (i|we) meant|for now|to start with|in phase 1|first version)\b/i;

/** Words that say the client no longer wants something: “we don't need home delivery any more”. */
export const REMOVE_WORDS =
  /\b(no need (for|of|to)|(don'?t|do not|doesn'?t|does not|won'?t|will not) (need|want|require)|no longer (need|want)|not needed|not required|skip|remove|drop|leave out|without)\b/i;
