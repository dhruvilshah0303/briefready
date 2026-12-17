// Improvement ②: Decision Coverage Map, plus the clash ("tension") check.
// Decides, with plain code, which checklist decisions are settled, unclear
// or missing. The AI is never asked "what's missing?".

import { checklistFor, decisionFor, forNoun, projectNoun } from "./checklist";
import type { DecisionState, Item, ProjectType } from "./types";
import type { VagueResult } from "./rules";
import { makeId } from "./text";

/** Items that count: not replaced by a later answer (Round Trip v2). */
export const active = (i: Item) => !i.superseded;

export function decisionStates(items: Item[], type: ProjectType = "website"): DecisionState[] {
  return checklistFor(type).map((d) => {
    const mine = items.filter(
      (i) => active(i) && i.decision !== "deliverable" && decisionFor(i.decision, type) === d.id && i.label !== "missing",
    );
    const confirmed = mine.filter((i) => i.label === "confirmed");
    // An AI item whose quote wasn't found in the text can't keep a decision open.
    const open = mine.filter((i) => i.label === "unclear" && !i.tension && (i.verified || i.source === "user"));
    // A later answer (client reply or the user's own edit) settles a decision even if the
    // request was vague. From the request alone, “doctors’ names, beds availability, etc”
    // is only partly settled: the “etc” still needs an answer.
    const answeredLater = confirmed.some((i) => i.source === "reply" || i.source === "user" || i.edited);
    // Two answers that disagree (request vs reply) and nobody has chosen yet (Round Trip v2).
    const conflict = mine.some((i) => i.conflict && !i.resolved);
    const status = conflict
      ? "conflict"
      : confirmed.length && (answeredLater || open.length === 0)
        ? "settled"
        : confirmed.length || open.length
          ? "unclear"
          : "missing";
    return { id: d.id, title: d.title, status, itemIds: mine.map((i) => i.id) };
  });
}

/** One Missing item for every checklist decision nothing in the request covers. */
export function missingItems(items: Item[], type: ProjectType = "website"): Item[] {
  const states = decisionStates(items, type);
  const noun = projectNoun(items, type);
  const defs = checklistFor(type);
  return states
    .filter((s) => s.status === "missing")
    .map((s) => {
      const def = defs.find((d) => d.id === s.id)!;
      return {
        id: `m-${s.id}`,
        decision: s.id,
        title: def.title,
        label: "missing" as const,
        reason: forNoun(def.why, noun),
        quotes: [],
        spans: [],
        verified: false,
        source: "checklist" as const,
      };
    });
}

/**
 * Clash check: a tight/cheap budget together with a rush deadline or
 * a long feature list. Returns one Unclear item quoting both sides.
 */
export function tensionItem(items: Item[], vague: VagueResult[], request: string): Item | null {
  const cheap = vague.find((v) => v.kind === "cheap");
  if (!cheap) return null;
  const rush = vague.find((v) => v.kind === "rush");
  const features = items.filter((i) => active(i) && i.decision === "features" && i.label !== "missing");
  if (!rush && features.length < 3) return null;

  const other = rush
    ? { text: rush.text, start: rush.start, end: rush.end }
    : features[0].spans[0]
      ? { text: features[0].spans[0].text, start: features[0].spans[0].start, end: features[0].spans[0].end }
      : null;
  if (!other) return null;

  const spans = [cheap, other]
    .map((s) => ({ start: s.start, end: s.end, text: request.slice(s.start, s.end) }))
    .sort((a, b) => a.start - b.start);
  return {
    id: makeId("t"),
    decision: "budget",
    title: rush ? "Tight budget + rush deadline" : `Tight budget + ${features.length} features`,
    label: "unclear",
    reason: rush
      ? "A tight budget and a rush deadline pull against each other. Something may have to give."
      : "A tight budget and a long feature list pull against each other. Something may have to give.",
    quotes: spans.map((s) => s.text),
    spans,
    verified: true,
    source: "rules",
    tension: true,
  };
}
