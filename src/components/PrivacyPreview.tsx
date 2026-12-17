"use client";

// Improvement 3: before anything is sent, show which personal details will be hidden,
// let the user show any that aren't personal, and show exactly what will be sent.
import { useMemo, useState } from "react";
import { collectEntities, maskText, PII_LABEL } from "@/lib/privacy";
import { cleanRequest, MAX_CHARS } from "@/lib/text";

export function PrivacyPreview({ text, shown, onToggle }: { text: string; shown: string[]; onToggle: (original: string) => void }) {
  const [open, setOpen] = useState(false);
  const { hits, masked, allFound } = useMemo(() => {
    const clean = cleanRequest(text).slice(0, MAX_CHARS);
    const all = maskText(clean, collectEntities(clean)).hits;
    const m = maskText(clean, collectEntities(clean, [], shown));
    return { hits: m.hits, masked: m.masked, allFound: all };
  }, [text, shown]);
  if (!text.trim()) return null;

  return (
    <section className="mt-3 rounded-lg border border-teal/30 bg-teal-2/50 p-3 text-sm" aria-label="Privacy Shield">
      {allFound.length === 0 ? (
        <p className="text-ink-2">
          🛡 <b>Privacy Shield:</b> no personal details found. Phone numbers, emails, UPI IDs, names and addresses are hidden automatically
          before anything is sent.
        </p>
      ) : (
        <>
          <p className="text-ink-2">
            🛡 <b>Privacy Shield</b> will hide {hits.length} of {allFound.length} personal detail{allFound.length > 1 ? "s" : ""} before
            sending. The AI only sees placeholders like <code className="rounded bg-white px-1">[PHONE 1]</code>. Untick anything that
            isn’t personal.
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {allFound.map((h) => {
              const hidden = !shown.includes(h.text);
              return (
                <li key={`${h.kind}-${h.start}`}>
                  <label className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs ${hidden ? "border-teal bg-white" : "border-line bg-soft text-muted line-through"}`}>
                    <input type="checkbox" checked={hidden} onChange={() => onToggle(h.text)} className="accent-[var(--color-teal)]" />
                    <span className="font-semibold">{PII_LABEL[h.kind]}:</span> {h.text}
                  </label>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <button type="button" className="mt-2 text-xs font-semibold text-teal hover:underline" onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? "▾ Hide the preview of what will be sent" : "▸ See exactly what will be sent"}
      </button>
      {open && <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded bg-white p-2 font-serif text-[13px] leading-6 text-ink-2">{masked}</pre>}
    </section>
  );
}
