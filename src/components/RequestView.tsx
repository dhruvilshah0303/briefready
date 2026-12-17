"use client";

import { useEffect, useRef } from "react";
import type { Item } from "@/lib/types";

interface Mark {
  start: number;
  end: number;
  label: "confirmed" | "unclear";
  itemIds: string[];
}

/** Splits the request into plain and highlighted pieces. Overlaps go to the "most uncertain" label. */
function buildMarks(items: Item[]): Mark[] {
  const spans = items
    .filter((i) => i.label !== "missing")
    .flatMap((i) => i.spans.map((s) => ({ ...s, label: i.label as "confirmed" | "unclear", id: i.id })));
  const cuts = new Set<number>();
  spans.forEach((s) => {
    cuts.add(s.start);
    cuts.add(s.end);
  });
  const points = [...cuts].sort((a, b) => a - b);
  const marks: Mark[] = [];
  for (let k = 0; k < points.length - 1; k++) {
    const a = points[k];
    const b = points[k + 1];
    const covering = spans.filter((s) => s.start <= a && s.end >= b);
    if (!covering.length) continue;
    const label = covering.some((s) => s.label === "unclear") ? "unclear" : "confirmed";
    marks.push({ start: a, end: b, label, itemIds: [...new Set(covering.map((s) => s.id))] });
  }
  return marks;
}

export interface PiiMark {
  start: number;
  end: number;
  placeholder: string;
}

export function RequestView({
  text,
  items,
  selected,
  onSelect,
  pii = [],
  label = "request",
}: {
  text: string;
  items: Item[];
  selected: string | null;
  onSelect: (id: string) => void;
  pii?: PiiMark[]; // Privacy Shield: details that were hidden from the AI
  label?: string;
}) {
  const marks = buildMarks(items);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selected || !ref.current) return;
    const el = ref.current.querySelector(`[data-items~="${selected}"]`);
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selected]);

  // Text between `a` and `b`, with hidden personal details shown with a lock.
  const piece = (a: number, b: number, key: string): React.ReactNode[] => {
    const out: React.ReactNode[] = [];
    let p = a;
    for (const h of pii) {
      if (h.end <= a || h.start >= b) continue;
      const s = Math.max(h.start, a);
      const e = Math.min(h.end, b);
      if (s > p) out.push(text.slice(p, s));
      out.push(
        <span key={`${key}-${s}`} className="pii" title={`Hidden from the AI as ${h.placeholder}`}>
          {text.slice(s, e)}
        </span>,
      );
      p = e;
    }
    if (p < b) out.push(text.slice(p, b));
    return out;
  };

  const parts: React.ReactNode[] = [];
  let pos = 0;
  marks.forEach((m, n) => {
    if (m.start > pos) parts.push(...piece(pos, m.start, `t${n}`));
    const isSel = selected ? m.itemIds.includes(selected) : false;
    parts.push(
      <mark
        key={`m-${m.start}`}
        data-items={m.itemIds.join(" ")}
        className={`hl-${m.label} ${isSel ? "hl-selected" : ""}`}
        onClick={() => onSelect(m.itemIds[0])}
        title={m.label === "confirmed" ? "Confirmed. Click to see the item" : "Unclear. Click to see why"}
        // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: an inline highlight inside running text stays a <mark>; it gets button keyboard support
        role="button"
        tabIndex={0}
        aria-label={`${m.label === "confirmed" ? "Confirmed" : "Unclear"}: ${text.slice(m.start, m.end)}`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect(m.itemIds[0]);
          }
        }}
      >
        {piece(m.start, m.end, `m${n}`)}
      </mark>,
    );
    pos = m.end;
  });
  if (pos < text.length) parts.push(...piece(pos, text.length, "end"));

  return (
    <div ref={ref} role="region" aria-label={label} className="whitespace-pre-wrap break-words font-serif text-[15px] leading-8 text-ink-2">
      {parts}
    </div>
  );
}
