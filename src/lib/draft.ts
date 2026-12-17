// The draft kept in this browser's localStorage, so a refresh never loses work.
import type { Analysis, Item, ProjectType, Question } from "./types";
import type { PiiEntity } from "./privacy";
import type { Choices, ReplyRecord } from "./thread";
import type { CheckItem } from "@/components/BriefTab";

// v2: Round 3 drafts (replies as a thread, privacy table, project type). Older drafts are ignored.
export const STORAGE_KEY = "briefready:draft:v2";

export interface Draft {
  version: 2;
  text: string;
  shown: string[]; // Privacy Shield: details the user chose NOT to hide
  entities: PiiEntity[]; // Privacy Shield: what was hidden (request + replies)
  analysis: Analysis | null; // already mapped back to the real text
  projectType: ProjectType | null; // set when the user changes the type
  items: Item[]; // request items + the user's own edits and additions
  replies: ReplyRecord[];
  choices: Choices; // Round Trip v2: which answer stands, per change/conflict
  customQuestions: Question[] | null;
  overrides: Record<string, string>;
  checked: Record<string, boolean>;
  userChecks: CheckItem[];
}

export const EMPTY: Draft = {
  version: 2,
  text: "",
  shown: [],
  entities: [],
  analysis: null,
  projectType: null,
  items: [],
  replies: [],
  choices: {},
  customQuestions: null,
  overrides: {},
  checked: {},
  userChecks: [],
};

/** A saved draft we can trust, or null (old version, broken JSON, edited by hand…). */
export function readDraft(raw: string | null): Draft | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Partial<Draft>;
    if (d.version !== 2 || typeof d.text !== "string") return null;
    if (d.analysis && (!Array.isArray(d.analysis.items) || typeof d.analysis.request !== "string")) return null;
    if (!Array.isArray(d.items) || !Array.isArray(d.replies)) return null;
    return { ...EMPTY, ...d } as Draft;
  } catch {
    return null;
  }
}
