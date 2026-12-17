"use client";

import { useEffect, useState } from "react";
import type { Analysis, Item } from "@/lib/types";
import { verifyItem } from "@/lib/verify";
import { findVague } from "@/lib/rules";
import { LabelBadge } from "./ui";

/** Improvement ①, made visible: what the AI suggested and what our checks did with it. */
export function ChecksPanel({ analysis, items }: { analysis: Analysis; items: Item[] }) {
  const s = analysis.stats;
  const downgraded = items.filter((i) => i.downgraded && !i.edited);
  const fromRules = items.filter((i) => i.source === "rules").length;
  const fromChecklist = items.filter((i) => i.source === "checklist").length;
  // Tester feedback (session 2): the screen “could be a little more straightforward”.
  // On phones this panel starts folded so the results come first; on wider screens it starts open.
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (window.matchMedia("(max-width: 767px)").matches) setOpen(false);
  }, []);

  return (
    <details
      className="mt-4 border-t border-line pt-3"
      open={open}
      onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}
    >
      <summary className="mb-2 cursor-pointer font-serif text-base font-semibold text-teal">How we checked this</summary>
      <ul className="space-y-1 text-sm">
        {analysis.mode === "ai" ? (
          <>
            <li>
              🤖 The AI ({analysis.model}) suggested <b>{s.aiSuggested}</b> items.
            </li>
            <li>
              <span className="text-ok">✓</span> <b>{s.verifiedQuotes}</b> of their quotes were found word for word in the request.
            </li>
            <li>
              <span className="text-warn">↓</span> <b>{s.downgraded}</b> AI “Confirmed” {s.downgraded === 1 ? "item was" : "items were"} moved to Unclear by our checks.
            </li>
          </>
        ) : (
          <li>⚙️ Rule-only mode: no AI suggestions this time.</li>
        )}
        <li>
          📏 <b>{fromRules}</b> items came from our own rule checks (vague words, dates, amounts, clashes).
        </li>
        <li>
          ○ <b>{fromChecklist}</b> missing decisions came from our checklist for this project type, not the AI.
        </li>
      </ul>
      {downgraded.length > 0 && (
        <ul className="mt-2 space-y-1 rounded-lg bg-warn-bg p-2 text-xs">
          {downgraded.map((i) => (
            <li key={i.id}>
              <b>{i.title}</b>: {i.reason}
            </li>
          ))}
        </ul>
      )}
      <FoolTheCheck request={analysis.request} items={items} />
    </details>
  );
}

/** Lets anyone test the quote check live against this request. */
function FoolTheCheck({ request, items }: { request: string; items: Item[] }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [quote, setQuote] = useState("");
  const [result, setResult] = useState<Item | null>(null);

  const real = items.find((i) => i.label === "confirmed" && i.verified && i.quotes[0] && i.source !== "reply");
  const presets: Array<{ name: string; title: string; quote: string }> = [
    ...(real ? [{ name: "A real quote", title: real.title, quote: real.quotes[0] }] : []),
    { name: "Made-up words", title: "Free home delivery", quote: "with free home delivery" },
    ...(real ? [{ name: "Adds a number", title: `5 pages: ${real.title}`, quote: real.quotes[0] }] : []),
    { name: "Adds a service", title: "Pay with Razorpay", quote: real?.quotes[0] ?? "website" },
  ];

  function check(t: string, q: string) {
    const suggestion: Item = {
      id: "test",
      decision: "features",
      title: t,
      label: "confirmed",
      reason: "",
      quotes: [q],
      spans: [],
      verified: false,
      source: "request",
    };
    setResult(verifyItem(suggestion, request, findVague(request)).item);
  }

  if (!open)
    return (
      <button type="button" className="mt-3 text-sm font-semibold text-teal hover:underline" onClick={() => setOpen(true)}>
        🧪 Try to fool the quote check →
      </button>
    );

  return (
    <div className="mt-3 rounded-lg border border-dashed border-teal p-3 text-sm">
      <p className="mb-2 font-semibold">Pretend you’re the AI. Claim something is Confirmed and give the client’s “quote”.</p>
      <div className="mb-2 flex flex-wrap gap-1">
        {presets.map((p) => (
          <button type="button"
            key={p.name}
            className="rounded-full border border-line bg-soft px-2 py-0.5 text-xs font-semibold hover:border-teal"
            onClick={() => {
              setTitle(p.title);
              setQuote(p.quote);
              check(p.title, p.quote);
            }}
          >
            {p.name}
          </button>
        ))}
      </div>
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim() && quote.trim()) check(title.trim(), quote.trim());
        }}
      >
        <input aria-label="Claim" placeholder="Claim, e.g. 5 page website" className="w-full rounded border border-line px-2 py-1" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input aria-label="Client’s words" placeholder="Client’s words, e.g. a few pages" className="w-full rounded border border-line px-2 py-1" value={quote} onChange={(e) => setQuote(e.target.value)} />
        <button type="submit" className="rounded-lg bg-teal px-3 py-1 text-sm font-semibold text-white">
          Check it
        </button>
      </form>
      {result && (
        <div className="mt-2 rounded bg-soft p-2" role="status">
          AI said <LabelBadge label="confirmed" /> → our check says <LabelBadge label={result.label} />
          <p className="mt-1 text-xs text-ink-2">
            {result.label === "confirmed" ? "The words were found in the request and the claim adds nothing new." : result.reason}
          </p>
        </div>
      )}
    </div>
  );
}
