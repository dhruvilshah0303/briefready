"use client";

// Round Trip v2: shows two answers side by side and lets the user choose which one stands.
import type { Item } from "@/lib/types";
import type { Choice } from "@/lib/thread";
import { decisionDef } from "@/lib/checklist";
import { Button } from "./ui";

const said = (i: Item) => i.spans.map((s) => s.text).join(" … ") || i.quotes.join(" … ") || i.title;
const where = (i: Item) => (i.reply ? `Client reply ${i.reply}` : i.source === "user" ? "Your edit" : "The request");

export function ChoiceCard({ choice, onChoose }: { choice: Choice; onChoose: (key: string, itemId: string) => void }) {
  const title = choice.decision === "deliverable" ? "Deliverables" : decisionDef(choice.decision as never).title;
  const pending = choice.chosen === null;
  return (
    <div
      className={`rounded-lg border p-3 text-sm ${pending ? "border-orange bg-[#fff4ec]" : "border-line bg-white"}`}
      role="group"
      aria-label={`${title}: ${pending ? "conflict" : choice.kind === "removed" ? "removed" : "changed"}`}
    >
      <p className="mb-2 font-semibold">
        {pending ? (
          <>
            <span className="mr-1 rounded bg-orange px-1.5 text-[11px] font-bold text-white">Conflict</span>
            {title}: two answers disagree. Which one stands?
          </>
        ) : choice.kind === "removed" ? (
          <>
            <span className="mr-1 rounded bg-teal px-1.5 text-[11px] font-bold text-white">Removed</span>
            {title}: the client no longer needs this.
          </>
        ) : choice.kind === "changed" ? (
          <>
            <span className="mr-1 rounded bg-teal px-1.5 text-[11px] font-bold text-white">Changed</span>
            {title} was changed by the client.
          </>
        ) : (
          <>
            <span className="mr-1 rounded bg-teal px-1.5 text-[11px] font-bold text-white">Decided</span>
            {title}: you chose which answer stands.
          </>
        )}
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {choice.sides.map((i) => {
          const stands = choice.chosen === i.id;
          return (
            <div key={i.id} className={`rounded border p-2 ${stands ? "border-ok bg-ok-bg/50" : pending ? "border-line bg-white" : "border-line bg-soft opacity-80"}`}>
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted">{where(i)}</p>
              <p className="font-serif italic">“{said(i)}”</p>
              <div className="mt-1 flex items-center gap-2">
                {stands ? (
                  <span className="text-xs font-bold text-ok">✓ In the brief</span>
                ) : (
                  <Button variant={pending ? "primary" : "plain"} onClick={() => onChoose(choice.key, i.id)}>
                    {pending ? "Use this" : "Use this instead"}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
