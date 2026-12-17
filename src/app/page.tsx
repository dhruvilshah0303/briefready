"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Analysis, Item, ProjectType } from "@/lib/types";
import type { ReplyAnalysis } from "@/lib/reply";
import { recompute } from "@/lib/analyze";
import { briefMarkdown } from "@/lib/brief";
import { questionsMessage } from "@/lib/questions";
import { SAMPLES } from "@/lib/samples";
import { cleanRequest, MAX_CHARS, makeId } from "@/lib/text";
import { collectEntities, leaksPersonal, maskKnown, maskText } from "@/lib/privacy";
import { restoreAnalysis, restoreReply } from "@/lib/shield";
import { mergeThread, threadChoices, type ReplyRecord } from "@/lib/thread";
import { postJSON } from "@/lib/net";
import { RequestView } from "@/components/RequestView";
import { ReviewTab } from "@/components/ReviewTab";
import { BriefTab, type CheckItem } from "@/components/BriefTab";
import { QuestionsTab } from "@/components/QuestionsTab";
import { ChecksPanel } from "@/components/ChecksPanel";
import { ReplyTab } from "@/components/ReplyTab";
import { HowItWorks } from "@/components/HowItWorks";
import { LoadingSteps } from "@/components/LoadingSteps";
import { PrivacyPreview } from "@/components/PrivacyPreview";
import { Button, ConfirmButton } from "@/components/ui";
import { EMPTY, readDraft, STORAGE_KEY, type Draft } from "@/lib/draft";
import { encodeBrief } from "@/lib/share";
import { PROJECT_TYPE_DEFS } from "@/lib/checklist";
import { Header, NextStep, PrivacyNote, ProjectTypePicker, type Tab } from "@/components/PageParts";

export default function Home() {
  const [d, setD] = useState<Draft>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("review");
  const [selected, setSelected] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [aiOn, setAiOn] = useState<boolean | null>(null);
  const [replyLoading, setReplyLoading] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const busy = useRef(false); // blocks a second click before React re-renders
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const [justAnalysed, setJustAnalysed] = useState(false);

  // Move keyboard / screen-reader focus to the results after an analysis.
  useEffect(() => {
    if (justAnalysed && d.analysis) {
      resultsHeading.current?.focus();
      window.scrollTo({ top: 0 });
      setJustAnalysed(false);
    }
  }, [justAnalysed, d.analysis]);

  // Load the saved draft (this browser only).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const saved = readDraft(raw);
      if (saved) setD(saved);
      else if (raw) setNotice("Your saved draft couldn’t be read, so we started fresh.");
      localStorage.removeItem("briefready:draft:v1");
    } catch {
      /* storage unavailable (private mode): start fresh */
    }
    setLoaded(true);
    // Wake the analysis routes up while the user is still typing (serverless cold starts).
    for (const route of ["/api/analyze", "/api/reply"]) fetch(route).catch(() => {});
    fetch("/api/health")
      .then((r) => r.json())
      .then((h) => setAiOn(Boolean(h.ai)))
      .catch(() => setAiOn(null));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
    } catch {
      /* full or blocked storage: the app still works, it just won't remember */
    }
  }, [d, loaded]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const type: ProjectType = d.projectType ?? d.analysis?.projectType ?? "website";

  // Replay the whole conversation (request + replies + the user's choices) every time.
  const thread = useMemo(() => mergeThread(d.items, d.replies, d.choices, type), [d.items, d.replies, d.choices, type]);
  const live = useMemo(() => (d.analysis ? recompute(d.analysis.request, thread.items, type) : null), [d.analysis, thread, type]);
  const choices = useMemo(() => threadChoices(thread.items, thread.events), [thread]);
  const settledBefore = useMemo(() => {
    if (!d.analysis || !d.replies.length) return null;
    const prev = mergeThread(d.items, d.replies.slice(0, -1), d.choices, type);
    return recompute(d.analysis.request, prev.items, type).counts.settledDecisions;
  }, [d.analysis, d.items, d.replies, d.choices, type]);
  const requestPii = useMemo(() => (d.analysis ? maskText(d.analysis.request, d.entities).hits : []), [d.analysis, d.entities]);

  const questions = d.customQuestions ?? live?.questions ?? [];
  const checks: CheckItem[] = [
    ...(live?.brief.checklist ?? []).map((text) => ({ text, done: !!d.checked[text] })),
    ...d.userChecks,
  ];

  async function run() {
    if (busy.current) return;
    const original = cleanRequest(d.text).slice(0, MAX_CHARS);
    if (!original) {
      setError("Paste the client’s message first, or try a sample.");
      return;
    }
    busy.current = true;
    setError(null);
    setLoading(true);
    try {
      // Improvement 3: hide personal details before the text leaves this browser.
      const entities = collectEntities(original, [], d.shown);
      const { masked } = maskText(original, entities);
      if (leaksPersonal(masked, entities)) throw new Error("Privacy Shield couldn’t hide every detail, so nothing was sent. Please remove them by hand.");
      const data = await postJSON<Analysis>("/api/analyze", { text: masked });
      if (!Array.isArray(data.items) || typeof data.request !== "string") throw new Error("Got an unexpected answer. Please try again.");
      const a = restoreAnalysis(data, original, entities);
      setD((p) => ({ ...EMPTY, text: p.text, shown: p.shown, entities, analysis: a, items: a.items }));
      setTab("review");
      setSelected(null);
      setJustAnalysed(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
      busy.current = false;
    }
  }

  async function sendReply(replyRaw: string) {
    if (!live || !d.analysis || busy.current) return;
    busy.current = true;
    setReplyError(null);
    setReplyLoading(true);
    try {
      const original = cleanRequest(replyRaw).slice(0, MAX_CHARS);
      const entities = collectEntities(original, d.entities, d.shown);
      const { masked } = maskText(original, entities);
      const qs = questions.slice(0, 10).map((q) => maskKnown(q.text, entities));
      if (leaksPersonal(masked, entities) || qs.some((q) => leaksPersonal(q, entities))) {
        throw new Error("Privacy Shield couldn’t hide every detail, so nothing was sent. Please remove them by hand.");
      }
      const open = live.decisions.filter((x) => x.status !== "settled").map((x) => x.id);
      const data = await postJSON<ReplyAnalysis>("/api/reply", { reply: masked, open, questions: qs });
      if (!Array.isArray(data.items)) throw new Error("Got an unexpected answer. Please try again.");
      const r = restoreReply(data, original, entities);
      const rec: ReplyRecord = { id: makeId("reply"), text: r.reply, items: r.items, mode: r.mode, warnings: r.warnings, at: Date.now() };
      setD((p) => ({ ...p, entities, replies: [...p.replies, rec], customQuestions: null }));
      if (r.warnings.length) setToast(r.warnings[0]);
    } catch (e) {
      setReplyError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setReplyLoading(false);
      busy.current = false;
    }
  }

  async function copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text);
      setToast(`${what} copied`);
    } catch {
      setToast("Couldn’t copy. Please select and copy manually.");
    }
  }

  function currentBriefMd() {
    if (!live || !d.analysis) return "";
    const brief = {
      fields: live.brief.fields.map((f) => ({ ...f, value: d.overrides[f.key] ?? f.value, conflict: f.key in d.overrides ? undefined : f.conflict })),
      checklist: checks.map((c) => c.text),
    };
    return briefMarkdown(brief, d.analysis.request);
  }

  async function shareLink() {
    if (!live || !d.analysis) return;
    const sourceText = (f: (typeof live.brief.fields)[number]) =>
      f.key in d.overrides ? "added by you" : f.reply ? `from client reply ${f.reply}` : f.sources[0] === "user" ? "added by you" : "from the request";
    const fields = live.brief.fields.map((f) => {
      const value = d.overrides[f.key] ?? f.value;
      return { label: f.label, value, conflict: f.key in d.overrides ? undefined : f.conflict, from: value ? sourceText(f) : "" };
    });
    const deliverables = live.brief.fields.find((f) => f.key === "deliverables");
    const title = (deliverables && (d.overrides.deliverables ?? deliverables.value)) || "Project brief";
    try {
      const hash = await encodeBrief({
        v: 1,
        title: title.slice(0, 200),
        type: PROJECT_TYPE_DEFS[type].label,
        at: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
        fields: fields.map((f) => ({ ...f, value: f.value?.slice(0, 2000) ?? null })),
        checklist: checks.slice(0, 60).map((c) => ({ text: c.text.slice(0, 300), done: c.done })),
        questions: questions.slice(0, 20).map((q) => q.text.slice(0, 600)),
      });
      await copy(`${window.location.origin}/share#${hash}`, "Share link");
    } catch {
      setToast("Couldn’t make a share link in this browser. Use Copy brief instead.");
    }
  }

  /** Edits go to wherever the item lives: the request items, or the reply it came from. */
  function updateItem(id: string, patch: Partial<Item>) {
    setD((p) => {
      if (p.items.some((i) => i.id === id)) return { ...p, items: p.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) };
      const inReply = p.replies.find((r) => r.items.some((i) => i.id === id));
      if (inReply) {
        return {
          ...p,
          replies: p.replies.map((r) => (r === inReply ? { ...r, items: r.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) } : r)),
        };
      }
      // a Missing item from the checklist becomes a real item once the user touches it
      const base = live?.items.find((i) => i.id === id);
      return base ? { ...p, items: [...p.items, { ...base, ...patch }] } : p;
    });
  }
  function deleteItem(id: string) {
    setD((p) => ({
      ...p,
      items: p.items.filter((i) => i.id !== id),
      replies: p.replies.map((r) => ({ ...r, items: r.items.filter((i) => i.id !== id) })),
    }));
  }

  // ---------------- input screen ----------------
  if (!d.analysis) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <Header />
        <p className="mt-4 rounded-lg border border-ok/30 bg-ok-bg/60 px-3 py-2 text-sm text-ink-2">
          <b>No sign-up and no demo account needed.</b> Paste a message or click a sample below, then press <b>Analyse request</b>. Your
          draft stays in this browser.
        </p>
        <details className="mt-2 rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink-2">
          <summary className="cursor-pointer font-semibold text-teal">🔒 Is it safe to paste a real client message? What happens to the text?</summary>
          <dl className="mt-2 grid gap-2 sm:grid-cols-3">
            <div>
              <dt className="font-bold text-ok">Stays in your browser</dt>
              <dd>Names, phone numbers, emails, UPI IDs, Aadhaar, PAN, GST numbers, PIN codes and addresses. They are replaced with placeholders like [PHONE 1] before anything is sent. Your saved draft also stays here.</dd>
            </div>
            <div>
              <dt className="font-bold text-teal">Sent for analysis</dt>
              <dd>The rest of the message, with those placeholders, goes to our server and to Google’s Gemini AI. You can see exactly what will be sent before you press Analyse.</dd>
            </div>
            <div>
              <dt className="font-bold text-ink">Stored</dt>
              <dd>Nothing, by us: no account, no database, no logs. On Gemini’s free tier, Google may use the text it receives to improve its products.</dd>
            </div>
          </dl>
          <p className="mt-2 text-xs">
            <a href="/privacy" className="font-semibold text-teal underline">
              Full details: how BriefReady handles your data
            </a>{" "}
            (what the Shield can miss, share links, tips for confidential projects).
          </p>
        </details>
        {notice && (
          <p className="mt-3 rounded bg-warn-bg px-3 py-2 text-sm text-warn" role="status">
            {notice}
          </p>
        )}
        <section className="mt-6 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <label htmlFor="req" className="mb-2 block font-serif text-lg font-semibold">
            Paste the client’s message
          </label>
          <textarea
            id="req"
            rows={9}
            maxLength={MAX_CHARS}
            className="w-full rounded-lg border border-line bg-cream p-3 font-serif text-[15px] leading-7 focus:border-teal focus:outline-none"
            placeholder="e.g. Hi, we need a modern website for our shop, quickly. Budget is tight…"
            value={d.text}
            onChange={(e) => {
              setD({ ...d, text: e.target.value });
              setError(null);
            }}
            onKeyDown={(e) => {
              // Ctrl+Enter (Cmd+Enter on Mac) analyses without reaching for the mouse.
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                if (d.text.trim() && !loading) run();
              }
            }}
            aria-describedby="req-help"
            disabled={loading}
          />
          <div className="mt-1 flex justify-between gap-2 text-xs text-muted">
            <span id="req-help">One message at a time, in English or Hinglish. Tip: Ctrl+Enter to analyse.</span>
            <span className={d.text.length >= MAX_CHARS ? "font-bold text-bad" : ""}>
              {d.text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted">Try a sample:</span>
            {SAMPLES.map((s) => (
              <button type="button"
                key={s.id}
                className="rounded-full border border-line bg-soft px-3 py-1 text-xs font-semibold hover:border-teal disabled:opacity-50"
                onClick={() => {
                  setD({ ...d, text: s.text });
                  setError(null);
                }}
                disabled={loading}
              >
                {s.name}
              </button>
            ))}
          </div>
          <PrivacyPreview
            text={d.text}
            shown={d.shown}
            onToggle={(o) => setD((p) => ({ ...p, shown: p.shown.includes(o) ? p.shown.filter((x) => x !== o) : [...p.shown, o] }))}
          />
          {error && (
            <p className="mt-3 rounded bg-bad-bg p-2 text-sm text-bad" role="alert">
              {error}
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button variant="primary" onClick={run} disabled={loading || !d.text.trim()}>
              {loading ? "Analysing…" : error ? "Try again" : "Analyse request"}
            </Button>
            {d.text && !loading && (
              <button type="button" className="text-xs font-semibold text-muted hover:text-ink hover:underline" onClick={() => setD({ ...d, text: "" })}>
                Clear
              </button>
            )}
            {aiOn === false && <span className="text-xs text-warn">AI step is off (no key set): rule checks only.</span>}
          </div>
          {loading && <LoadingSteps />}
        </section>
        <HowItWorks />
        <PrivacyNote />
      </main>
    );
  }

  // ---------------- results screen ----------------
  const a = d.analysis;
  const pendingConflicts = choices.filter((c) => c.chosen === null).length;
  const replyLabel = d.replies.length ? `Client reply (${d.replies.length})` : "Client reply ↺";
  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Header compact />
        <div className="flex flex-wrap gap-2">
          <ConfirmButton
            question={`Go back to edit? The ${d.replies.length} client ${d.replies.length === 1 ? "reply" : "replies"} will be cleared when you analyse again.`}
            yes="Edit request"
            skip={d.replies.length === 0}
            onConfirm={() => setD({ ...d, analysis: null })}
          >
            ← Edit request
          </ConfirmButton>
          <ConfirmButton question="Clear this draft from this browser?" yes="Clear" onConfirm={() => { setD({ ...EMPTY }); setError(null); }}>
            New request
          </ConfirmButton>
        </div>
      </div>

      <h2 ref={resultsHeading} tabIndex={-1} className="sr-only">
        Results: {live?.counts.confirmed ?? 0} confirmed, {live?.counts.unclear ?? 0} unclear, {live?.counts.missing ?? 0} missing
      </h2>
      <div className="mt-3 rounded-lg bg-ink px-4 py-2 text-sm text-white" aria-live="polite">
        <b>Draft.</b> Check it before sending. Every Confirmed item shows the client’s exact words.
        {a.mode === "ai" ? (
          <span className="ml-2 opacity-75">
            AI step: {a.model}. {a.stats.downgraded > 0 && `${a.stats.downgraded} AI suggestion(s) moved to Unclear by our quote check.`}
          </span>
        ) : null}
      </div>
      {a.warnings.map((w) => (
        <p key={w} className="mt-2 rounded bg-warn-bg px-3 py-2 text-sm text-warn" role="status">
          {w}
        </p>
      ))}

      <ProjectTypePicker
        type={type}
        quote={a.projectTypeQuote}
        byUser={d.projectType !== null && d.projectType !== a.projectType}
        onChange={(t) => setD((p) => ({ ...p, projectType: t === a.projectType ? null : t, customQuestions: null, overrides: {} }))}
      />

      <div className="mt-4 grid gap-4 lg:grid-cols-[2fr_3fr]">
        <section className="no-print h-fit min-w-0 rounded-xl border border-line bg-white p-4" aria-label="Original request">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Original request (read-only)</h2>
          <RequestView
            text={a.request}
            items={thread.items.filter((i) => !i.reply && !i.superseded)}
            selected={selected}
            pii={requestPii}
            onSelect={(id) => {
              setSelected(id);
              setTab("review");
              requestAnimationFrame(() => document.getElementById(`item-${id}`)?.scrollIntoView({ block: "center", behavior: "smooth" }));
            }}
          />
          <p className="mt-3 text-xs text-muted">
            <mark className="hl-confirmed">green</mark> = confirmed, <mark className="hl-unclear">yellow</mark> = unclear. Click a phrase to see its
            item.{requestPii.length > 0 && <> <span className="pii">dotted</span> = hidden from the AI.</>}
          </p>
          {d.entities.length > 0 && (
            <p className="mt-2 rounded bg-teal-2/60 px-2 py-1 text-xs text-teal">
              🛡 Privacy Shield: {d.entities.length} personal detail{d.entities.length > 1 ? "s were" : " was"} replaced with placeholders before
              sending. The AI never saw them.
            </p>
          )}
          {d.replies.length > 0 && (
            <p className="mt-2 text-xs font-semibold text-teal">
              + {d.replies.length} client {d.replies.length === 1 ? "reply" : "replies"} (see the Client reply tab)
            </p>
          )}
          <ChecksPanel analysis={a} items={live?.items ?? d.items} />
        </section>

        <section aria-label="Review" className="min-w-0">
          <div className="no-print mb-3 flex gap-1 overflow-x-auto whitespace-nowrap border-b border-line" role="tablist" aria-label="Steps">
            {(
              [
                ["review", `1 · Review${pendingConflicts ? ` ⚠${pendingConflicts}` : ""}`],
                ["brief", "2 · Brief"],
                ["questions", `3 · Questions (${questions.length})`],
                ["reply", `4 · ${replyLabel}`],
              ] as Array<[Tab, string]>
            ).map(([t, label]) => (
              <button type="button"
                key={t}
                role="tab"
                id={`tab-${t}`}
                aria-selected={tab === t}
                aria-controls="tabpanel"
                onClick={() => setTab(t)}
                className={`-mb-px rounded-t-lg border-b-2 px-4 py-2 text-sm font-bold ${tab === t ? "border-teal text-teal" : "border-transparent text-muted hover:text-ink"}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div id="tabpanel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
            {tab === "review" && live && (
              <ReviewTab
                items={live.items}
                decisions={live.decisions}
                type={type}
                choices={choices}
                onChoose={(key, id) => setD((p) => ({ ...p, choices: { ...p.choices, [key]: id }, customQuestions: null }))}
                selected={selected}
                onSelect={setSelected}
                onChange={updateItem}
                onDelete={deleteItem}
                onAdd={(item) => setD((p) => ({ ...p, items: [...p.items, { ...item, id: makeId("u") }] }))}
              />
            )}
            {tab === "brief" && live && (
              <BriefTab
                brief={live.brief}
                overrides={d.overrides}
                onOverride={(key, value) =>
                  setD((p) => {
                    const o = { ...p.overrides };
                    if (value === null) delete o[key];
                    else o[key] = value;
                    return { ...p, overrides: o };
                  })
                }
                checks={checks}
                onChecks={(c) =>
                  setD((p) => ({
                    ...p,
                    checked: Object.fromEntries(c.filter((x) => !x.user).map((x) => [x.text, x.done])),
                    userChecks: c.filter((x) => x.user),
                  }))
                }
                onCopy={() => copy(currentBriefMd(), "Brief")}
                onShare={shareLink}
                openQuestions={questions.map((q) => q.text)}
                onDownload={() => {
                  const blob = new Blob([currentBriefMd()], { type: "text/markdown" });
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement("a");
                  link.href = url;
                  link.download = "project-brief.md";
                  link.click();
                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                }}
              />
            )}
            {tab === "questions" && (
              <QuestionsTab
                questions={questions}
                custom={d.customQuestions !== null}
                onChange={(q) => setD((p) => ({ ...p, customQuestions: q }))}
                onReset={() => setD((p) => ({ ...p, customQuestions: null }))}
                onCopy={(q) => copy(questionsMessage(q), "Questions")}
              />
            )}
            {tab === "reply" && live && (
              <ReplyTab
                questions={questions}
                replies={d.replies}
                events={thread.events}
                choices={choices}
                items={thread.items}
                decisions={live.decisions}
                settledBefore={settledBefore}
                type={type}
                entities={d.entities}
                loading={replyLoading}
                error={replyError}
                onSubmit={sendReply}
                onUndo={(id) => {
                  setD((p) => ({ ...p, replies: p.replies.filter((r) => r.id !== id), customQuestions: null }));
                  setToast("Reply undone. The brief is back to how it was without it.");
                }}
                onChoose={(key, id) => setD((p) => ({ ...p, choices: { ...p.choices, [key]: id }, customQuestions: null }))}
              />
            )}
            <NextStep tab={tab} onGo={setTab} conflicts={pendingConflicts} />
          </div>
        </section>
      </div>

      {toast && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-ink px-4 py-2 text-sm text-white shadow-lg" role="status">
          {toast}
        </div>
      )}
      <PrivacyNote />
    </main>
  );
}
