// Improvement 3: maps an answer computed on the masked text back to the user's real text.
// Runs in the browser only; the server never sees the real details.

import type { Analysis, Item, Span } from "./types";
import type { ReplyAnalysis } from "./reply";
import { maskText, toOriginal, unmask, type Masked, type PiiEntity } from "./privacy";

function restoreSpan(s: Span, m: Masked, original: string): Span {
  const start = toOriginal(m, s.start, "start");
  const end = Math.max(start, toOriginal(m, s.end, "end"));
  return { start, end, text: original.slice(start, end) };
}

export function restoreItems(items: Item[], m: Masked, original: string, entities: PiiEntity[]): Item[] {
  return items.map((i) => ({
    ...i,
    title: unmask(i.title, entities),
    reason: unmask(i.reason, entities),
    quotes: i.quotes.map((q) => unmask(q, entities)),
    spans: i.spans.map((s) => restoreSpan(s, m, original)),
  }));
}

/** The analysis as the user should see it: real text, real details, same labels. */
export function restoreAnalysis(a: Analysis, original: string, entities: PiiEntity[]): Analysis {
  if (!entities.length) return a;
  const m = maskText(original, entities);
  if (m.masked !== a.request) return a; // the server cleaned the text differently: keep its version
  return {
    ...a,
    request: original,
    projectTypeQuote: a.projectTypeQuote && unmask(a.projectTypeQuote, entities),
    items: restoreItems(a.items, m, original, entities),
    vague: a.vague.map((v) => {
      const s = restoreSpan(v, m, original);
      return { ...v, ...s, reason: unmask(v.reason, entities) };
    }),
    questions: a.questions.map((q) => ({ ...q, text: unmask(q.text, entities) })),
    brief: {
      ...a.brief,
      fields: a.brief.fields.map((f) => ({ ...f, value: f.value && unmask(f.value, entities) })),
      checklist: a.brief.checklist.map((c) => unmask(c, entities)),
    },
  };
}

export function restoreReply(r: ReplyAnalysis, original: string, entities: PiiEntity[]): ReplyAnalysis {
  if (!entities.length) return r;
  const m = maskText(original, entities);
  if (m.masked !== r.reply) return r;
  return { ...r, reply: original, items: restoreItems(r.items, m, original, entities) };
}
