"use client";

import { useEffect, useState } from "react";
import type { Question } from "@/lib/types";
import { Button } from "./ui";

export interface Change {
  title: string;
  from: string;
  to: string;
  quote?: string;
}

const STATUS_TEXT: Record<string, string> = { settled: "✓ settled", unclear: "? unclear", missing: "○ missing" };

/** Improvement ③: paste the client's answer; answered items become Confirmed with source "client reply". */
export function ReplyTab({
  questions,
  replies,
  changes,
  loading,
  error,
  onSubmit,
}: {
  questions: Question[];
  replies: string[];
  changes: Change[] | null;
  loading: boolean;
  error: string | null;
  onSubmit: (reply: string) => void;
}) {
  const [text, setText] = useState("");
  // Clear the box once a reply has been added successfully.
  useEffect(() => setText(""), [replies.length]);
  return (
    <div>
      <p className="mb-3 text-sm text-muted">
        Sent the questions and got an answer? Paste the client’s reply here. Answers go through the same quote check: only words
        really in the reply can confirm anything. Answered items are tagged <b className="text-teal">from client reply</b>.
      </p>

      {changes && (
        <section className="mb-4 rounded-lg border border-ok bg-ok-bg/60 p-3" aria-label="What changed">
          <h3 className="font-serif text-base font-semibold text-ok">What changed after the last reply</h3>
          {changes.length === 0 ? (
            <p className="text-sm">No checklist decision changed. The reply may not have answered the questions clearly, so check the new items in Review.</p>
          ) : (
            <ul className="mt-1 space-y-1 text-sm">
              {changes.map((c) => (
                <li key={c.title}>
                  <b>{c.title}</b>: {STATUS_TEXT[c.from]} → <b>{STATUS_TEXT[c.to]}</b>
                  {c.quote && <span className="italic text-ink-2"> (“{c.quote}”)</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) onSubmit(text.trim());
        }}
      >
        <label htmlFor="reply" className="mb-1 block font-semibold">
          Client’s reply {replies.length > 0 && `#${replies.length + 1}`}
        </label>
        <textarea
          id="reply"
          rows={5}
          className="w-full rounded-lg border border-line bg-cream p-3 font-serif text-[15px] leading-7 focus:border-teal focus:outline-none"
          placeholder="e.g. We need it live by 28 December. Budget around ₹15,000. Pages: Home, Menu and Contact."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {error && <p className="mt-2 rounded bg-bad-bg p-2 text-sm text-bad" role="alert">{error}</p>}
        <div className="mt-2 flex items-center gap-2">
          <Button type="submit" variant="primary" disabled={loading || !text.trim()}>
            {loading ? "Checking the reply…" : "Update the brief"}
          </Button>
          <span className="text-xs text-muted">{questions.length} open question(s) will be used to understand the reply.</span>
        </div>
      </form>

      {replies.length > 0 && (
        <section className="mt-5">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Replies so far</h3>
          <ol className="space-y-2">
            {replies.map((r, n) => (
              <li key={n} className="whitespace-pre-wrap rounded-lg border border-line bg-white p-3 font-serif text-sm text-ink-2">
                <span className="mr-1 font-sans text-xs font-bold text-teal">Reply {n + 1}:</span>
                {r}
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
