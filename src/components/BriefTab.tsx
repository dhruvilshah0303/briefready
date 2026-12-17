"use client";

import { useState } from "react";
import type { Brief } from "@/lib/types";
import { Button, SourceTag, TbcBadge } from "./ui";

export interface CheckItem {
  text: string;
  done: boolean;
  user?: boolean;
}

export function BriefTab({
  brief,
  overrides,
  onOverride,
  checks,
  onChecks,
  onCopy,
  onDownload,
  onShare,
  openQuestions = [],
}: {
  brief: Brief;
  overrides: Record<string, string>;
  onOverride: (key: string, value: string | null) => void;
  checks: CheckItem[];
  onChecks: (c: CheckItem[]) => void;
  onCopy: () => void;
  onDownload: () => void;
  onShare: () => void;
  openQuestions?: string[];
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [newCheck, setNewCheck] = useState("");

  return (
    <div>
      <p className="mb-3 text-sm text-muted">
        Filled in only from <b className="text-ok">Confirmed</b> items. Everything else stays “To be confirmed” until the client answers. You can edit any field.
      </p>
      <div className="no-print mb-3 rounded-lg border border-teal/30 bg-[#eef6f4] p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" onClick={onCopy}>Copy brief</Button>
          <Button onClick={onShare}>Copy a share link</Button>
          <Button onClick={onDownload}>Download .md</Button>
          <Button onClick={() => window.print()} title="Opens your browser’s print window. Choose “Save as PDF” as the printer.">Save as PDF</Button>
        </div>
        <p className="mt-2 text-xs text-muted">
          Send it to your designer or team: <b>Copy brief</b> pastes as text anywhere; a <b>share link</b> opens a read-only copy with the open
          questions (the brief travels inside the link; nothing is stored on a server). <b>Save as PDF</b> opens the print window: choose “Save as
          PDF” to get a clean one-page brief.
        </p>
      </div>
      <div className="print-only mb-3">
        <p className="text-xs font-bold uppercase tracking-widest text-teal">Project brief · draft</p>
        <p className="text-xs text-muted">
          Made with BriefReady on {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}. Filled lines quote the
          client or say who added them; “To be confirmed” means nobody has decided yet.
        </p>
      </div>
      <div className="overflow-hidden rounded-lg border border-line bg-white">
        <table className="w-full text-sm">
          <tbody>
            {brief.fields.map((f) => {
              const value = overrides[f.key] ?? f.value;
              const isUser = f.key in overrides;
              return (
                <tr key={f.key} className="border-b border-line last:border-0">
                  <th scope="row" className="w-36 bg-soft px-3 py-2 text-left align-top font-semibold">
                    {f.label}
                  </th>
                  <td className="px-3 py-2">
                    {editing === f.key ? (
                      <form
                        className="flex gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          onOverride(f.key, draft.trim() ? draft.trim() : null);
                          setEditing(null);
                        }}
                      >
                        <input autoFocus aria-label={f.label} className="flex-1 rounded border border-line px-2 py-1" value={draft} onChange={(e) => setDraft(e.target.value)} />
                        <Button type="submit" variant="primary">Save</Button>
                      </form>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        {f.conflict?.length && !(f.key in overrides) ? (
                          <span className="rounded bg-[#fff4ec] px-2 py-0.5 text-sm text-orange">
                            ⚠ Conflict: {f.conflict.map((c) => `“${c}”`).join(" or ")}. Choose one in Review.
                          </span>
                        ) : value ? (
                          <span>{value}</span>
                        ) : (
                          <TbcBadge />
                        )}
                        {value && <SourceTag source={isUser ? "user" : f.reply ? "reply" : (f.sources[0] ?? "request")} reply={isUser ? undefined : f.reply} />}
                        <span className="flex-1" />
                        <button type="button"
                          className="no-print text-xs font-semibold text-teal hover:underline"
                          onClick={() => {
                            setDraft(value ?? "");
                            setEditing(f.key);
                          }}
                        >
                          Edit
                        </button>
                        {isUser && (
                          <button type="button" className="no-print text-xs text-muted hover:underline" onClick={() => onOverride(f.key, null)}>
                            Undo
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h3 className="mt-5 mb-2 font-serif text-base font-semibold text-teal">Deliverables checklist</h3>
      {checks.length === 0 && <p className="text-sm text-muted">Nothing confirmed yet.</p>}
      <ul className="space-y-1">
        {checks.map((c, n) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: two checklist lines can have the same text
          <li key={`${c.text}-${n}`} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              id={`chk-${n}`}
              checked={c.done}
              onChange={() => onChecks(checks.map((x, k) => (k === n ? { ...x, done: !x.done } : x)))}
            />
            <label htmlFor={`chk-${n}`} className={c.done ? "text-muted line-through" : ""}>
              {c.text}
            </label>
            {c.user && <SourceTag source="user" />}
            {c.user && (
              <button type="button" className="no-print text-xs text-muted hover:underline" onClick={() => onChecks(checks.filter((_, k) => k !== n))}>
                remove
              </button>
            )}
          </li>
        ))}
      </ul>
      <form
        className="no-print mt-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!newCheck.trim()) return;
          onChecks([...checks, { text: newCheck.trim(), done: false, user: true }]);
          setNewCheck("");
        }}
      >
        <input aria-label="New checklist item" placeholder="Add a checklist item" className="flex-1 rounded border border-line px-2 py-1 text-sm" value={newCheck} onChange={(e) => setNewCheck(e.target.value)} />
        <Button type="submit">Add</Button>
      </form>


      {openQuestions.length > 0 && (
        <section className="print-only mt-5">
          <h3 className="mb-2 font-serif text-base font-semibold text-teal">Questions still open with the client</h3>
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            {openQuestions.map((q, n) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a printed list in a fixed order
              <li key={n}>{q}</li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
