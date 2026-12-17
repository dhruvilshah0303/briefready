// Improvement ③: Client-Reply Round Trip (simple version).
// The client's reply goes through the same pipeline as the request:
// AI suggestions → quote check against the REPLY text → rule checks.
// Items found here are tagged source "reply", so the brief shows where each fact came from.

import type { DecisionId, Item } from "./types";
import type { Extractor } from "./ai";
import { ALL_DECISIONS, decisionDef } from "./checklist";
import { cleanRequest, makeId, MAX_CHARS, splitSentences } from "./text";
import { findFacts, findVague, stripVague } from "./rules";
import { specificTitle, verifyItem } from "./verify";

export interface ReplyAnalysis {
  mode: "ai" | "rules";
  model: string | null;
  reply: string;
  items: Item[];
  warnings: string[];
}

export async function analyzeReply(
  raw: string,
  open: DecisionId[],
  questions: string[],
  opts: { extractor: Extractor | null },
): Promise<ReplyAnalysis> {
  const reply = cleanRequest(raw).slice(0, MAX_CHARS);
  const vague = findVague(reply);
  const warnings: string[] = [];
  // Round Trip v2: a reply may answer an open question OR change something already confirmed,
  // so every topic is kept. Comparing it with earlier answers happens in thread.ts.
  const keep = (d: Item["decision"]) => d !== "deliverable";
  const items: Item[] = [];
  let mode: ReplyAnalysis["mode"] = "rules";
  let model: string | null = null;

  if (opts.extractor) {
    try {
      const { result, model: used } = await opts.extractor(reply, questions.map((q, i) => `${i + 1}. ${q}`).join("\n"));
      mode = "ai";
      model = used;
      for (const s of result.items) {
        if (!keep(s.decision as Item["decision"])) continue;
        const v = verifyItem(
          {
            id: makeId("r"),
            decision: s.decision as Item["decision"],
            title: s.title.trim(),
            label: s.label,
            reason: s.reason,
            quotes: s.quotes,
            spans: [],
            verified: false,
            source: "reply",
          },
          reply,
          vague,
        );
        if (v.item.label === "confirmed") v.item.title = specificTitle({ ...v.item, title: stripVague(v.item.title) }, reply);
        items.push(v.item);
      }
    } catch (e) {
      warnings.push(`Limited analysis of the reply: the AI step failed (${e instanceof Error ? e.message : "unknown error"}), so only our rule checks ran.`);
    }
  } else {
    warnings.push("Limited analysis of the reply: no AI key is set, so only our rule checks ran.");
  }

  // Explicit dates, amounts and page counts in the reply.
  for (const f of findFacts(reply)) {
    if (!keep(f.decision) || items.some((i) => i.decision === f.decision && i.label === "confirmed")) continue;
    if (vague.some((v) => v.decision === f.decision && v.start < f.end && v.end > f.start)) continue;
    items.push({
      id: makeId("r"),
      decision: f.decision,
      title: f.title,
      label: "confirmed",
      reason: "Stated explicitly in the client’s reply.",
      quotes: [f.text],
      spans: [{ start: f.start, end: f.end, text: f.text }],
      verified: true,
      source: "reply",
    });
  }

  // Without the AI, note which open topics the reply mentions (needs checking).
  if (mode === "rules") {
    for (const def of ALL_DECISIONS) {
      if (!open.includes(def.id) || items.some((i) => i.decision === def.id)) continue;
      // Skip sentences that are already (mostly) a confirmed answer: “Pages: Home, Menu and Contact” is about pages, not features.
      const usedUp = (x: { start: number; end: number }) =>
        items.some(
          (i) =>
            i.label === "confirmed" &&
            i.spans.some((sp) => Math.min(sp.end, x.end) - Math.max(sp.start, x.start) >= 0.6 * (x.end - x.start)),
        );
      const s = splitSentences(reply).find((x) => def.keywords.test(x.text) && !usedUp(x));
      if (!s) continue;
      items.push({
        id: makeId("r"),
        decision: def.id,
        title: def.title,
        label: "unclear",
        reason: "The reply mentions this, but without the AI step we can’t tell exactly what was answered. Please check.",
        quotes: [s.text],
        spans: [{ start: s.start, end: s.end, text: s.text }],
        verified: true,
        source: "reply",
      });
    }
  }

  // Vague words in the reply stay Unclear.
  for (const v of vague) {
    if (!keep(v.decision) || items.some((i) => i.spans.some((s) => v.start < s.end && v.end > s.start))) continue;
    items.push({
      id: makeId("r"),
      decision: v.decision,
      title: decisionDef(v.decision).title,
      label: "unclear",
      reason: `“${v.text}”: ${v.reason}`,
      quotes: [v.text],
      spans: [{ start: v.start, end: v.end, text: v.text }],
      verified: true,
      source: "reply",
    });
  }

  return { mode, model, reply, items, warnings };
}
