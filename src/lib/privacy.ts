// Improvement 3 (Round 3): Privacy Shield.
// Runs in the browser. Personal details are found with plain rules and replaced with
// placeholders such as [PHONE 1] or [NAME 1] BEFORE the text leaves the browser, so the
// server and the AI only ever see the placeholders. When the answer comes back, the
// browser maps everything back to the real text: highlights, quotes and the brief read
// naturally, and the quote check still works (it ran on the masked text).

export type PiiKind = "PHONE" | "EMAIL" | "UPI" | "AADHAAR" | "PAN" | "GSTIN" | "PIN" | "ADDRESS" | "NAME";

export const PII_LABEL: Record<PiiKind, string> = {
  PHONE: "Phone number",
  EMAIL: "Email",
  UPI: "UPI ID",
  AADHAAR: "Aadhaar number",
  PAN: "PAN",
  GSTIN: "GST number",
  PIN: "PIN code",
  ADDRESS: "Address",
  NAME: "Name",
};

/** One personal detail found in the text. */
export interface PiiHit {
  kind: PiiKind;
  start: number;
  end: number;
  text: string;
}

/** A personal detail and the placeholder that stands for it. */
export interface PiiEntity {
  kind: PiiKind;
  original: string;
  placeholder: string; // e.g. "[PHONE 1]"
}

const NOT_A_NAME = new Set(
  (
    "A An The This That We I It My Our Your Looking Planning Running Trying Starting Working Interested Not Very So Also Just Here " +
    "From In On At For With About Hoping Sure Sorry Happy Glad Ready Available Building Opening Launching Thinking Writing Reaching " +
    "Me Us You Him Her Them Website App Store Shop Team Sir Madam Ma'am Hello Hi Hey Thanks Thank Regards Please Need Want Owner Founder Manager Director Doctor"
  ).split(" "),
);

// People someone might mention by name in a project request.
const RELATIONS =
  "brother|sister|nephew|niece|cousin|son|daughter|husband|wife|friend|partner|co-founder|cofounder|manager|accountant|designer|developer|boss|uncle|aunt|father|mother|dad|mom|mum|colleague|assistant|staff member|employee";
// Verbs that follow a person who decides, approves or provides something.
const NAME_ACTIONS = [
  "will (?:approve|decide|check|review|sign off|sign|send|share|give|provide|handle|help|confirm|call|contact|look after|take care of|manage|pay|write|upload|coordinate|test)",
  "(?:can|should|must|would) (?:approve|decide|check|review|sign off|send|share|give|provide|handle|help|confirm|call|contact|manage)",
  "(?:approves|decides|handles|manages|says|said|wants|wanted|told|asked|suggested|prefers|knows|has the|is handling|is the owner|is our)",
].join("|");
// Capitalised words that start sentences or name things, not people.
const COMMON_CAPS = new Set(
  (
    "The A An And But Also Then So Or It Its They We He She This That These Those There Which Who What Where When Why How Our My Your Their His Her " +
    "Everything Anything Something Nothing Everyone Someone Anyone Nobody Customers Customer Users User Clients Client Admin Admins Staff Payment Payments " +
    "Delivery Orders Order Booking Bookings Site Page Pages Design Designer Developer Content Photos Photo Menu Price Prices Budget Deadline Launch Logo " +
    "Management Marketing Sales Support Accounts Account Owner Owners Team Company Business Shop Store App Website Brand Product Products Service Services " +
    "Google Instagram WhatsApp Facebook Zomato Swiggy Amazon Flipkart Razorpay Paytm Shopify Android Apple UPI GST English Hindi Gujarati " +
    "Monday Tuesday Wednesday Thursday Friday Saturday Sunday January February March April May June July August September October November December " +
    "Mom Mum Dad Papa Mummy Sir Madam Nephew Brother Sister Partner Manager Accountant Doctor Teacher Principal Parents Students Patients Members"
  ).split(" "),
);

const NAME_WORD = "[A-Z][a-z]+(?:[-'][A-Z]?[a-z]+)?";
const NAME = String.raw`${NAME_WORD}(?:\s+${NAME_WORD}){0,2}`;

interface Rule {
  kind: PiiKind;
  re: RegExp;
  /** Which capture group holds the detail (0 = whole match). */
  group?: number;
  accept?: (m: RegExpExecArray, text: string) => boolean;
}

const RULES: Rule[] = [
  { kind: "EMAIL", re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g },
  // UPI IDs look like name@bank, with no dot after the @ (that would be an email).
  { kind: "UPI", re: /\b[A-Za-z0-9._-]{2,64}@[A-Za-z]{2,32}\b(?!\.[A-Za-z])/g },
  { kind: "GSTIN", re: /\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/g },
  { kind: "PAN", re: /\b[A-Z]{5}\d{4}[A-Z]\b/g },
  // 12 digits in groups of four, not starting with 0 or 1.
  { kind: "AADHAAR", re: /(?<![\d₹])\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b(?![\d,])/g },
  // Indian mobile numbers (+91 / 0 optional) and landlines with an STD code.
  {
    kind: "PHONE",
    re: /(?<![\w₹.,])(?:(?:\+|00)?91[\s-]?|0)?[6-9]\d{2}[\s-]?\d{2}[\s-]?\d{5}(?![\d,])|(?<![\w₹.,])(?:\+|00)?91[\s-]?[6-9]\d{4}[\s-]?\d{5}(?![\d,])|(?<![\w₹.,])0\d{2,4}[\s-]\d{6,8}(?![\d,])|(?<![\w₹.,])(?:\+91[\s.]?)?[6-9]\d{4}\.\d{5}(?![\d.,])/g,
  },
  { kind: "PIN", re: /\b(?:pin\s?code|pincode|pin|postal code)\s*[:\-–]?\s*([1-9]\d{2}\s?\d{3})\b/gi, group: 1 },
  {
    kind: "ADDRESS",
    re: /\b(?:address|addr\.?)\s*(?:is|:|-)\s*([^\n.]{6,120}?)(?=\.(?:\s|$)|\n|$)/gi,
    group: 1,
  },
  {
    kind: "ADDRESS",
    re: /\b(?:(?:shop|flat|plot|house|bungalow)\s*(?:no\.?|number|#)?|(?:office|unit|block|door|survey)\s*(?:no\.?|number|#))\s*[A-Z]?\d{1,5}[A-Z]?(?![\d-]*\d{5})(?:[,\s]+[A-Za-z0-9 .'/-]{0,60}?\b(?:road|rd|street|st|marg|nagar|society|complex|colony|lane|chowk|apartments?|tower|plaza|park)\b)?/gi,
  },
  // Names after a title: “Dr. Mehta” keeps “Dr.” so the AI still knows who approves.
  { kind: "NAME", re: new RegExp(String.raw`\b(?:Dr|Mr|Mrs|Ms|Miss|Shri|Smt|Prof)\.?\s+(${NAME})`, "g"), group: 1 },
  {
    kind: "NAME",
    // Intro words in any case; the name itself must be capitalised (so no "i" flag here).
    re: new RegExp(String.raw`\b(?:[Mm]y name is|MY NAME IS|[Mm]yself|[Tt]his is|I am|I'm|i am|i'm|[Cc]ontact person is|[Ss]peak to|[Cc]all|[Aa]sk for)\s+(${NAME})`, "g"),
    group: 1,
    accept: (m) => {
      const first = m[1].split(/\s+/)[0];
      return /^[A-Z]/.test(m[1]) && !NOT_A_NAME.has(first);
    },
  },
  // A relative or colleague named in passing: “my nephew Rahul”, “our accountant, Mehul Shah,”.
  {
    kind: "NAME",
    re: new RegExp(
      String.raw`\b(?:[Mm]y|[Oo]ur)\s+(?:${RELATIONS})\s*,?\s+(${NAME})`,
      "g",
    ),
    group: 1,
    accept: (m) => !NOT_A_NAME.has(m[1].split(/\s+/)[0]) && !COMMON_CAPS.has(m[1].split(/\s+/)[0]),
  },
  // A name doing something: “Rahul will approve the design”, “Priya handles payments”.
  {
    kind: "NAME",
    re: new RegExp(String.raw`(?<![\p{L}\p{N}@.])(${NAME})\s+(?:${NAME_ACTIONS})\b`, "gu"),
    group: 1,
    accept: (m) => {
      const words = m[1].split(/\s+/);
      return words.every((w) => !NOT_A_NAME.has(w) && !COMMON_CAPS.has(w));
    },
  },
  // Sign-offs: “Regards, Priya” / “Thanks,\nRahul Shah” / “- Priya” at the end of a line.
  {
    kind: "NAME",
    re: new RegExp(String.raw`\b(?:[Rr]egards|[Tt]hanks|[Tt]hank you|[Cc]heers|[Bb]est|[Ww]arm regards|[Ss]incerely)\s*,?\s*\n?\s*(${NAME})\s*$`, "gm"),
    group: 1,
    accept: (m) => !NOT_A_NAME.has(m[1].split(/\s+/)[0]),
  },
];

/** Find personal details in a piece of text. Overlaps keep the earlier, longer hit. */
export function findPersonal(text: string): PiiHit[] {
  const hits: PiiHit[] = [];
  for (const r of RULES) {
    const re = new RegExp(r.re.source, r.re.flags.includes("g") ? r.re.flags : `${r.re.flags}g`);
    for (const m of text.matchAll(re)) {
      if (m[0].length === 0) continue;
      if (r.accept && !r.accept(m, text)) continue;
      const g = r.group ?? 0;
      const value = m[g];
      if (!value) continue;
      const start = m.index + m[0].indexOf(value);
      const trimmed = value.replace(/[\s,;:]+$/, "");
      hits.push({ kind: r.kind, start, end: start + trimmed.length, text: trimmed });
    }
  }
  hits.sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start));
  const out: PiiHit[] = [];
  for (const h of hits) {
    if (out.some((o) => h.start < o.end && h.end > o.start)) continue;
    out.push(h);
  }
  return out;
}

/** The same detail written twice gets the same placeholder (“98765 43210” = “9876543210”). */
const sameKey = (kind: PiiKind, s: string) =>
  kind === "PHONE" || kind === "AADHAAR" || kind === "PIN" ? `${kind}:${s.replace(/\D/g, "").slice(-10)}` : `${kind}:${s.toLowerCase().replace(/\s+/g, " ")}`;

/**
 * Add the details found in `text` to the entity table (keeping earlier placeholders),
 * skipping any the user chose to show.
 */
export function collectEntities(text: string, existing: PiiEntity[] = [], shown: string[] = []): PiiEntity[] {
  const table = [...existing];
  const count = (k: PiiKind) => table.filter((e) => e.kind === k).length;
  for (const h of findPersonal(text)) {
    if (shown.includes(h.text)) continue;
    if (table.some((e) => sameKey(e.kind, e.original) === sameKey(h.kind, h.text))) continue;
    table.push({ kind: h.kind, original: h.text, placeholder: `[${h.kind} ${count(h.kind) + 1}]` });
  }
  return table;
}

/** A piece of masked text and where it came from in the original. */
interface Segment {
  oStart: number;
  oEnd: number;
  mStart: number;
  mEnd: number;
  placeholder: boolean;
}

export interface Masked {
  masked: string;
  segments: Segment[];
  hits: Array<PiiHit & { placeholder: string }>;
}

/** Replace every detail in the entity table with its placeholder. */
export function maskText(text: string, entities: PiiEntity[]): Masked {
  const found = findPersonal(text)
    .map((h) => ({ ...h, entity: entities.find((e) => sameKey(e.kind, e.original) === sameKey(h.kind, h.text)) }))
    .filter((h) => h.entity);
  // Also catch a known detail written in a way the rules didn't spot this time.
  for (const e of entities) {
    let from = 0;
    while (e.original.length >= 3) {
      const i = text.indexOf(e.original, from);
      if (i < 0) break;
      if (!found.some((h) => i < h.end && i + e.original.length > h.start)) {
        found.push({ kind: e.kind, start: i, end: i + e.original.length, text: e.original, entity: e });
      }
      from = i + e.original.length;
    }
  }
  found.sort((a, b) => a.start - b.start);
  let masked = "";
  let pos = 0;
  const segments: Segment[] = [];
  const hits: Masked["hits"] = [];
  for (const h of found) {
    if (h.start < pos) continue;
    if (h.start > pos) {
      segments.push({ oStart: pos, oEnd: h.start, mStart: masked.length, mEnd: masked.length + h.start - pos, placeholder: false });
      masked += text.slice(pos, h.start);
    }
    const ph = h.entity!.placeholder;
    segments.push({ oStart: h.start, oEnd: h.end, mStart: masked.length, mEnd: masked.length + ph.length, placeholder: true });
    hits.push({ kind: h.kind, start: h.start, end: h.end, text: h.text, placeholder: ph });
    masked += ph;
    pos = h.end;
  }
  if (pos < text.length) {
    segments.push({ oStart: pos, oEnd: text.length, mStart: masked.length, mEnd: masked.length + text.length - pos, placeholder: false });
    masked += text.slice(pos);
  }
  return { masked, segments, hits };
}

/** Map a position in the masked text back to the original text. */
export function toOriginal(m: Masked, pos: number, edge: "start" | "end"): number {
  for (const s of m.segments) {
    if (pos < s.mStart || pos > s.mEnd) continue;
    if (s.placeholder) return edge === "start" ? (pos >= s.mEnd ? s.oEnd : s.oStart) : pos <= s.mStart ? s.oStart : s.oEnd;
    return s.oStart + (pos - s.mStart);
  }
  return edge === "start" ? 0 : (m.segments.at(-1)?.oEnd ?? 0);
}

const PLACEHOLDER_RE = /\[(PHONE|EMAIL|UPI|AADHAAR|PAN|GSTIN|PIN|ADDRESS|NAME) \d+\]/g;

/** Put the real details back into a string (titles, quotes, questions…), for the user's own screen. */
export function unmask(s: string, entities: PiiEntity[]): string {
  if (!entities.length) return s;
  return s.replace(PLACEHOLDER_RE, (ph) => entities.find((e) => e.placeholder === ph)?.original ?? ph);
}

/** Replace known details inside a string we are about to send (e.g. questions quoting the client). */
export function maskKnown(s: string, entities: PiiEntity[]): string {
  let out = s;
  for (const e of [...entities].sort((a, b) => b.original.length - a.original.length)) {
    if (e.original.length >= 3) out = out.split(e.original).join(e.placeholder);
  }
  return out;
}

/** True if the string still contains any detail from the table (used by tests and as a last check before sending). */
export function leaksPersonal(s: string, entities: PiiEntity[]): boolean {
  return entities.some((e) => e.original.length >= 3 && s.includes(e.original));
}
