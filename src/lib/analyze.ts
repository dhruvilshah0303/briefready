// The pipeline: prepare → rule checks → AI step → quote check → clash check
// → checklist (Missing) → questions → brief.

import type { Analysis, DecisionId, Item } from "./types";
import { CHECKLIST } from "./checklist";
import { cleanRequest, makeId, MAX_CHARS } from "./text";
import { findFacts, findMentions, findVague, stripVague, type VagueResult } from "./rules";
import { specificTitle, verifyItem } from "./verify";
import { decisionStates, missingItems, tensionItem } from "./coverage";
import { buildQuestions } from "./questions";
import { composeBrief } from "./brief";
import type { Extractor } from "./ai";

const DELIVERABLE_RE = /\b(website|web ?site|site|web app|webapp|mobile app|app|application|landing page|logo|portfolio|online store|e-?commerce store)\b/i;

const overlaps = (a: { start: number; end: number }, b: { start: number; end: number }) =>
  a.start < b.end && a.end > b.start;

function vagueItems(vague: VagueResult[]): Item[] {
  return vague.map((v) => ({
    id: makeId("v"),
    decision: v.decision,
    title: CHECKLIST.find((d) => d.id === v.decision)!.title,
    label: "unclear",
    reason: `“${v.text}”: ${v.reason}`,
    quotes: [v.text],
    spans: [{ start: v.start, end: v.end, text: v.text }],
    verified: true,
    source: "rules",
  }));
}

function factItems(request: string): Item[] {
  return findFacts(request).map((f) => ({
    id: makeId("f"),
    decision: f.decision,
    title: f.title,
    label: "confirmed",
    reason: "Stated explicitly in the request.",
    quotes: [f.text],
    spans: [{ start: f.start, end: f.end, text: f.text }],
    verified: true,
    source: "rules",
  }));
}

/** The main thing to build ("website", "app", "logo"...), found by a plain rule. */
function deliverableItem(request: string): Item | null {
  const d = DELIVERABLE_RE.exec(request);
  if (!d) return null;
  const word = d[0];
  return {
    id: makeId("d"),
    decision: "deliverable",
    title: word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
    label: "confirmed",
    reason: "The request names what should be built.",
    quotes: [word],
    spans: [{ start: d.index, end: d.index + word.length, text: word }],
    verified: true,
    source: "rules",
  };
}

/** Rule-only items for when the AI isn't available. */
function ruleOnlyItems(request: string): Item[] {
  const items: Item[] = [];
  const d = deliverableItem(request);
  if (d) items.push(d);
  for (const def of CHECKLIST) {
    const re = new RegExp(def.keywords.source, def.keywords.flags.replace("g", "") + "g");
    for (const s of findMentions(request, def.keywords)) {
      re.lastIndex = 0;
      const m = re.exec(s.text);
      if (!m) continue;
      items.push({
        id: makeId("k"),
        decision: def.id,
        title: def.title,
        label: "unclear",
        reason: "Mentioned, but without the AI step we can’t tell exactly what was asked. Please check.",
        quotes: [s.text],
        spans: [{ start: s.start, end: s.end, text: s.text }],
        verified: true,
        source: "rules",
      });
      break; // one mention per decision is enough
    }
  }
  return items;
}

/** Recalculate everything that depends on the items. Used by the server and after user edits. */
export function recompute(request: string, itemsIn: Item[], vague: VagueResult[] = findVague(request)) {
  const base = itemsIn.filter((i) => !(i.source === "checklist" && i.label === "missing" && !i.edited));
  const items = [...base, ...missingItems(base)];
  const decisions = decisionStates(items);
  const questions = buildQuestions(items, decisions, request);
  const brief = composeBrief(items);
  const count = (l: Item["label"]) => items.filter((i) => i.label === l).length;
  return {
    items,
    decisions,
    questions,
    brief,
    counts: {
      confirmed: count("confirmed"),
      unclear: count("unclear"),
      missing: count("missing"),
      settledDecisions: decisions.filter((d) => d.status === "settled").length,
    },
  };
}

export interface AnalyzeOptions {
  extractor: Extractor | null;
}

export async function analyze(raw: string, opts: AnalyzeOptions): Promise<Analysis> {
  const t0 = Date.now();
  const request = cleanRequest(raw).slice(0, MAX_CHARS);
  const warnings: string[] = [];
  const vague = findVague(request);

  let mode: Analysis["mode"] = "rules";
  let model: string | null = null;
  let items: Item[] = [];
  let downgraded = 0;
  let aiSuggested = 0;
  let verifiedQuotes = 0;

  if (opts.extractor) {
    try {
      const { result, model: used } = await opts.extractor(request);
      mode = "ai";
      model = used;
      if (result.projectType !== "website") {
        warnings.push(
          `This looks like ${/^[aeiou]/i.test(result.projectType) ? "an" : "a"} ${result.projectType} project. Our checklist is built for websites, so some questions may not fit yet.`,
        );
      }
      for (const s of result.items) {
        const suggested: Item = {
          id: makeId("a"),
          decision: s.decision as DecisionId | "deliverable",
          title: s.title.trim(),
          label: s.label,
          reason: s.reason,
          quotes: s.quotes,
          spans: [],
          verified: false,
          source: "request",
        };
        const v = verifyItem(suggested, request, vague);
        if (v.item.label === "confirmed") v.item.title = specificTitle({ ...v.item, title: stripVague(v.item.title) }, request);
        aiSuggested++;
        if (v.item.verified) verifiedQuotes++;
        if (v.downgraded) downgraded++;
        items.push(v.item);
      }
    } catch (e) {
      warnings.push(
        `Limited analysis: the AI step failed (${e instanceof Error ? e.message : "unknown error"}), so only our rule checks ran.`,
      );
    }
  } else {
    warnings.push("Limited analysis: no AI key is set, so only our rule checks ran.");
  }

  if (mode === "rules") items = ruleOnlyItems(request);

  // If the AI forgot the main deliverable ("website", "app"...) or it couldn't be confirmed, our own rule adds it.
  if (!items.some((i) => i.decision === "deliverable" && i.label === "confirmed")) {
    const d = deliverableItem(request);
    if (d) {
      // Drop AI deliverable suggestions we couldn't verify; the rule's verified one replaces them.
      items = items.filter((i) => !(i.decision === "deliverable" && !i.verified));
      items.push(d);
    }
  }

  // Add explicit facts (dates, money, page counts) the AI didn't confirm.
  for (const f of factItems(request)) {
    const covered = items.some((i) => i.decision === f.decision && i.label === "confirmed");
    // “in 2 days” is a real number, but far too short: the vague check flags it instead.
    const flagged = vague.some((v) => v.decision === f.decision && overlaps(v, f.spans[0]));
    if (!covered && !flagged) items.push(f);
  }
  // Add vague words not already flagged on the same topic. (An Unclear item on a
  // different topic that happens to cover the same sentence must not hide it:
  // "Budget is low and we need it urgently" is about budget AND deadline.)
  for (const v of vagueItems(vague)) {
    const covered = items.some(
      (i) =>
        i.label === "unclear" &&
        i.decision === v.decision &&
        !i.id.startsWith("k") && // a generic “mentioned” item never hides a specific vague word
        i.spans.some((s) => overlaps(s, v.spans[0])),
    );
    if (!covered) items.push(v);
  }
  // In rule-only mode, a vague word or a confirmed fact replaces a generic "mentioned" item on the same topic.
  if (mode === "rules") {
    items = items.filter(
      (i) =>
        !(
          i.id.startsWith("k") &&
          items.some((o) => o !== i && o.decision === i.decision && (o.id.startsWith("v") || o.label === "confirmed"))
        ),
    );
  }

  const tension = tensionItem(items, vague, request);
  if (tension) items.push(tension);

  // Order items by where they appear in the request.
  items.sort((a, b) => (a.spans[0]?.start ?? Infinity) - (b.spans[0]?.start ?? Infinity));

  const r = recompute(request, items, vague);
  return {
    version: 1,
    mode,
    model,
    request,
    items: r.items,
    decisions: r.decisions,
    questions: r.questions,
    brief: r.brief,
    vague: vague.map(({ kind: _k, ...v }) => v),
    warnings,
    stats: { ...r.counts, aiSuggested, verifiedQuotes, downgraded, ms: Date.now() - t0 },
  };
}
