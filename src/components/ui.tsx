"use client";

import type { Label, Source, Tier } from "@/lib/types";
import { TIER_NAMES } from "@/lib/checklist";

const LABEL_STYLE: Record<Label, { cls: string; icon: string; text: string }> = {
  confirmed: { cls: "bg-ok-bg text-ok", icon: "✓", text: "Confirmed" },
  unclear: { cls: "bg-warn-bg text-warn", icon: "?", text: "Unclear" },
  missing: { cls: "bg-bad-bg text-bad", icon: "○", text: "Missing" },
};

export function LabelBadge({ label }: { label: Label }) {
  const s = LABEL_STYLE[label];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap ${s.cls}`}>
      <span aria-hidden>{s.icon}</span>
      {s.text}
    </span>
  );
}

export function TbcBadge() {
  return <span className="inline-block rounded-full bg-[#eceae5] px-2 py-0.5 text-xs font-bold text-[#4a5260]">To be confirmed</span>;
}

const TIER_CLS: Record<Tier, string> = {
  1: "text-bad border-bad",
  2: "text-warn border-warn",
  3: "text-teal border-teal",
  4: "text-teal border-teal",
  5: "text-muted border-muted",
};

export function TierBadge({ tier }: { tier: Tier }) {
  return (
    <span className={`inline-block rounded border px-1.5 text-[11px] font-bold whitespace-nowrap ${TIER_CLS[tier]}`}>
      {TIER_NAMES[tier]}
    </span>
  );
}

const SOURCE_TEXT: Record<Source, string> = {
  request: "from the request",
  rules: "from the request (rule check)",
  checklist: "checklist",
  reply: "from client reply",
  user: "added by you",
};

export function SourceTag({ source }: { source: Source }) {
  return (
    <span className={`text-[11px] ${source === "user" ? "font-bold text-orange" : source === "reply" ? "font-bold text-teal" : "text-muted"}`}>
      {SOURCE_TEXT[source]}
    </span>
  );
}

export function Button({
  children,
  onClick,
  variant = "plain",
  disabled,
  title,
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "plain" | "ghost";
  disabled?: boolean;
  title?: string;
  type?: "button" | "submit";
}) {
  const cls =
    variant === "primary"
      ? "bg-teal text-white hover:bg-[#0b3d3b] disabled:opacity-50"
      : variant === "ghost"
        ? "text-teal hover:bg-teal-2"
        : "border border-line bg-white text-ink hover:bg-soft";
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${cls}`}
    >
      {children}
    </button>
  );
}
