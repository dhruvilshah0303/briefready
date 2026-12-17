// Small pieces of the main screen: header, footer note, project-type picker and the “next step” hint.
import type { ProjectType } from "@/lib/types";
import { PROJECT_TYPES } from "@/lib/types";
import { PROJECT_TYPE_DEFS } from "@/lib/checklist";
import { Button } from "./ui";

export type Tab = "review" | "brief" | "questions" | "reply";

/** Improvement 2: the project type, why it was chosen, and a way to change it. */
export function ProjectTypePicker({
  type,
  quote,
  byUser,
  onChange,
}: {
  type: ProjectType;
  quote: string | null;
  byUser: boolean;
  onChange: (t: ProjectType) => void;
}) {
  return (
    <div className="no-print mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm">
      <label htmlFor="ptype" className="font-semibold">
        Project type:
      </label>
      <select
        id="ptype"
        value={type}
        onChange={(e) => onChange(e.target.value as ProjectType)}
        className="rounded border border-line bg-cream px-2 py-1 font-semibold"
      >
        {PROJECT_TYPES.map((t) => (
          <option key={t} value={t}>
            {PROJECT_TYPE_DEFS[t].label}
          </option>
        ))}
      </select>
      <span className="text-xs text-muted">
        {byUser
          ? "Changed by you. The checklist, questions and brief now follow this type."
          : quote
            ? `Chosen from the client’s words “${quote}”. Change it if that’s wrong: the checklist and questions update instantly.`
            : "No project type words found, so we used the website checklist. Change it if this is an app, an online store or a booking system."}
      </span>
    </div>
  );
}

/** A short “what next” line under each step, so nobody needs a walkthrough. */
export function NextStep({ tab, onGo, conflicts }: { tab: Tab; onGo: (t: Tab) => void; conflicts: number }) {
  const next: Record<Tab, { text: string; go?: Tab; label?: string }> = {
    review: conflicts
      ? { text: "First choose which answer stands for each conflict above." }
      : { text: "Checked the labels? The brief is built from the Confirmed items.", go: "brief", label: "Next: see the brief →" },
    brief: { text: "Everything “To be confirmed” becomes a question for the client.", go: "questions", label: "Next: questions to send →" },
    questions: { text: "Copy the questions and send them on WhatsApp or email. When the client answers…", go: "reply", label: "Next: paste the reply →" },
    reply: { text: "After each reply, check Review for any conflict, then send the remaining questions.", go: "questions", label: "Back to questions" },
  };
  const n = next[tab];
  return (
    <div className="no-print mt-6 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-line bg-white/60 px-3 py-2 text-sm text-muted">
      <span>{n.text}</span>
      {n.go && (
        <Button variant="ghost" onClick={() => { onGo(n.go!); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
          {n.label}
        </Button>
      )}
    </div>
  );
}

export function Header({ compact = false }: { compact?: boolean }) {
  return (
    <header>
      <h1 className={`font-serif font-bold text-teal ${compact ? "text-2xl" : "text-5xl"}`}>BriefReady</h1>
      {!compact && (
        <p className="mt-2 font-serif text-xl text-ink-2">
          Paste a client’s message. See what they actually asked for, what’s still vague, and what{" "}
          <em className="text-orange">nobody has decided yet</em>.
        </p>
      )}
      {!compact && (
        <p className="mt-3 inline-block rounded-lg bg-teal px-3 py-1.5 text-sm text-white">
          <b>Quote it or ask it:</b> if a detail can’t be quoted from the client’s words, it becomes a question.
        </p>
      )}
    </header>
  );
}

export function PrivacyNote() {
  return (
    <footer className="no-print mx-auto mt-8 max-w-3xl text-center text-xs leading-5 text-muted">
      Personal details (phone numbers, emails, UPI IDs, names, addresses) are replaced with placeholders in your browser before anything is
      sent. The rest of the text goes to Google’s Gemini API for analysis and is not stored by BriefReady. On Gemini’s free tier, Google may
      use submitted text to improve its products. Drafts are saved only in this browser.{" "}
      <a href="/privacy" className="font-semibold underline">
        How we handle your data
      </a>
      <br />
      BriefReady · Team Duo Dynamic · CodeEncoders India 2026
    </footer>
  );
}
