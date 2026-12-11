// The brief is filled by this template from Confirmed items only.
// AI-written sentences never go into the brief.

import type { Brief, BriefField, DecisionId, Item, Source } from "./types";

const FIELDS: Array<{ key: string; label: string; decisions: Array<DecisionId | "deliverable"> }> = [
  { key: "client", label: "Client / goal", decisions: ["goal"] },
  { key: "deliverables", label: "Deliverables", decisions: ["deliverable"] },
  { key: "pages", label: "Pages", decisions: ["pages"] },
  { key: "features", label: "Features", decisions: ["features"] },
  { key: "content", label: "Content", decisions: ["content"] },
  { key: "design", label: "Design", decisions: ["design"] },
  { key: "deadline", label: "Deadline", decisions: ["deadline"] },
  { key: "budget", label: "Budget", decisions: ["budget"] },
  { key: "hosting", label: "Domain and hosting", decisions: ["hosting"] },
  { key: "services", label: "Connected services", decisions: ["services"] },
  { key: "signoff", label: "Who approves", decisions: ["signoff"] },
  { key: "done", label: "Done when", decisions: ["done"] },
  { key: "support", label: "After launch", decisions: ["support"] },
];

export const TBC = "To be confirmed";

export function composeBrief(items: Item[]): Brief {
  const confirmed = items.filter((i) => i.label === "confirmed");
  const fields: BriefField[] = FIELDS.map((f) => {
    const mine = confirmed.filter((i) => f.decisions.includes(i.decision));
    // “Deadline: 20 December” in the Deadline row reads as “20 December”.
    const strip = (t: string) => t.replace(/^(deadline|budget|pages)\s*:\s*/i, "");
    const value = mine.length ? [...new Set(mine.map((i) => strip(i.title)))].join(" · ") : null;
    const sources = [...new Set(mine.map((i) => i.source))] as Source[];
    return { key: f.key, label: f.label, value, sources };
  });
  const checklist = confirmed
    .filter((i) => ["deliverable", "features", "pages", "content", "services"].includes(i.decision))
    .map((i) => i.title);
  return { fields, checklist: [...new Set(checklist)] };
}

export function briefMarkdown(brief: Brief, request: string): string {
  const rows = brief.fields.map((f) => `| ${f.label} | ${f.value ?? `_${TBC}_`} |`);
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
