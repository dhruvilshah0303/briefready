// Shared data format for BriefReady.
// The server returns an `Analysis`; the UI only reads and edits this shape.

export type Label = "confirmed" | "unclear" | "missing";

/** Where an item came from. Shown to the user as a small source tag. */
export type Source =
  | "request" // found by the AI and verified against the request
  | "rules" // found by our own rule checks
  | "checklist" // a checklist decision nothing in the request covers
  | "reply" // found in the client's reply and verified against the reply (Improvement ③)
  | "user"; // added or changed by the user

export const DECISION_IDS = [
  "goal",
  "pages",
  "features",
  "content",
  "design",
  "deadline",
  "budget",
  "hosting",
  "services",
  "signoff",
  "done",
  "support",
  // Project-type decisions (Round 3, Improvement 2): used by the app, store and booking checklists.
  "platforms",
  "accounts",
  "admin",
  "notifications",
  "catalog",
  "payments",
  "shipping",
  "returns",
  "slots",
  "reminders",
  "cancellations",
] as const;
export type DecisionId = (typeof DECISION_IDS)[number];

/** The kinds of project BriefReady has a checklist for (Improvement 2). */
export const PROJECT_TYPES = ["website", "app", "store", "booking"] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];

/** How much an open decision matters. Lower number = ask first. */
export type Tier = 1 | 2 | 3 | 4 | 5;

export interface Span {
  start: number; // index in the original request text
  end: number; // exclusive
  text: string; // exact original text at [start, end)
}

export interface Item {
  id: string;
  decision: DecisionId | "deliverable";
  title: string; // short description, e.g. "Custom cake orders"
  label: Label;
  reason: string; // why it has this label
  quotes: string[]; // the client's words as suggested (may be 1–3 pieces)
  spans: Span[]; // where the quotes were found (empty if not verified)
  verified: boolean; // true only if every quote piece was found in the request
  source: Source;
  edited?: boolean; // the user changed this item
  tension?: boolean; // created by the clash check
  downgraded?: boolean; // the AI said Confirmed, our checks moved it to Unclear (Improvement ①)
  // ---- Round Trip v2 (Improvement 1, Round 3) ----
  reply?: number; // 1-based number of the client reply this item came from
  superseded?: boolean; // replaced by a later answer; kept for the history, not used in the brief
  supersededBy?: string; // id of the item that replaced it
  conflict?: string; // conflict group id: this item disagrees with another item on the same decision
  resolved?: boolean; // the user chose which side of the conflict stands
  change?: "changed" | "conflict" | "same"; // how this reply item relates to what was confirmed before
}

export type DecisionStatus = "settled" | "unclear" | "missing" | "conflict";

export interface DecisionState {
  id: DecisionId;
  title: string;
  status: DecisionStatus;
  itemIds: string[];
}

export interface Question {
  id: string;
  decision: DecisionId;
  tier: Tier;
  text: string;
  examples: string[]; // example answers, shown greyed out, never added to the brief
  business?: string; // set for business-type questions, e.g. "For clinics and hospitals"
  own?: boolean; // written by the user, not suggested by BriefReady
}

export interface BriefField {
  key: string;
  label: string;
  value: string | null; // null = "To be confirmed"
  sources: Source[];
  conflict?: string[]; // two answers disagree and nobody has chosen yet (Round Trip v2)
  reply?: number; // the latest client reply this value came from
}

export interface Brief {
  fields: BriefField[];
  checklist: string[];
}

export interface VagueHit {
  start: number;
  end: number;
  text: string;
  reason: string;
  decision: DecisionId;
}

export interface Analysis {
  version: 1;
  mode: "ai" | "rules";
  model: string | null;
  request: string;
  /** Chosen by our code from the client's words; the AI's guess is only a tie-breaker. */
  projectType: ProjectType;
  /** The client's words that decided the type (null = nothing matched, so “website” by default). */
  projectTypeQuote: string | null;
  items: Item[];
  decisions: DecisionState[];
  questions: Question[];
  brief: Brief;
  vague: VagueHit[];
  warnings: string[];
  stats: {
    confirmed: number;
    unclear: number;
    missing: number;
    settledDecisions: number;
    aiSuggested: number; // items the AI suggested (0 in rule-only mode)
    verifiedQuotes: number; // AI suggestions whose quote was found in the request
    downgraded: number; // AI items our checks moved from Confirmed to Unclear
    ms: number;
  };
}
