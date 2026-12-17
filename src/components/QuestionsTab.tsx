"use client";

import { useState } from "react";
import type { Question } from "@/lib/types";
import { SHOW_FIRST } from "@/lib/questions";
import { Button, TierBadge } from "./ui";

export function QuestionsTab({
  questions,
  custom,
  onChange,
  onReset,
  onCopy,
}: {
  questions: Question[];
  custom: boolean;
  onChange: (q: Question[]) => void;
  onReset: () => void;
  onCopy: (q: Question[]) => void;
}) {
  const [showMore, setShowMore] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);
  const [ownText, setOwnText] = useState("");
  const visible = showMore ? questions : questions.slice(0, SHOW_FIRST);
  const extra = questions.length - SHOW_FIRST;

  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= questions.length) return;
    const next = [...questions];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div>
      <p className="mb-3 text-sm text-muted">
        Ranked by how much each one matters, most important first. Grey example answers help the client reply. They are only suggestions and never go into the brief.
        <br />
        <b className="text-ink-2">You can edit, reorder (↑ ↓) or remove any question, or add your own, before you copy them.</b>
      </p>
      <div className="no-print mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-teal/30 bg-[#eef6f4] p-3">
        <Button variant="primary" onClick={() => onCopy(visible)} disabled={!questions.length}>
          Copy {visible.length} questions as a message
        </Button>
        <Button onClick={() => setAdding(true)}>+ Add your own question</Button>
        {custom && <Button onClick={onReset}>Reset to suggested</Button>}
        <span className="text-xs text-muted">The message is ready to paste into WhatsApp or email.</span>
      </div>
      {adding && (
        <form
          className="no-print mb-3 flex flex-wrap gap-2 rounded-lg border border-dashed border-orange bg-white p-3"
          onSubmit={(e) => {
            e.preventDefault();
            const text = ownText.trim();
            if (!text) return;
            const own: Question = { id: `own-${Date.now()}`, decision: "goal", tier: 3, text, examples: [], own: true };
            onChange([own, ...questions]);
            setOwnText("");
            setAdding(false);
          }}
        >
          <label htmlFor="own-q" className="w-full text-sm font-semibold">
            Your question (it goes first; move it with ↑ ↓)
          </label>
          <input
            id="own-q"
            className="min-w-[220px] flex-1 rounded border border-line px-2 py-1 text-sm"
            placeholder="e.g. Which colours and fonts does your brand already use?"
            value={ownText}
            onChange={(e) => setOwnText(e.target.value)}
          />
          <Button type="submit" variant="primary">Add</Button>
          <Button onClick={() => setAdding(false)}>Cancel</Button>
        </form>
      )}
      {questions.length === 0 && <p className="rounded-lg bg-ok-bg p-3 text-sm text-ok">Nothing left to ask. Every checklist decision is settled.</p>}
      <ol className="space-y-2">
        {visible.map((q, i) => (
          <li key={q.id} className="rounded-lg border border-line bg-white p-3">
            <div className="flex items-start gap-2">
              <span className="font-serif text-lg font-bold leading-6 text-orange">{i + 1}</span>
              <div className="flex-1">
                {q.own ? (
                  <span className="inline-block rounded border border-orange/50 px-1.5 text-[11px] font-bold whitespace-nowrap text-orange">Added by you</span>
                ) : (
                  <TierBadge tier={q.tier} />
                )}
                {q.business && (
                  <span className="ml-1 inline-block rounded border border-teal/40 bg-ok-bg px-1.5 text-[11px] font-bold whitespace-nowrap text-teal">
                    {q.business}
                  </span>
                )}
                {editing === q.id ? (
                  <form
                    className="mt-1 flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      onChange(questions.map((x) => (x.id === q.id ? { ...x, text: draft.trim() || x.text } : x)));
                      setEditing(null);
                    }}
                  >
                    <textarea autoFocus aria-label="Question text" rows={2} className="flex-1 rounded border border-line px-2 py-1 text-sm" value={draft} onChange={(e) => setDraft(e.target.value)} />
                    <Button type="submit" variant="primary">Save</Button>
                  </form>
                ) : (
                  <p className="mt-1">{q.text}</p>
                )}
                {q.examples.length > 0 && <p className="mt-1 text-xs text-muted">e.g. {q.examples.join(" / ")}</p>}
              </div>
              <div className="no-print flex flex-col gap-0.5 text-xs">
                <button type="button" aria-label="Move up" className="rounded px-1 hover:bg-soft" onClick={() => move(i, -1)}>↑</button>
                <button type="button" aria-label="Move down" className="rounded px-1 hover:bg-soft" onClick={() => move(i, 1)}>↓</button>
              </div>
            </div>
            <div className="no-print mt-2 flex gap-2 pl-6">
              <Button variant="ghost" onClick={() => { setDraft(q.text); setEditing(q.id); }}>Edit</Button>
              <Button variant="ghost" onClick={() => onChange(questions.filter((x) => x.id !== q.id))}>Remove</Button>
            </div>
          </li>
        ))}
      </ol>
      {extra > 0 && (
        <button type="button" className="mt-2 w-full rounded-lg border border-dashed border-line py-1.5 text-sm font-semibold text-teal hover:bg-white" onClick={() => setShowMore(!showMore)}>
          {showMore ? "Show fewer" : `▾ Show ${extra} more (lower priority)`}
        </button>
      )}
    </div>
  );
}
