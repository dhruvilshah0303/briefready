// Improvement ①: Quote Verification Guard.
// The AI suggests items with quotes. This code decides whether each quote
// really exists in the request, and whether the item adds facts the quote
// doesn't contain. Only verified, fact-consistent items may stay Confirmed.

import type { Item, Span } from "./types";
import { findAll, normalise, normaliseString, sentenceIndexAt, splitSentences, toOriginal } from "./text";
import { findFacts, type VagueResult } from "./rules";

// A short list of service names the check looks for in item titles.
export const SERVICES = [
  "razorpay", "paytm", "phonepe", "gpay", "google pay", "upi", "stripe", "paypal", "shopify", "wordpress",
  "wix", "woocommerce", "instagram", "facebook", "whatsapp", "youtube", "linkedin", "google maps", "maps",
  "firebase", "aws", "vercel", "netlify", "godaddy", "hostinger", "mailchimp", "zoom", "calendly",
  "android", "ios",
];

// Number words count as the same fact as their digits: “four” = “4”.
const NUMBER_VALUES: Record<string, string> = {
  one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10",
  single: "1", double: "2", twelve: "12", fifteen: "15", twenty: "20", thirty: "30",
};
const MONTH_WORDS = ["january", "february", "march", "april", "june", "july", "august", "september", "october", "november", "december", "jan", "feb", "mar", "apr", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec"];
const DAY_WORDS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "tomorrow", "today"];

/** Numbers, dates and service names mentioned in a piece of text. */
export function factTokens(text: string): string[] {
  const n = normaliseString(text);
  const words = n.split(" ");
  const out = new Set<string>();
  for (const m of n.match(/\d+/g) ?? []) out.add(m);
  for (const w of words) {
    if (NUMBER_VALUES[w]) out.add(NUMBER_VALUES[w]);
    else if (MONTH_WORDS.includes(w) || DAY_WORDS.includes(w)) out.add(w);
  }
  for (const s of SERVICES) {
    if (new RegExp(`(^| )${s}( |$)`).test(n)) out.add(s);
  }
  return [...out];
}

/** Facts in the title that don't appear in the quotes. */
export function addedFacts(title: string, quotes: string[]): string[] {
  const q = normaliseString(quotes.join(" "));
  const inQuote = new Set(factTokens(quotes.join(" ")));
  return factTokens(title).filter((t) => !inQuote.has(t) && !new RegExp(`(^| )${t}( |$)`).test(q) && !q.includes(t));
}

/**
 * Find all quote pieces in the request.
 * Pieces must appear in order, each within the same or the next sentence as the previous piece.
 */
export function locateQuotes(request: string, quotes: string[]): Span[] | null {
  const hay = normalise(request);
  const sentences = splitSentences(request);
  // "Build a ... website" means two pieces with a gap: "Build a" + "website".
  const pieces = quotes
    .flatMap((q) => q.split(/\s*(?:\.{3,}|…)\s*/))
    .map(normaliseString)
    .filter(Boolean);
  if (pieces.length === 0) return null;

  const search = (k: number, from: number, prevSentence: number | null): Span[] | null => {
    if (k === pieces.length) return [];
    for (const pos of findAll(hay, pieces[k], from)) {
      const span = toOriginal(hay, pos, pos + pieces[k].length, request);
      const si = sentenceIndexAt(sentences, span.start);
      if (prevSentence !== null && (si < prevSentence || si - prevSentence > 1)) continue;
      const rest = search(k + 1, pos + pieces[k].length, si);
      if (rest) return [span, ...rest];
    }
    return null;
  };
  return search(0, 0, null);
}

export interface VerifyResult {
  item: Item;
  downgraded: boolean;
}

/** Apply the verification rules to one AI-suggested item. */
export function verifyItem(item: Item, request: string, vague: VagueResult[]): VerifyResult {
  const wasConfirmed = item.label === "confirmed";
  const spans = locateQuotes(request, item.quotes);
  let next: Item = { ...item, spans: spans ?? [], verified: !!spans };

  if (!spans) {
    // Quote not in the request: never Confirmed.
    next = {
      ...next,
      label: "unclear",
      reason: "Couldn’t find these exact words in the request, so this can’t be treated as confirmed.",
      downgraded: wasConfirmed,
    };
    return { item: next, downgraded: wasConfirmed };
  }

  if (next.label === "confirmed") {
    const added = addedFacts(next.title, next.quotes);
    if (added.length) {
      next = {
        ...next,
        label: "unclear",
        reason: `Adds a detail the client didn’t write (${added.join(", ")}).`,
        downgraded: true,
      };
      return { item: next, downgraded: true };
    }
    // A vague word inside the quote, for the same topic, means it isn't settled.
    const hit = vague.find(
      (v) => v.decision === next.decision && spans.some((s) => v.start < s.end && v.end > s.start),
    );
    if (hit) {
      next = { ...next, label: "unclear", reason: `“${hit.text}”: ${hit.reason}`, downgraded: true };
      return { item: next, downgraded: true };
    }
  }
  return { item: next, downgraded: false };
}

/**
 * A Confirmed deadline, budget or page count must say the actual value. If the AI's
 * title is generic (“Budget amount”, “Deadline date”), use the fact from its quote
 * instead, so the brief reads “Budget: 10000”, not “Budget amount”.
 */
export function specificTitle(item: Item, text: string): string {
  if (item.label !== "confirmed" || !["deadline", "budget", "pages"].includes(item.decision)) return item.title;
  if (factTokens(item.title).length > 0) return item.title;
  const fact = findFacts(text).find(
    (f) => f.decision === item.decision && item.spans.some((s) => s.start < f.end && s.end > f.start),
  );
  if (fact) return fact.title;
  // “Required pages” for “Pages: Home, Menu and Contact” → use the client's own words.
  const GENERIC = /^(the |required |client'?s? )?(pages?( needed| list)?|budget( amount)?|deadline( date)?|launch date|date)$/i;
  const q = item.spans[0]?.text ?? item.quotes[0];
  if (GENERIC.test(item.title.trim()) && q) {
    const words = q.replace(/^\s*(pages?|budget|deadline)\s*(is|are|:|-)?\s*/i, "").replace(/[.\s]+$/, "");
    const label = { deadline: "Deadline", budget: "Budget", pages: "Pages" }[item.decision as "deadline" | "budget" | "pages"];
    if (words) return `${label}: ${words}`;
  }
  return item.title;
}
