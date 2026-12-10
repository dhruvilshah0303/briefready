"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Analysis, DecisionState, Item, Question } from "@/lib/types";
import type { ReplyAnalysis } from "@/lib/reply";
import { recompute } from "@/lib/analyze";
import { briefMarkdown } from "@/lib/brief";
import { questionsMessage } from "@/lib/questions";
import { SAMPLES } from "@/lib/samples";
import { MAX_CHARS, makeId } from "@/lib/text";
import { RequestView } from "@/components/RequestView";
import { ReviewTab } from "@/components/ReviewTab";
import { BriefTab, type CheckItem } from "@/components/BriefTab";
import { QuestionsTab } from "@/components/QuestionsTab";
import { ChecksPanel } from "@/components/ChecksPanel";
import { ReplyTab, type Change } from "@/components/ReplyTab";
import { HowItWorks } from "@/components/HowItWorks";
import { LoadingSteps } from "@/components/LoadingSteps";
import { Button } from "@/components/ui";

const STORAGE_KEY = "briefready:draft:v1";

interface Draft {
  text: string;
  analysis: Analysis | null;
  items: Item[];
  customQuestions: Question[] | null;
  overrides: Record<string, string>;
  checked: Record<string, boolean>;
  userChecks: CheckItem[];
  replies: string[];
  changes: Change[] | null;
}

const EMPTY: Draft = {
  text: "",
  analysis: null,
  items: [],
  customQuestions: null,
  overrides: {},
  checked: {},
  userChecks: [],
  replies: [],
  changes: null,
};

type Tab = "review" | "brief" | "questions" | "reply";

/** Which checklist decisions changed status between two states (for the "What changed" view). */
function diffDecisions(before: DecisionState[], after: DecisionState[], items: Item[]): Change[] {
  const changes: Change[] = [];
  for (const a of after) {
    const b = before.find((x) => x.id === a.id);
    if (!b || b.status === a.status) continue;
    const quote = items.find((i) => a.itemIds.includes(i.id) && i.source === "reply" && i.quotes[0])?.quotes[0];
    changes.push({ title: a.title, from: b.status, to: a.status, quote });
  }
  return changes;
}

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
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const [justAnalysed, setJustAnalysed] = useState(false);

  // Move keyboard / screen-reader focus to the results after an analysis.
  useEffect(() => {
    if (justAnalysed && d.analysis) {
      resultsHeading.current?.focus();
      setJustAnalysed(false);
    }
  }, [justAnalysed, d.analysis]);

  // Load the saved draft (this browser only).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setD({ ...EMPTY, ...(JSON.parse(raw) as Draft) });
    } catch {
      /* storage unavailable: start fresh */
    }
    setLoaded(true);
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
      /* ignore */
    }
  }, [d, loaded]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const live = useMemo(() => (d.analysis ? recompute(d.analysis.request, d.items) : null), [d.analysis, d.items]);
  const questions = d.customQuestions ?? live?.questions ?? [];
  const checks: CheckItem[] = [
    ...(live?.brief.checklist ?? []).map((text) => ({ text, done: !!d.checked[text] })),
    ...d.userChecks,
  ];

  async function run() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: d.text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      const a = data as Analysis;
      setD((p) => ({ ...EMPTY, text: p.text, analysis: a, items: a.items }));
      setTab("review");
      setSelected(null);
      setJustAnalysed(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function sendReply(reply: string) {
    if (!live) return;
    setReplyError(null);
    setReplyLoading(true);
    try {
      const open = live.decisions.filter((x) => x.status !== "settled").map((x) => x.id);
      const res = await fetch("/api/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reply, open, questions: questions.slice(0, 8).map((q) => q.text) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      const r = data as ReplyAnalysis;
      const nextItems = [...d.items, ...r.items];
      const after = recompute(d.analysis!.request, nextItems);
      const changes = diffDecisions(live.decisions, after.decisions, after.items);
      setD((p) => ({ ...p, items: nextItems, replies: [...p.replies, r.reply], changes, customQuestions: null }));
      if (r.warnings.length) setToast(r.warnings[0]);
    } catch (e) {
      setReplyError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setReplyLoading(false);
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
      fields: live.brief.fields.map((f) => ({ ...f, value: d.overrides[f.key] ?? f.value })),
      checklist: checks.map((c) => c.text),
    };
    return briefMarkdown(brief, d.analysis.request);
  }

  const updateItem = (id: string, patch: Partial<Item>) =>
    setD((p) => ({ ...p, items: p.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));

  // ---------------- input screen ----------------
  if (!d.analysis) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <Header />
        <section className="mt-8 rounded-2xl border border-line bg-white p-5 shadow-sm">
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
            onChange={(e) => setD({ ...d, text: e.target.value })}
            onKeyDown={(e) => {
              // Ctrl+Enter (Cmd+Enter on Mac) analyses without reaching for the mouse.
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && d.text.trim() && !loading) {
                e.preventDefault();
                run();
              }
            }}
            aria-describedby="req-help"
          />
          <div className="mt-1 flex justify-between gap-2 text-xs text-muted">
            <span id="req-help">One request at a time. Remove names and phone numbers before pasting. Tip: Ctrl+Enter to analyse.</span>
            <span>
              {d.text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted">Try a sample:</span>
            {SAMPLES.map((s) => (
              <button
                key={s.id}
                className="rounded-full border border-line bg-soft px-3 py-1 text-xs font-semibold hover:border-teal"
                onClick={() => setD({ ...d, text: s.text })}
              >
                {s.name}
              </button>
            ))}
          </div>
          {error && <p className="mt-3 rounded bg-bad-bg p-2 text-sm text-bad" role="alert">{error}</p>}
          <div className="mt-4 flex items-center gap-3">
            <Button variant="primary" onClick={run} disabled={loading || !d.text.trim()}>
              {loading ? "Analysing…" : "Analyse request"}
            </Button>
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
  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Header compact />
        <div className="flex gap-2">
          <Button onClick={() => setD({ ...d, analysis: null })}>← Edit request</Button>
          <Button
            onClick={() => {
              if (confirm("Clear this draft from this browser?")) setD(EMPTY);
            }}
          >
            New request
          </Button>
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

      <div className="mt-4 grid gap-4 lg:grid-cols-[2fr_3fr]">
        <section className="no-print h-fit min-w-0 rounded-xl border border-line bg-white p-4" aria-label="Original request">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Original request (read-only)</h2>
          <RequestView
            text={a.request}
            items={d.items.filter((i) => i.source !== "reply")}
            selected={selected}
            onSelect={(id) => {
              setSelected(id);
              setTab("review");
            }}
          />
          <p className="mt-3 text-xs text-muted">
            <mark className="hl-confirmed">green</mark> = confirmed, <mark className="hl-unclear">yellow</mark> = unclear. Click a phrase to see its item.
          </p>
          {d.replies.length > 0 && (
            <p className="mt-2 text-xs font-semibold text-teal">
              + {d.replies.length} client {d.replies.length === 1 ? "reply" : "replies"} (see the Client reply tab)
            </p>
          )}
          <ChecksPanel analysis={a} items={live?.items ?? d.items} />
        </section>

        <section aria-label="Review" className="min-w-0">
          <div className="no-print mb-3 flex gap-1 overflow-x-auto whitespace-nowrap border-b border-line" role="tablist">
            {(
              [
                ["review", `Review`],
                ["brief", "Brief"],
                ["questions", `Questions (${Math.min(5, questions.length)})`],
                ["reply", d.replies.length ? `Client reply (${d.replies.length})` : "Client reply ↺"],
              ] as Array<[Tab, string]>
            ).map(([t, label]) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`-mb-px rounded-t-lg border-b-2 px-4 py-2 text-sm font-bold ${tab === t ? "border-teal text-teal" : "border-transparent text-muted hover:text-ink"}`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "review" && live && (
            <ReviewTab
              items={live.items}
              decisions={live.decisions}
              selected={selected}
              onSelect={setSelected}
              onChange={(id, patch) => {
                // a Missing item from the checklist becomes a real item once the user touches it
                if (!d.items.some((i) => i.id === id)) {
                  const base = live.items.find((i) => i.id === id)!;
                  setD((p) => ({ ...p, items: [...p.items, { ...base, ...patch }] }));
                } else updateItem(id, patch);
              }}
              onDelete={(id) => setD((p) => ({ ...p, items: p.items.filter((i) => i.id !== id) }))}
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
              onDownload={() => {
                const blob = new Blob([currentBriefMd()], { type: "text/markdown" });
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = "project-brief.md";
                link.click();
                URL.revokeObjectURL(url);
              }}
            />
          )}
          {tab === "reply" && (
            <ReplyTab
              questions={questions}
              replies={d.replies}
              changes={d.changes}
              loading={replyLoading}
              error={replyError}
              onSubmit={sendReply}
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
        </section>
      </div>

      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 rounded-lg bg-ink px-4 py-2 text-sm text-white shadow-lg" role="status">
          {toast}
        </div>
      )}
      <PrivacyNote />
    </main>
  );
}

function Header({ compact = false }: { compact?: boolean }) {
  return (
    <header>
      <h1 className={`font-serif font-bold text-teal ${compact ? "text-2xl" : "text-5xl"}`}>BriefReady</h1>
      {!compact && (
        <p className="mt-2 font-serif text-xl text-ink-2">
          Paste a client’s message. See what they actually asked for, what’s still vague, and what{" "}
          <em className="text-orange">nobody has decided yet</em>.
        </p>
      )}
      {!compact && (
        <p className="mt-3 inline-block rounded-lg bg-teal px-3 py-1.5 text-sm text-white">
          <b>Quote it or ask it:</b> if a detail can’t be quoted from the client’s words, it becomes a question.
        </p>
      )}
    </header>
  );
}

function PrivacyNote() {
  return (
    <footer className="no-print mx-auto mt-8 max-w-3xl text-center text-xs leading-5 text-muted">
      Your text is sent to Google’s Gemini API for analysis and is not stored by BriefReady. On Gemini’s free tier, Google may use
      submitted text to improve its products, so please remove names, phone numbers and other personal details first. Drafts are saved only
      in this browser.
      <br />
      BriefReady · Team Duo Dynamic · CodeEncoders India 2026
    </footer>
  );
}
