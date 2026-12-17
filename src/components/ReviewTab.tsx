"use client";

import { useState } from "react";
import type { DecisionState, Item, Label, ProjectType } from "@/lib/types";
import { checklistFor } from "@/lib/checklist";
import type { Choice } from "@/lib/thread";
import { Button, LabelBadge, SourceTag } from "./ui";
import { ChoiceCard } from "./ChoiceCard";

type Filter = "all" | Label;

function ItemCard({
  item,
  selected,
  onSelect,
  onChange,
  onDelete,
}: {
  item: Item;
  selected: boolean;
  onSelect: () => void;
  onChange: (patch: Partial<Item>) => void;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.title);
  const border =
    item.label === "confirmed" ? "border-l-ok" : item.label === "unclear" ? "border-l-warn" : "border-l-bad";

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: a mouse shortcut; keyboard users use the “Show in message” button below
    <li
      id={`item-${item.id}`}
      className={`cursor-pointer rounded-lg border border-line border-l-4 bg-white px-3 py-2 ${border} ${selected ? "ring-2 ring-orange" : ""}`}
      onClick={onSelect}
    >
      <div className="flex flex-wrap items-center gap-2">
        <LabelBadge label={item.label} />
        {editing ? (
          <form
            className="flex flex-1 gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              onChange({ title: draft.trim() || item.title, edited: true, source: "user" });
              setEditing(false);
            }}
          >
            <input
              autoFocus
              aria-label="Item text"
              className="flex-1 rounded border border-line px-2 py-1 text-sm"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <Button type="submit" variant="primary">Save</Button>
          </form>
        ) : (
          <span className="font-semibold">{item.title}</span>
        )}
        {item.tension && <span className="rounded bg-orange px-1.5 text-[11px] font-bold text-white">Clash</span>}
        {item.conflict && !item.resolved && <span className="rounded bg-orange px-1.5 text-[11px] font-bold text-white">Conflict</span>}
        {item.change === "changed" && !item.superseded && <span className="rounded bg-teal px-1.5 text-[11px] font-bold text-white">Changed</span>}
        {item.superseded && <span className="rounded bg-muted px-1.5 text-[11px] font-bold text-white">{item.change === "same" ? "Repeat" : "Replaced"}</span>}
      </div>

      {item.quotes.length > 0 && (
        <p className="mt-0.5 text-sm italic text-ink-2">
          {item.quotes.map((q) => `“${q}”`).join(" + ")}
          {item.verified && !item.edited && (
            <span className="ml-2 not-italic text-xs font-bold text-ok" title={item.reply ? "These exact words were found in the client’s reply" : "These exact words were found in the request"}>
              quote found ✓
            </span>
          )}
        </p>
      )}
      <p className="text-[13px] text-muted">{item.reason}</p>

      {/* biome-ignore lint/a11y/useKeyWithClickEvents: only stops clicks on the controls from also selecting the item */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: same reason */}
      <div className="mt-1 flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
        <SourceTag source={item.edited ? "user" : item.source} reply={item.reply} />
        {item.spans.length > 0 && (
          <button type="button" className="text-xs font-semibold text-muted hover:text-ink hover:underline" onClick={onSelect} aria-pressed={selected}>
            Show in message
          </button>
        )}
        <span className="flex-1" />
        <label className="sr-only" htmlFor={`lbl-${item.id}`}>Change label</label>
        <select
          id={`lbl-${item.id}`}
          className="rounded border border-line bg-white px-1 py-0.5 text-xs"
          value={item.label}
          onChange={(e) => onChange({ label: e.target.value as Label, edited: true, source: "user" })}
        >
          <option value="confirmed">✓ Confirmed</option>
          <option value="unclear">? Unclear</option>
          <option value="missing">○ Missing</option>
        </select>
        {!editing && (
          <button type="button" className="text-xs font-semibold text-teal hover:underline" onClick={() => { setDraft(item.title); setEditing(true); }}>
            Edit
          </button>
        )}
        <button type="button" className="text-xs font-semibold text-muted hover:text-bad hover:underline" onClick={onDelete} title="Remove this item">
          Delete
        </button>
      </div>
    </li>
  );
}

function AddNote({ onAdd, type }: { onAdd: (item: Omit<Item, "id">) => void; type: ProjectType }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [decision, setDecision] = useState<Item["decision"]>("features");
  const [label, setLabel] = useState<Label>("confirmed");
  if (!open)
    return (
      <Button variant="ghost" onClick={() => setOpen(true)}>
        + Add your own item
      </Button>
    );
  return (
    <form
      className="rounded-lg border border-dashed border-orange bg-white p-3 text-sm"
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        onAdd({
          decision,
          title: title.trim(),
          label,
          reason: "Added by you (for example after a call with the client).",
          quotes: [],
          spans: [],
          verified: false,
          source: "user",
          edited: true,
        });
        setTitle("");
        setOpen(false);
      }}
    >
      <p className="mb-2 font-semibold">Add your own item</p>
      <p className="mb-2 text-xs text-muted">It will be tagged “added by you” so nobody mistakes it for the client’s words.</p>
      <div className="flex flex-wrap gap-2">
        <input
          aria-label="What was agreed"
          placeholder="e.g. Home, Menu and Contact pages"
          className="min-w-[200px] flex-1 rounded border border-line px-2 py-1"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <select aria-label="Topic" className="rounded border border-line px-1" value={decision} onChange={(e) => setDecision(e.target.value as Item["decision"])}>
          <option value="deliverable">Deliverable</option>
          {checklistFor(type).map((d) => (
            <option key={d.id} value={d.id}>{d.title}</option>
          ))}
        </select>
        <select aria-label="Label" className="rounded border border-line px-1" value={label} onChange={(e) => setLabel(e.target.value as Label)}>
          <option value="confirmed">✓ Confirmed</option>
          <option value="unclear">? Unclear</option>
        </select>
        <Button type="submit" variant="primary">Add</Button>
        <Button onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}

export function ReviewTab({
  items: allItems,
  decisions,
  type,
  choices,
  onChoose,
  selected,
  onSelect,
  onChange,
  onDelete,
  onAdd,
}: {
  items: Item[];
  decisions: DecisionState[];
  type: ProjectType;
  choices: Choice[];
  onChoose: (key: string, itemId: string) => void;
  selected: string | null;
  onSelect: (id: string) => void;
  onChange: (id: string, patch: Partial<Item>) => void;
  onDelete: (id: string) => void;
  onAdd: (item: Omit<Item, "id">) => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [showMissing, setShowMissing] = useState(false);
  const [showOld, setShowOld] = useState(false);
  // Answers replaced by a later reply stay in the history, but not in the main list.
  const items = allItems.filter((i) => !i.superseded);
  const old = allItems.filter((i) => i.superseded);
  const pending = choices.filter((c) => c.chosen === null);
  const count = (l: Label) => items.filter((i) => i.label === l).length;
  const groups: Array<{ label: Label; title: string }> = [
    { label: "confirmed", title: "✓ Confirmed: the client said this" },
    { label: "unclear", title: "? Unclear: mentioned, but vague" },
    { label: "missing", title: "○ Missing: nobody has decided yet" },
  ];
  const card = (i: Item) => (
    <ItemCard
      key={i.id}
      item={i}
      selected={selected === i.id}
      onSelect={() => onSelect(i.id)}
      onChange={(p) => onChange(i.id, p)}
      onDelete={() => onDelete(i.id)}
    />
  );

  return (
    <div>
      {pending.length > 0 && (
        <section className="mb-4 space-y-2" aria-label="Conflicts to decide">
          <h3 className="text-xs font-bold uppercase tracking-wider text-orange">
            ⚠ {pending.length === 1 ? "1 conflict needs" : `${pending.length} conflicts need`} your choice
          </h3>
          {pending.map((c) => (
            <ChoiceCard key={c.key} choice={c} onChoose={onChoose} />
          ))}
        </section>
      )}
      <CoverageMap decisions={decisions} onPick={(d) => {
        const first = d.itemIds[0] ?? `m-${d.id}`;
        if (d.status === "missing") setShowMissing(true);
        setFilter("all");
        onSelect(first);
        requestAnimationFrame(() => document.getElementById(`item-${first}`)?.scrollIntoView({ block: "center", behavior: "smooth" }));
      }} />
      {/* Tester feedback (session 1): “unsure which features were finalized and which were just suggestions”. */}
      <p className="mb-3 rounded-lg bg-white px-3 py-2 text-xs text-ink-2 ring-1 ring-line">
        <b className="text-ok">✓ Confirmed</b> = the client wrote it (their exact words are shown).{" "}
        <b className="text-warn">? Unclear</b> and <b className="text-bad">○ Missing</b> still need an answer from the client. Nothing
        else is final yet.
      </p>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Filter items">
        {(["all", "confirmed", "unclear", "missing"] as Filter[]).map((f) => (
          <button type="button"
            key={f}
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`rounded-full border px-3 py-1 text-xs font-bold ${filter === f ? "border-teal bg-teal text-white" : "border-line bg-white text-ink-2"}`}
          >
            {f === "all" ? `All (${items.length})` : f === "confirmed" ? `✓ Confirmed (${count(f)})` : f === "unclear" ? `? Unclear (${count(f)})` : `○ Missing (${count(f)})`}
          </button>
        ))}
      </div>
      {items.length === 0 && <p className="rounded-lg border border-dashed border-line bg-white p-4 text-sm text-muted">No items yet.</p>}
      {filter !== "all" && items.filter((i) => i.label === filter).length === 0 && (
        <p className="rounded-lg border border-dashed border-line bg-white p-4 text-sm text-muted">
          {filter === "confirmed" ? "Nothing is confirmed yet: the request doesn’t state anything clearly enough." : filter === "unclear" ? "Nothing vague: every point is either confirmed or missing." : "Nothing is missing: every decision on the checklist is covered."}
        </p>
      )}
      {filter === "all" ? (
        groups.map((g) => {
          const list = items.filter((i) => i.label === g.label);
          if (!list.length) return null;
          const collapsed = g.label === "missing" && !showMissing && !list.some((i) => i.id === selected);
          return (
            <section key={g.label} className="mb-4" aria-label={g.title}>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">
                {g.title} ({list.length})
              </h3>
              {collapsed ? (
                <button type="button"
                  className="w-full rounded-lg border border-dashed border-bad/40 bg-white py-2 text-sm font-semibold text-bad hover:bg-bad-bg"
                  onClick={() => setShowMissing(true)}
                >
                  Show {list.length} missing decisions: {list.map((i) => i.title.replace(" (who provides it)", "")).join(", ")}
                </button>
              ) : (
                <ul className="space-y-2">{list.map(card)}</ul>
              )}
            </section>
          );
        })
      ) : (
        <ul className="space-y-2">{items.filter((i) => i.label === filter).map(card)}</ul>
      )}
      {old.length > 0 && (
        <section className="mb-4" aria-label="Earlier answers">
          <button type="button" className="text-xs font-bold uppercase tracking-wider text-muted hover:text-ink" onClick={() => setShowOld(!showOld)} aria-expanded={showOld}>
            {showOld ? "▾" : "▸"} Earlier answers, replaced or repeated later ({old.length})
          </button>
          {showOld && <ul className="mt-2 space-y-2 opacity-75">{old.map(card)}</ul>}
        </section>
      )}
      <div className="mt-3">
        <AddNote onAdd={onAdd} type={type} />
      </div>
    </div>
  );
}

/** The checklist decisions for this project type at a glance. Click one to jump to its item. */
export function CoverageMap({ decisions, onPick }: { decisions: DecisionState[]; onPick?: (d: DecisionState) => void }) {
  const settled = decisions.filter((d) => d.status === "settled").length;
  const cls = { settled: "bg-ok-bg text-ok", unclear: "bg-warn-bg text-warn", missing: "bg-bad-bg text-bad", conflict: "bg-orange text-white" };
  const icon = { settled: "✓", unclear: "?", missing: "○", conflict: "⚠" };
  const word = { settled: "settled", unclear: "unclear", missing: "missing", conflict: "conflict: two answers disagree" };
  return (
    <section className="mb-4 rounded-lg border border-line bg-white p-3" aria-label="Decision checklist">
      <div className="mb-2 flex items-baseline justify-between">
        <h3 className="font-serif text-base font-semibold text-teal">Decision checklist</h3>
        <span className="text-sm font-bold">
          {settled} of {decisions.length} settled
        </span>
      </div>
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
        {decisions.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => onPick?.(d)}
            className={`rounded px-2 py-1 text-left text-xs font-bold hover:ring-2 hover:ring-teal/40 ${cls[d.status]}`}
            title={`${d.title}: ${word[d.status]}. Click to see it.`}
            aria-label={`${d.title.replace(" (who provides it)", "")}: ${word[d.status]}`}
          >
            <span aria-hidden>{icon[d.status]}</span> {d.title.replace(" (who provides it)", "")}
          </button>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-muted">
        ✓ settled: the client answered clearly · ? unclear: mentioned, but vague · ○ missing: nobody has said anything yet · ⚠ conflict: two answers disagree. Click a decision to see it.
      </p>
    </section>
  );
}
