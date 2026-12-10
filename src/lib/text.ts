// Text helpers: cleaning the request, splitting sentences, and a
// "normalised" view used to match quotes without caring about
// capital letters, curly quotes, punctuation or extra spaces.

export const MAX_CHARS = 5000;

export interface Sentence {
  start: number;
  end: number;
  text: string;
}

/** Remove invisible characters and unify line endings. Keeps the text otherwise identical. */
export function cleanRequest(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[​-‍﻿]/g, "")
    .trim();
}

/** Split into sentences, keeping their positions in the original text. */
export function splitSentences(text: string): Sentence[] {
  const out: Sentence[] = [];
  const re = /[^.!?\n]+[.!?]*|\n+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const raw = m[0];
    if (!raw.trim()) continue;
    const lead = raw.length - raw.trimStart().length;
    const start = m.index + lead;
    const end = m.index + raw.trimEnd().length;
    out.push({ start, end, text: text.slice(start, end) });
  }
  return out;
}

export function sentenceIndexAt(sentences: Sentence[], pos: number): number {
  for (let i = 0; i < sentences.length; i++) {
    if (pos >= sentences[i].start && pos < sentences[i].end) return i;
  }
  // between sentences: use the next one
  const next = sentences.findIndex((s) => s.start > pos);
  return next === -1 ? sentences.length - 1 : next;
}

/** Characters we ignore when matching quotes. */
const IGNORE = /[.,!?;:"'()\[\]{}…*_~`]/;

const MAP: Record<string, string> = {
  "‘": "'",
  "’": "'",
  "“": '"',
  "”": '"',
  "–": "-",
  "—": "-",
  " ": " ",
};

export interface Normalised {
  text: string; // normalised text
  map: number[]; // map[i] = index in the original of normalised char i
}

/**
 * Normalise for matching: lowercase, unify quotes/dashes, drop punctuation,
 * collapse whitespace. Keeps a map back to the original positions.
 */
export function normalise(src: string): Normalised {
  let text = "";
  const map: number[] = [];
  let lastWasSpace = true;
  for (let i = 0; i < src.length; i++) {
    let ch = MAP[src[i]] ?? src[i];
    if (IGNORE.test(ch)) continue;
    if (/\s/.test(ch)) {
      if (lastWasSpace) continue;
      text += " ";
      map.push(i);
      lastWasSpace = true;
      continue;
    }
    ch = ch.toLowerCase();
    text += ch;
    map.push(i);
    lastWasSpace = false;
  }
  if (text.endsWith(" ")) {
    text = text.slice(0, -1);
    map.pop();
  }
  return { text, map };
}

export function normaliseString(s: string): string {
  return normalise(s).text;
}

/** Find every whole-word occurrence of `needle` (already normalised) in a normalised haystack. */
export function findAll(hay: Normalised, needle: string, from = 0): number[] {
  const hits: number[] = [];
  if (!needle) return hits;
  let i = hay.text.indexOf(needle, from);
  while (i !== -1) {
    const before = i === 0 ? " " : hay.text[i - 1];
    const after = i + needle.length >= hay.text.length ? " " : hay.text[i + needle.length];
    if (!/[a-z0-9]/i.test(before) && !/[a-z0-9]/i.test(after)) hits.push(i);
    i = hay.text.indexOf(needle, i + 1);
  }
  return hits;
}

/** Convert a normalised [start, end) range back to the original text range. */
export function toOriginal(hay: Normalised, start: number, end: number, original: string) {
  const s = hay.map[start];
  const e = hay.map[end - 1] + 1;
  return { start: s, end: e, text: original.slice(s, e) };
}

let counter = 0;
export function makeId(prefix = "i"): string {
  counter = (counter + 1) % 1_000_000;
  return `${prefix}${Date.now().toString(36)}${counter.toString(36)}`;
}
