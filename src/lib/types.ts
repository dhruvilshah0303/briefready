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
] as const;
export type DecisionId = (typeof DECISION_IDS)[number];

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
}

export type DecisionStatus = "settled" | "unclear" | "missing";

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
}

export interface BriefField {
  key: string;
  label: string;
  value: string | null; // null = "To be confirmed"
  sources: Source[];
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
