// Improvement 1 (Round 3): Client-Reply Round Trip v2.
// A conversation is the request plus a list of client replies. Each time anything changes
// (a new reply, an undo, the user choosing a side), the whole thread is replayed in order
// with plain code, so undo is exact and every change can be traced to the client's words.
//
// For deadline, budget and pages, a reply is compared with what was confirmed before:
//   same value        → "same"     (nothing changes; noted in the history)
//   different + words like "instead", "now", "change", "postpone" → "changed" (the newer answer stands, the user can undo it)
//   different, no such words  → "conflict" (both are shown; the brief waits until the user chooses)
// Other topics (features, services…) simply add to what was there.

import type { DecisionId, Item, ProjectType } from "./types";
import { decisionFor } from "./checklist";
import { CHANGE_WORDS, compareFacts, FACT_TOPICS, type FactTopic } from "./facts";
import { splitSentences } from "./text";

export interface ReplyRecord {
  id: string;
  text: string; // the client's reply, as the user pasted it (real details, never sent unmasked)
  items: Item[]; // items found in the reply (spans point into `text`)
  mode: "ai" | "rules";
  warnings: string[];
  at: number;
}

export type EventKind = "answered" | "added" | "same" | "changed" | "conflict" | "unclear";

export interface ThreadEvent {
  reply: number; // 1-based
  decision: DecisionId | "deliverable";
  kind: EventKind;
  itemId: string;
  after: string; // the client's words in this reply
  before?: string; // the earlier words it relates to
  beforeFrom?: string; // "the request" or "reply N"
  key?: string; // for "changed" and "conflict": the key used in `choices`
}

/** The user's decisions: key → id of the item that stands. */
export type Choices = Record<string, string>;

const words = (i: Item) => i.spans.map((s) => s.text).join(" … ") || i.quotes.join(" … ") || i.title;
const from = (i: Item) => (i.reply ? `reply ${i.reply}` : i.source === "user" ? "your edit" : "the request");

function sentenceAround(text: string, i: Item): string {
  const s = i.spans[0];
  if (!s) return i.quotes.join(" ");
  return splitSentences(text).find((x) => s.start >= x.start && s.start < x.end)?.text ?? s.text;
}

/** Replays the thread. Returns every item (with history flags) and the events of each reply. */
export function mergeThread(
  base: Item[],
  replies: ReplyRecord[],
  choices: Choices = {},
  type: ProjectType = "website",
): { items: Item[]; events: ThreadEvent[][] } {
  let items: Item[] = base.map((i) => ({ ...i, superseded: false, supersededBy: undefined, conflict: undefined, resolved: undefined }));
  const events: ThreadEvent[][] = [];
  const topic = (i: Item) => (i.decision === "deliverable" ? "deliverable" : decisionFor(i.decision, type));
  const isFact = (t: string): t is FactTopic => (FACT_TOPICS as string[]).includes(t);

  replies.forEach((r, n) => {
    const num = n + 1;
    const evs: ThreadEvent[] = [];
    const before = items;
    const added: Item[] = [];
    for (const raw of r.items) {
      const it: Item = { ...raw, reply: num, superseded: false, supersededBy: undefined, conflict: undefined, resolved: undefined, change: undefined };
      const t = topic(it);
      const earlier = [...before, ...added].filter((p) => !p.superseded && p.label === "confirmed" && topic(p) === t);
      const openBefore = !earlier.length;
      if (it.label !== "confirmed") {
        evs.push({ reply: num, decision: t, kind: "unclear", itemId: it.id, after: words(it) });
        added.push(it);
        continue;
      }
      if (!isFact(t) || !earlier.length) {
        evs.push({ reply: num, decision: t, kind: openBefore ? "answered" : "added", itemId: it.id, after: words(it) });
        added.push(it);
        continue;
      }
      // deadline / budget / pages: compare with the latest earlier answer, by value
      const prev = earlier[earlier.length - 1];
      const cmp = compareFacts(t, `${prev.title} ${words(prev)}`, `${it.title} ${words(it)}`);
      if (cmp === "same") {
        it.change = "same";
        it.superseded = true; // a repeat: the earlier answer stays, the repeat is kept in the history
        it.supersededBy = prev.id;
        evs.push({ reply: num, decision: t, kind: "same", itemId: it.id, after: words(it), before: words(prev), beforeFrom: from(prev) });
        added.push(it);
        continue;
      }
      if (cmp === "unknown") {
        evs.push({ reply: num, decision: t, kind: "added", itemId: it.id, after: words(it) });
        added.push(it);
        continue;
      }
      const deliberate = CHANGE_WORDS.test(sentenceAround(r.text, it));
      const key = `${deliberate ? "chg" : "cfl"}:${t}:${it.id}`;
      const chosen = choices[key];
      if (deliberate) {
        it.change = "changed";
        if (chosen === prev.id) {
          it.superseded = true;
          it.supersededBy = prev.id;
        } else {
          prev.superseded = true;
          prev.supersededBy = it.id;
        }
        evs.push({ reply: num, decision: t, kind: "changed", itemId: it.id, after: words(it), before: words(prev), beforeFrom: from(prev), key });
      } else {
        it.change = "conflict";
        it.conflict = key;
        prev.conflict = key;
        if (chosen === it.id || chosen === prev.id) {
          it.resolved = prev.resolved = true;
          const loser = chosen === it.id ? prev : it;
          loser.superseded = true;
          loser.supersededBy = chosen;
        }
        evs.push({ reply: num, decision: t, kind: "conflict", itemId: it.id, after: words(it), before: words(prev), beforeFrom: from(prev), key });
      }
      added.push(it);
    }
    items = [...before, ...added];
    events.push(evs);
  });
  return { items, events };
}

export interface HistoryEntry {
  from: string; // "Request", "Reply 1", "Your edit"
  words: string;
  label: Item["label"];
  status: "current" | "replaced" | "repeat" | "conflict";
}

/** The history of one decision, oldest first: what the client said, and what stands now. */
export function decisionHistory(items: Item[], decision: string, type: ProjectType = "website"): HistoryEntry[] {
  const topic = (i: Item) => (i.decision === "deliverable" ? "deliverable" : decisionFor(i.decision, type));
  return items
    .filter((i) => topic(i) === decision && i.label !== "missing" && !i.tension)
    .sort((a, b) => (a.reply ?? 0) - (b.reply ?? 0))
    .map((i) => ({
      from: i.reply ? `Reply ${i.reply}` : i.source === "user" ? "Your edit" : "Request",
      words: words(i),
      label: i.label,
      status: i.conflict && !i.resolved ? "conflict" : i.change === "same" ? "repeat" : i.superseded ? "replaced" : "current",
    }));
}

export interface Choice {
  key: string;
  kind: "changed" | "conflict";
  decision: string;
  sides: Item[]; // [earlier, later]
  chosen: string | null; // id of the item that stands (null = conflict not decided yet)
}

/** Every change and conflict in the thread, with both sides and what stands now. */
export function threadChoices(items: Item[], events: ThreadEvent[][]): Choice[] {
  const out: Choice[] = [];
  for (const ev of events.flat()) {
    if (!ev.key || (ev.kind !== "changed" && ev.kind !== "conflict")) continue;
    const later = items.find((i) => i.id === ev.itemId);
    if (!later) continue;
    const earlier = items.find((i) => i !== later && (i.supersededBy === later.id || later.supersededBy === i.id || (i.conflict && i.conflict === ev.key)));
    if (!earlier) continue;
    const standing = [earlier, later].find((i) => !i.superseded);
    const decided = ev.kind === "changed" || !!later.resolved;
    out.push({ key: ev.key, kind: ev.kind, decision: ev.decision, sides: [earlier, later], chosen: decided && standing ? standing.id : null });
  }
  return out;
}
