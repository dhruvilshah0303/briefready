// Improvement 1 (Round 3): Client-Reply Round Trip v2.
// A conversation is the request plus a list of client replies. Each time anything changes
// (a new reply, an undo, the user choosing a side), the whole thread is replayed in order
// with plain code, so undo is exact and every change can be traced to the client's words.
//
// For deadline, budget, pages and app platforms, a reply is compared with what was confirmed before:
//   same value        → "same"     (nothing changes; noted in the history)
//   different + words like "instead", "now", "change", "postpone" → "changed" (the newer answer stands, the user can undo it)
//   different, no such words  → "conflict" (both are shown; the brief waits until the user chooses)
// Other topics (features, services…) add to what was there, unless the reply drops one:
//   “we don't need home delivery any more” → "removed": the earlier item is replaced by a
//   “Not needed: …” item quoting the client, and the user can keep the old one instead.

import type { DecisionId, Item, ProjectType } from "./types";
import { decisionFor } from "./checklist";
import { CHANGE_WORDS, compareFacts, FACT_TOPICS, REMOVE_WORDS, type FactTopic } from "./facts";
import { splitSentences } from "./text";

export interface ReplyRecord {
  id: string;
  text: string; // the client's reply, as the user pasted it (real details, never sent unmasked)
  items: Item[]; // items found in the reply (spans point into `text`)
  mode: "ai" | "rules";
  warnings: string[];
  at: number;
}

export type EventKind = "answered" | "added" | "same" | "changed" | "conflict" | "unclear" | "removed";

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

const said = (i: Item) => i.spans.map((s) => s.text).join(" … ") || i.quotes.join(" … ") || i.title;
const from = (i: Item) => (i.reply ? `reply ${i.reply}` : i.source === "user" ? "your edit" : "the request");

function sentenceAround(text: string, i: Item): string {
  const s = i.spans[0];
  if (!s) return i.quotes.join(" ");
  return splitSentences(text).find((x) => s.start >= x.start && s.start < x.end)?.text ?? s.text;
}

const STOP = new Set(
  "need needs want wants website site page pages online customers customer should will with that this have from also them they their your ours only just like more able make some want option options feature features".split(" "),
);
const keyWords = (text: string) =>
  new Set(
    (text.toLowerCase().match(/\p{L}{4,}/gu) ?? []).map((w) => w.replace(/(ing|s)$/, "")).filter((w) => w.length >= 4 && !STOP.has(w)),
  );

/** The dropped words cover at least half of what an earlier item is about (so “no cake orders” never drops “menu and cake orders”). */
const covers = (target: Set<string>, dropped: Set<string>) => {
  if (!target.size) return false;
  const hit = [...target].filter((w) => dropped.has(w)).length;
  return hit > 0 && hit / target.size > 0.5;
};

/**
 * Sentences in a reply that drop something: the dropped words and where they are.
 * “We don't need home delivery any more, only pickup.” → “home delivery any more”
 */
export interface Removal {
  start: number; // the client's words, from “don't need” to the end of what is dropped
  end: number;
  object: string; // what is dropped
  sentenceStart: number;
  sentenceEnd: number;
}
export function removals(text: string): Removal[] {
  const out: Removal[] = [];
  for (const s of splitSentences(text)) {
    const m = s.text.match(REMOVE_WORDS);
    if (!m || m.index === undefined) continue;
    const rest = s.text.slice(m.index + m[0].length);
    const object = rest.split(/[,;.!?]|\b(?:but|just|only|instead|and instead)\b/i)[0].trim();
    if (!object) continue;
    const start = s.start + m.index;
    const end = s.start + m.index + m[0].length + rest.indexOf(object) + object.length;
    out.push({ start, end, object, sentenceStart: s.start, sentenceEnd: s.end });
  }
  return out;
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
    // Things the client drops in this reply (features, services, content…; not the facts compared below).
    const used: Removal[] = [];
    for (const rm of removals(r.text)) {
      const words = keyWords(rm.object);
      const targets = before.filter(
        (p) =>
          !p.superseded &&
          p.label === "confirmed" &&
          p.decision !== "deliverable" &&
          !isFact(topic(p)) &&
          !p.tension &&
          covers(keyWords(`${p.title} ${p.spans.map((s) => s.text).join(" ")}`), words),
      );
      if (targets.length) used.push(rm);
      for (const prev of targets) {
        const t = topic(prev);
        const removal: Item = {
          id: `rm-${r.id}-${prev.id}`,
          decision: prev.decision,
          title: `Not needed: ${prev.title}`,
          label: "confirmed",
          reason: "The client said this is no longer needed.",
          quotes: [r.text.slice(rm.start, rm.end)],
          spans: [{ start: rm.start, end: rm.end, text: r.text.slice(rm.start, rm.end) }],
          verified: true,
          source: "request",
          reply: num,
          change: "changed",
        };
        const key = `chg:rm:${t}:${prev.id}`;
        if (choices[key] === prev.id) {
          removal.superseded = true;
          removal.supersededBy = prev.id;
        } else {
          prev.superseded = true;
          prev.supersededBy = removal.id;
        }
        evs.push({ reply: num, decision: t, kind: "removed", itemId: removal.id, after: removal.spans[0].text, before: said(prev), beforeFrom: from(prev), key });
        added.push(removal);
      }
    }
    // A reply item inside a “don't need X” sentence is the removal itself, not something new to add.
    const inRemoval = (i: Item) =>
      i.spans.length > 0 && used.some((rm) => i.spans.every((s) => s.start >= rm.sentenceStart && s.end <= rm.sentenceEnd));
    for (const raw of r.items) {
      const it: Item = { ...raw, reply: num, superseded: false, supersededBy: undefined, conflict: undefined, resolved: undefined, change: undefined };
      const t = topic(it);
      if (inRemoval(it) && !isFact(t)) {
        it.superseded = true; // kept for the record; the “Not needed: …” item speaks for it
        added.push(it);
        continue;
      }
      const earlier = [...before, ...added].filter((p) => !p.superseded && p.label === "confirmed" && topic(p) === t);
      const openBefore = !earlier.length;
      if (it.label !== "confirmed") {
        evs.push({ reply: num, decision: t, kind: "unclear", itemId: it.id, after: said(it) });
        added.push(it);
        continue;
      }
      if (!isFact(t) || !earlier.length) {
        evs.push({ reply: num, decision: t, kind: openBefore ? "answered" : "added", itemId: it.id, after: said(it) });
        added.push(it);
        continue;
      }
      // deadline / budget / pages: compare with the latest earlier answer, by value
      const prev = earlier[earlier.length - 1];
      const cmp = compareFacts(t, `${prev.title} ${said(prev)}`, `${it.title} ${said(it)}`);
      if (cmp === "same") {
        it.change = "same";
        it.superseded = true; // a repeat: the earlier answer stays, the repeat is kept in the history
        it.supersededBy = prev.id;
        evs.push({ reply: num, decision: t, kind: "same", itemId: it.id, after: said(it), before: said(prev), beforeFrom: from(prev) });
        added.push(it);
        continue;
      }
      if (cmp === "unknown") {
        evs.push({ reply: num, decision: t, kind: "added", itemId: it.id, after: said(it) });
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
        evs.push({ reply: num, decision: t, kind: "changed", itemId: it.id, after: said(it), before: said(prev), beforeFrom: from(prev), key });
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
        evs.push({ reply: num, decision: t, kind: "conflict", itemId: it.id, after: said(it), before: said(prev), beforeFrom: from(prev), key });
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
      words: said(i),
      label: i.label,
      status: i.conflict && !i.resolved ? "conflict" : i.change === "same" ? "repeat" : i.superseded ? "replaced" : "current",
    }));
}

export interface Choice {
  key: string;
  kind: "changed" | "conflict" | "removed";
  decision: string;
  sides: Item[]; // [earlier, later]
  chosen: string | null; // id of the item that stands (null = conflict not decided yet)
}

/** Every change and conflict in the thread, with both sides and what stands now. */
export function threadChoices(items: Item[], events: ThreadEvent[][]): Choice[] {
  const out: Choice[] = [];
  for (const ev of events.flat()) {
    if (!ev.key || (ev.kind !== "changed" && ev.kind !== "conflict" && ev.kind !== "removed")) continue;
    const later = items.find((i) => i.id === ev.itemId);
    if (!later) continue;
    const earlier = items.find((i) => i !== later && (i.supersededBy === later.id || later.supersededBy === i.id || (i.conflict && i.conflict === ev.key)));
    if (!earlier) continue;
    const standing = [earlier, later].find((i) => !i.superseded);
    const decided = ev.kind !== "conflict" || !!later.resolved;
    out.push({ key: ev.key, kind: ev.kind, decision: ev.decision, sides: [earlier, later], chosen: decided && standing ? standing.id : null });
  }
  return out;
}
