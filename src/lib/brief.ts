// The brief is filled by this template from Confirmed items only.
// AI-written sentences never go into the brief.

import type { Brief, BriefField, DecisionId, Item, ProjectType, Source } from "./types";
import { checklistFor, decisionFor } from "./checklist";

const LABELS: Partial<Record<DecisionId, string>> = {
  goal: "Client / goal",
  content: "Content",
  design: "Design",
  done: "Done when",
  support: "After launch",
};
const KEYS: Partial<Record<DecisionId, string>> = { goal: "client" };

/** The brief's rows for a project type: deliverables + that type's checklist. */
function fieldsFor(type: ProjectType): Array<{ key: string; label: string; decision: DecisionId | "deliverable" }> {
  const list = checklistFor(type);
  const rows = list.map((d) => ({ key: KEYS[d.id] ?? d.id, label: LABELS[d.id] ?? d.title, decision: d.id as DecisionId | "deliverable" }));
  rows.splice(1, 0, { key: "deliverables", label: "Deliverables", decision: "deliverable" });
  return rows;
}

export const TBC = "To be confirmed";

export function composeBrief(items: Item[], type: ProjectType = "website"): Brief {
  const live = items.filter((i) => !i.superseded);
  const confirmed = live.filter((i) => i.label === "confirmed");
  const topic = (i: Item) => (i.decision === "deliverable" ? "deliverable" : decisionFor(i.decision, type));
  // “Deadline: 20 December” in the Deadline row reads as “20 December”.
  const strip = (t: string) => t.replace(/^(deadline|budget|pages|platforms)\s*:\s*/i, "");
  const fields: BriefField[] = fieldsFor(type).map((f) => {
    // Round Trip v2: while two answers disagree, the row shows both and stays unconfirmed.
    const clash = live.filter((i) => topic(i) === f.decision && i.conflict && !i.resolved);
    if (clash.length) {
      return {
        key: f.key,
        label: f.label,
        value: null,
        sources: [...new Set(clash.map((i) => i.source))] as Source[],
        conflict: [...new Set(clash.map((i) => strip(i.title)))],
      };
    }
    const mine = confirmed.filter((i) => topic(i) === f.decision);
    const value = mine.length ? [...new Set(mine.map((i) => strip(i.title)))].join(" · ") : null;
    const sources = [...new Set(mine.map((i) => i.source))] as Source[];
    const reply = Math.max(0, ...mine.map((i) => i.reply ?? 0)) || undefined;
    return { key: f.key, label: f.label, value, sources, reply };
  });
  const checklist = confirmed
    .filter((i) => !(i.conflict && !i.resolved))
    .filter((i) => i.decision === "deliverable" || ["features", "pages", "content", "services", "catalog", "payments", "shipping", "platforms", "accounts", "admin", "slots"].includes(topic(i)))
    .map((i) => i.title);
  return { fields, checklist: [...new Set(checklist)] };
}

export function briefMarkdown(brief: Brief, request: string): string {
  const cell = (f: BriefField) => (f.conflict?.length ? `_Conflict: ${f.conflict.join(" or ")}_` : f.value ?? `_${TBC}_`);
  const rows = brief.fields.map((f) => `| ${f.label} | ${cell(f)} |`);
  const check = brief.checklist.length ? brief.checklist.map((c) => `- [ ] ${c}`) : ["- [ ] (nothing confirmed yet)"];
  return [
    "# Project brief (draft)",
    "",
    "_Made with BriefReady. Only details the client actually confirmed are filled in._",
    "",
    "| Field | Value |",
    "| --- | --- |",
    ...rows,
    "",
    "## Deliverables checklist",
    "",
    ...check,
    "",
    "## Original request",
    "",
    ...request.split("\n").map((l) => `> ${l}`),
    "",
  ].join("\n");
}
