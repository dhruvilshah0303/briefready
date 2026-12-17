"use client";

// Improvement 1 (Round 3): Client-Reply Round Trip v2.
// Paste a reply → the same quote check runs on it → each answer is compared with what was
// confirmed before (same / changed / conflict) → the user sees every change, can choose,
// can undo a whole reply, and can read each decision's history.

import { useEffect, useMemo, useState } from "react";
import type { DecisionState, Item, ProjectType, Question } from "@/lib/types";
import type { Choice, ReplyRecord, ThreadEvent } from "@/lib/thread";
import { decisionHistory } from "@/lib/thread";
import { decisionDef } from "@/lib/checklist";
import { collectEntities, maskText, PII_LABEL, type PiiEntity } from "@/lib/privacy";
import { MAX_CHARS } from "@/lib/text";
import { SAMPLE_REPLIES } from "@/lib/samples";
import { Button, ConfirmButton } from "./ui";
import { ChoiceCard } from "./ChoiceCard";
import { RequestView } from "./RequestView";

const title = (d: string) => (d === "deliverable" ? "Deliverables" : decisionDef(d as never).title);

function EventLine({ ev }: { ev: ThreadEvent }) {
  const t = title(ev.decision);
  if (ev.kind === "answered")
    return (
      <li>
        <span className="font-bold text-ok">✓ {t}</span>: answered <span className="italic text-ink-2">(“{ev.after}”)</span>
      </li>
    );
  if (ev.kind === "added")
    return (
      <li>
        <span className="font-bold text-teal">+ {t}</span>: added <span className="italic text-ink-2">(“{ev.after}”)</span>
      </li>
    );
  if (ev.kind === "same")
    return (
      <li>
        <span className="font-bold text-muted">= {t}</span>: same as {ev.beforeFrom} <span className="italic text-ink-2">(“{ev.after}”)</span>
      </li>
    );
  if (ev.kind === "unclear")
    return (
      <li>
        <span className="font-bold text-warn">? {t}</span>: mentioned, but still vague <span className="italic text-ink-2">(“{ev.after}”)</span>
      </li>
    );
  return null;
}

export function ReplyTab({
  questions,
  replies,
  events,
  choices,
  items,
  decisions,
  settledBefore,
  type,
  entities,
  loading,
  error,
  onSubmit,
  onUndo,
  onChoose,
}: {
  questions: Question[];
  replies: ReplyRecord[];
  events: ThreadEvent[][];
  choices: Choice[];
  items: Item[];
  decisions: DecisionState[];
  settledBefore: number | null; // settled decisions before the latest reply
  type: ProjectType;
  entities: PiiEntity[];
  loading: boolean;
  error: string | null;
  onSubmit: (reply: string) => void;
  onUndo: (replyId: string) => void;
  onChoose: (key: string, itemId: string) => void;
}) {
  const [text, setText] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  // Clear the box once a reply has been added successfully.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs only when the number of replies changes
  useEffect(() => setText(""), [replies.length]);

  const last = events.length ? events[events.length - 1] : null;
  const lastNum = events.length;
  const lastChoices = choices.filter((c) => c.sides[1].reply === lastNum);
  const settledNow = decisions.filter((d) => d.status === "settled").length;
  const preview = useMemo(() => {
    if (!text.trim()) return [];
    const known = new Set(entities.map((e) => e.placeholder));
    const table = collectEntities(text, entities);
    return maskText(text, table).hits.map((h) => ({ ...h, isNew: !known.has(h.placeholder) }));
  }, [text, entities]);

  const historyDecisions = [...new Set(items.filter((i) => i.reply && i.label !== "missing").map((i) => i.decision as string))];

  return (
    <div>
      <p className="mb-3 text-sm text-muted">
        Sent the questions and got an answer? Paste the client’s reply. It goes through the same quote check: only words really in the reply
        can confirm anything. Dates, amounts, pages and app platforms are compared with what was agreed before, so a change never slips in unseen.
      </p>
      <div className="mb-3 grid gap-2 text-xs sm:grid-cols-3" role="note" aria-label="What Changed, Conflict and Removed mean">
        <div className="rounded-lg border border-line border-l-4 border-l-teal bg-white p-2">
          <b className="text-teal">↻ Changed</b>: the client says it’s a change, so the new answer is used (you can switch back).
          <span className="mt-1 block text-muted">e.g. earlier “live by 28 December”, now “let’s make it 15 February <b>instead</b>”</span>
        </div>
        <div className="rounded-lg border border-line border-l-4 border-l-orange bg-white p-2">
          <b className="text-orange">⚠ Conflict</b>: two answers disagree and the client didn’t say which is new, so you choose.
          <span className="mt-1 block text-muted">e.g. earlier “budget around ₹15,000”, now just “budget is ₹18,000”</span>
        </div>
        <div className="rounded-lg border border-line border-l-4 border-l-teal bg-white p-2">
          <b className="text-teal">− Removed</b>: the client no longer needs something agreed earlier.
          <span className="mt-1 block text-muted">e.g. “we don’t need home delivery any more”</span>
        </div>
      </div>

      {last && (
        <section className="mb-4 rounded-lg border border-ok bg-ok-bg/50 p-3" aria-label="What changed">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-serif text-base font-semibold text-ok">What changed after reply {lastNum}</h3>
            <span className="flex-1" />
            {replies.length > 0 && (
              <ConfirmButton question="Undo this reply? The brief goes back to how it was." yes="Undo" onConfirm={() => onUndo(replies[replies.length - 1].id)}>
                ↶ Undo this reply
              </ConfirmButton>
            )}
          </div>
          {settledBefore !== null && (
            <p className="text-sm">
              Decisions settled: <b>{settledBefore}</b> → <b>{settledNow}</b> of {decisions.length}
            </p>
          )}
          {last.length === 0 ? (
            <p className="mt-1 text-sm">
              Nothing in this reply answered a checklist question clearly. Check the Review tab, or ask again with the Questions tab.
            </p>
          ) : (
            <ul className="mt-1 space-y-1 text-sm">
              {last.map((ev) => (
                <EventLine key={ev.itemId} ev={ev} />
              ))}
            </ul>
          )}
          {lastChoices.length > 0 && (
            <div className="mt-2 space-y-2">
              {lastChoices.map((c) => (
                <ChoiceCard key={c.key} choice={c} onChoose={onChoose} />
              ))}
            </div>
          )}
        </section>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const t = text.trim();
          if (!t || loading) return;
          if (replies.some((r) => r.text.trim() === t)) {
            setLocalError("This reply is already added. Paste the client’s next reply, or undo the earlier one below.");
            return;
          }
          setLocalError(null);
          onSubmit(t);
        }}
      >
        <label htmlFor="reply" className="mb-1 block font-semibold">
          Client’s reply {replies.length > 0 && `#${replies.length + 1}`}
        </label>
        <textarea
          id="reply"
          rows={5}
          maxLength={MAX_CHARS}
          className="w-full rounded-lg border border-line bg-cream p-3 font-serif text-[15px] leading-7 focus:border-teal focus:outline-none"
          placeholder="e.g. We need it live by 28 December. Budget around ₹15,000. Pages: Home, Menu and Contact."
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setLocalError(null);
          }}
        />
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted">No client reply yet? Try one:</span>
          {SAMPLE_REPLIES.map((r) => (
            <button
              key={r.name}
              type="button"
              className="rounded-full border border-line bg-soft px-2 py-0.5 font-semibold hover:border-teal"
              onClick={() => {
                setText(r.text);
                setLocalError(null);
              }}
            >
              {r.name}
            </button>
          ))}
        </div>
        {preview.length > 0 && (
          <p className="mt-1 text-xs text-teal" role="status">
            🛡 Privacy Shield will hide {preview.length} personal detail{preview.length > 1 ? "s" : ""} in this reply before sending:{" "}
            {preview.map((h) => `${PII_LABEL[h.kind]} (${h.text})`).join(", ")}.
          </p>
        )}
        {(localError || error) && (
          <p className="mt-2 rounded bg-bad-bg p-2 text-sm text-bad" role="alert">
            {localError || error}
          </p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Button type="submit" variant="primary" disabled={loading || !text.trim()}>
            {loading ? "Checking the reply…" : "Update the brief"}
          </Button>
          <span className="text-xs text-muted">{questions.length} open question(s) are sent along to help understand the reply.</span>
        </div>
      </form>

      {historyDecisions.length > 0 && (
        <section className="mt-5" aria-label="History by decision">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">History by decision</h3>
          <ul className="space-y-2">
            {historyDecisions.map((d) => (
              <li key={d} className="rounded-lg border border-line bg-white p-2 text-sm">
                <b>{title(d)}</b>
                <ol className="mt-1 flex flex-wrap items-center gap-1 text-xs">
                  {decisionHistory(items, d, type).map((h, n) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: a history never reorders, and two entries can share a source
                    <li key={`${h.from}-${n}`} className="flex items-center gap-1">
                      {n > 0 && <span aria-hidden className="text-muted">→</span>}
                      <span
                        className={`rounded px-1.5 py-0.5 ${
                          h.status === "current"
                            ? h.label === "confirmed"
                              ? "bg-ok-bg text-ok"
                              : "bg-warn-bg text-warn"
                            : h.status === "conflict"
                              ? "bg-orange text-white"
                              : "bg-soft text-muted line-through decoration-1"
                        }`}
                        title={h.status === "replaced" ? "Replaced by a later answer" : h.status === "repeat" ? "Said again, nothing changed" : undefined}
                      >
                        <b className="no-underline">{h.from}:</b> “{h.words}”
                        {h.status === "repeat" ? " (again)" : ""}
                      </span>
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ul>
        </section>
      )}

      {replies.length > 0 && (
        <section className="mt-5" aria-label="Replies so far">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Replies so far (answered words are highlighted)</h3>
          <ol className="space-y-2">
            {replies.map((r, n) => {
              const mine = items.filter((i) => i.reply === n + 1);
              const pii = maskText(r.text, entities).hits;
              return (
                <li key={r.id} className="rounded-lg border border-line bg-white p-3">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-teal">Reply {n + 1}</span>
                    {r.mode === "rules" && <span className="text-[11px] text-warn">rule checks only</span>}
                    <span className="flex-1" />
                    <ConfirmButton
                      question={n === replies.length - 1 ? "Undo this reply?" : `Undo reply ${n + 1}? Later replies stay.`}
                      yes="Undo"
                      onConfirm={() => onUndo(r.id)}
                    >
                      ↶ Undo reply
                    </ConfirmButton>
                  </div>
                  <RequestView text={r.text} items={mine} selected={null} onSelect={() => {}} pii={pii} label={`Client reply ${n + 1}`} />
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </div>
  );
}
