// The pipeline: prepare → rule checks → AI step → quote check → clash check
// → checklist (Missing) → questions → brief.

import type { Analysis, DecisionId, Item, ProjectType } from "./types";
import { checklistFor, decisionDef, detectProjectType } from "./checklist";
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
    title: decisionDef(v.decision).title,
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
function ruleOnlyItems(request: string, type: ProjectType): Item[] {
  const items: Item[] = [];
  const d = deliverableItem(request);
  if (d) items.push(d);
  for (const def of checklistFor(type)) {
    const re = new RegExp(def.keywords.source, `${def.keywords.flags.replace("g", "")}g`);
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
export function recompute(request: string, itemsIn: Item[], type: ProjectType = "website") {
  const base = itemsIn.filter((i) => !(i.source === "checklist" && i.label === "missing" && !i.edited));
  const items = [...base, ...missingItems(base, type)];
  const decisions = decisionStates(items, type);
  const questions = buildQuestions(items, decisions, request, type);
  const brief = composeBrief(items, type);
  const count = (l: Item["label"]) => items.filter((i) => i.label === l && !i.superseded).length;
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

/** Honest notices about input our rule checks can't read well. */
export function inputNotices(text: string): string[] {
  const letters = text.match(/\p{L}/gu) ?? [];
  if (letters.length === 0) {
    return ["We couldn’t find any words in this request (only numbers or symbols), so everything is listed as Missing. Paste the client’s message as they wrote it."];
  }
  const latin = letters.filter((c) => /\p{Script=Latin}/u.test(c)).length;
  if (latin / letters.length < 0.6) {
    return ["Most of this request is not in English letters (for example Gujarati or Hindi script). Our own checks read English and Hinglish, so fewer details may be found; the AI can still read it. Typing it in English letters works best."];
  }
  return [];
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
  let aiType: string | undefined;

  if (opts.extractor) {
    try {
      const { result, model: used } = await opts.extractor(request);
      mode = "ai";
      model = used;
      aiType = result.projectType;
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

  warnings.push(...inputNotices(request));

  // Improvement 2: the checklist depends on the project type, chosen by our code from the client's words.
  const { type: projectType, quote: projectTypeQuote } = detectProjectType(request, aiType);
  if (aiType === "design" || aiType === "other") {
    warnings.push("This doesn’t look like a website, app, store or booking system, so some checklist questions may not fit. You can change the project type above the checklist.");
  }

  if (mode === "rules") items = ruleOnlyItems(request, projectType);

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
          (items.some((o) => o !== i && o.decision === i.decision && (o.id.startsWith("v") || o.label === "confirmed")) ||
            // a generic mention inside a sentence that a confirmed fact already explains (“Pages: Home, Menu and Contact” is not a feature)
            items.some((o) => o.label === "confirmed" && o.spans.some((s) => i.spans.some((t) => s.start <= t.start + 2 && s.end >= t.end - 2))))
        ),
    );
  }

  const tension = tensionItem(items, vague, request);
  if (tension) items.push(tension);

  // Order items by where they appear in the request.
  items.sort((a, b) => (a.spans[0]?.start ?? Infinity) - (b.spans[0]?.start ?? Infinity));

  const r = recompute(request, items, projectType);
  return {
    version: 1,
    mode,
    model,
    request,
    projectType,
    projectTypeQuote,
    items: r.items,
    decisions: r.decisions,
    questions: r.questions,
    brief: r.brief,
    vague: vague.map(({ kind: _k, ...v }) => v),
    warnings,
    stats: { ...r.counts, aiSuggested, verifiedQuotes, downgraded, ms: Date.now() - t0 },
  };
}
