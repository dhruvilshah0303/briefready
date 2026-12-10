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

export function RequestView({
  text,
  items,
  selected,
  onSelect,
}: {
  text: string;
  items: Item[];
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const marks = buildMarks(items);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selected || !ref.current) return;
    const el = ref.current.querySelector(`[data-items~="${selected}"]`);
    el?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selected]);

  const parts: React.ReactNode[] = [];
  let pos = 0;
  marks.forEach((m, n) => {
    if (m.start > pos) parts.push(text.slice(pos, m.start));
    const isSel = selected ? m.itemIds.includes(selected) : false;
    parts.push(
      <mark
        key={n}
        data-items={m.itemIds.join(" ")}
        className={`hl-${m.label} ${isSel ? "hl-selected" : ""}`}
        onClick={() => onSelect(m.itemIds[0])}
        title={m.label === "confirmed" ? "Confirmed. Click to see the item" : "Unclear. Click to see why"}
      >
        {text.slice(m.start, m.end)}
      </mark>,
    );
    pos = m.end;
  });
  if (pos < text.length) parts.push(text.slice(pos));

  return (
    <div ref={ref} className="whitespace-pre-wrap font-serif text-[15px] leading-8 text-ink-2">
      {parts}
    </div>
  );
}
