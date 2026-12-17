# Architecture and implementation

## The big idea

> **The AI suggests. Our code checks, decides and writes.**

Language models are helpful by nature: ask one for a brief and it will happily add “5 pages” or “launch in 2 weeks”. That’s exactly what the problem statement says not to do. So in BriefReady the AI never has the final say:

- it **suggests** items, labels and the client’s exact words,
- our code **checks** that those words really exist in the text (Quote Verification Guard),
- our code decides the **project type** from the client’s words and what is **Missing** from that type’s checklist,
- our code **compares** a client reply with what was agreed before, by value,
- our code **writes** the brief and the questions from templates,
- and in Round 3, our code makes sure the AI **never sees personal details** at all (Privacy Shield).

## The whole flow

```mermaid
flowchart LR
  subgraph Browser
    IN[Client message] --> PS[Privacy Shield<br/>find + mask details]
    PS -->|masked text only| API
    RES[Answer] --> MB[Map back to the<br/>real text]
    MB --> TH[Thread replay<br/>request + replies + choices]
    TH --> RC[recompute<br/>checklist, questions, brief]
    RC --> UI[Review · Brief · Questions · Client reply]
  end
  subgraph Server["Server (Vercel)"]
    API[POST /api/analyze<br/>or /api/reply] --> P[Clean text,<br/>sentences]
    P --> R[Rule checks<br/>vague words, dates,<br/>amounts, pages]
    P --> AI[Gemini → JSON]
    AI --> Z{Zod ok?}
    Z -->|no: retry, backup model| RO[Rule-only mode]
    Z -->|yes| V[Quote check]
    R --> V
    RO --> T
    V --> T[Clash check]
    T --> PT[Project type<br/>from the words]
    PT --> C[Checklist for that type<br/>→ Missing]
  end
  C --> RES
```

Only one step calls an outside service (Gemini), and it only ever receives placeholders instead of personal details. Everything after the server answer runs in the browser with the same code the server uses, so editing an item, switching the project type, adding or undoing a reply, or choosing a side in a conflict updates the page instantly without another AI call.

## How an item gets its label (`src/lib/verify.ts`)

```
AI suggests item + quote
  → Is every quote piece found in the text?              no  → Unclear (“couldn’t find these exact words”)
  → Does the title add a number, date or service name?   yes → Unclear (“adds a detail the client didn’t write”)
  → Is a vague word inside the quote, on the same topic? yes → Unclear (reason shown)
  → otherwise                                                → Confirmed (positions saved for highlighting)
Separately: any checklist decision with nothing found        → Missing → becomes a question
```

Matching ignores capital letters, curly vs straight quotes, punctuation and extra spaces, and only matches whole words. A quote may have up to three pieces that must appear in order, each in the same or the next sentence; “...” in an AI quote splits it into pieces. Number words equal digits (“four” = “4”).

## Round 3 improvements: how they work

### Improvement 1 · Client-Reply Round Trip v2 (`src/lib/thread.ts`, `src/lib/facts.ts`)

A conversation is stored as **the request items + a list of replies + the user’s choices**. Nothing is overwritten. Every time anything changes, `mergeThread()` replays the replies in order:

```
for each reply, for each item found in it (already quote-checked against the reply text):
  Unclear                                   → added as unclear
  topic has no earlier confirmed answer     → “answered”
  inside a “we don't need X (any more)” sentence that drops an earlier item → absorbed by the removal (below)
  topic is not deadline / budget / pages / platforms → “added” (features, services… add up)
  deadline / budget / pages / platforms: compare VALUES with the latest earlier answer (facts.ts)
      same value (15 Jan = “15th Jan”, ₹20,000 = “20k”)       → “same”: nothing changes, kept in the history
      different + change words in that sentence
        (“instead”, “postpone”, “now”, “move”, “can go up to”…) → “changed”: the newer answer stands; the user can choose the old one
      different, no change words                             → “conflict”: both kept, the decision shows ⚠,
                                                                the brief row shows both and waits, and the
                                                                first question asks which one stands
      value can’t be read on one side                        → “added”
```

**Removals.** Before the items, each sentence of the reply is checked for words that drop something (“don’t need”, “no need for”, “no longer want”, “skip”, “remove”, “without”…). The dropped words are compared with every earlier confirmed feature, service or content item; if they cover more than half of what that item is about, the item is replaced by a new item “Not needed: …” that quotes the client (event “removed”). The user can keep the old item with one click. Dropping part of a combined item (“no cake orders” vs “menu and cake orders”) never removes the whole item.

Because the thread is replayed from scratch, **undo** is exact (drop a reply, replay), **choices** are just a map from a change/conflict to the item that stands, and the **history** of a decision is simply its items in order. Dates are compared as day-month, amounts as numbers (₹, k, lakh, Indian digit grouping, ±5%), pages as a set of page names or a count, app platforms as a set (Android, iOS, web). The AI is never asked whether two answers agree.

### Improvement 2 · Checklists per project type (`src/lib/checklist.ts`, `src/lib/business.ts`)

- **Detection by code:** rules look for the client’s words (“Android app”, “online store”, “e-commerce”, “booking system”, “appointment system”…). The AI’s guess is used **only** to break a tie between types the words already support. “A 4 page website… book appointments online” stays a website with a booking feature. The words that decided it are shown above the checklist.
- **Four checklists** built from one list of 23 decisions: website (12), mobile app (15: platforms, screens, login, admin panel, notifications, publishing…), online store (15: products and stock, payments and GST invoices, shipping, returns…), booking system (15: services and slots, payments, reminders, cancellations…). Each type can reword shared decisions (e.g. “Publishing and server” for apps).
- **Nothing is lost when switching type:** an item whose topic isn’t on the current checklist counts towards the closest decision (`decisionFor()`: payments → connected services on a website, platforms → features…), and the brief rows follow the type.
- **Business-type questions** for 8 kinds of business, matched by keywords, each skipped once a confirmed answer covers it.

### Improvement 3 · Privacy Shield (`src/lib/privacy.ts`, `src/lib/shield.ts`)

```
Browser: findPersonal(text)      → phones, emails, UPI IDs, Aadhaar, PAN, GSTIN, PIN codes, addresses, names
         collectEntities()       → one placeholder per detail; the same detail twice → same placeholder;
                                   the user can un-hide any detail
         maskText()              → masked text + a map of segments (original ↔ masked positions)
         leaksPersonal() check   → if any detail is still present, nothing is sent
Server:  works only on the masked text (quote check included; the prompt tells Gemini to copy placeholders as they are)
Browser: restoreAnalysis()       → every span mapped back to the real text, every title/quote/question unmasked
```

Replies use the same table (so a phone number in the reply gets the same `[PHONE 1]`), and the questions sent with a reply as context are masked too. An end-to-end test reads the browser’s network traffic and fails if a phone number, email or name is ever sent.

## Modules

| File | What it does |
|---|---|
| `src/lib/types.ts` | The shared JSON format (`Analysis`, `Item`, `Question`, `Brief`), decision ids and project types. |
| `src/lib/text.ts` | Cleaning, sentence splitting, normalised matching with a map back to original positions. |
| `src/lib/rules.ts` | Vague words (English + Hinglish), very short deadlines, explicit dates, amounts, page counts and lists, app platforms. |
| `src/lib/facts.ts` | Reading values for comparison: dates, amounts, pages; change words. |
| `src/lib/ai.ts` | Prompt, Gemini REST call with a structured-output schema, Zod validation, retry and backup model. |
| `src/lib/verify.ts` | Quote Verification Guard: quote location, added-fact check, vague-word check, specific titles. |
| `src/lib/checklist.ts` | All decisions, the four project-type checklists, project type detection, wording per type. |
| `src/lib/coverage.ts` | Decision status (settled / unclear / missing / conflict), Missing items, clash check. |
| `src/lib/questions.ts` | Builds and ranks questions (conflicts and clashes first); formats them as a message. |
| `src/lib/business.ts` | Business-type questions for 8 kinds of business. |
| `src/lib/brief.ts` | Fills the brief from Confirmed items only, per project type; conflicts shown; Markdown export. |
| `src/lib/analyze.ts` | Runs the server pipeline; `recompute()` is reused in the browser. |
| `src/lib/reply.ts` | Runs a reply through the AI step and quote check against the reply text, plus rule checks. |
| `src/lib/thread.ts` | Round Trip v2: replay, changes, conflicts, choices, history. |
| `src/lib/privacy.ts`, `src/lib/shield.ts` | Privacy Shield: find, mask, map back. |
| `src/lib/net.ts` | Browser calls to the API with a timeout and a clear message for every failure. |
| `src/lib/share.ts` | Share links: the brief is compressed (deflate) into the part of the link after “#”, which browsers never send to a server; validated with Zod when opened. |
| `src/lib/draft.ts` | The saved draft in the browser: versioned and validated, so a broken draft never breaks the app. |
| `src/app/api/*/route.ts` | Input validation (Zod), size limit, rate limit, error handling. Never log the text. |
| `src/app/page.tsx`, `src/components/*` | The UI: input screen with Privacy preview, results with project type, four step tabs. |
| `src/app/share/page.tsx` | The read-only shared brief. |

## Main technical decisions

| Decision | Why |
|---|---|
| **Next.js + TypeScript, one codebase** | Front end and API in one project and one language; shared types catch mismatches at build time. |
| **Gemini via one REST call** | Free tier for a student team; structured output with a JSON schema; no SDK needed. Swapping models touches only `src/lib/ai.ts`. |
| **Quote check, missing decisions, project type and reply comparison in code** | A prompt can only *ask* the AI not to invent. Code can *prove* it, gives the same answer every time, and can be tested. |
| **Templates for questions and brief** | AI-written sentences never reach the brief, only verified values and user edits. |
| **Masking in the browser, not on the server** | The only way to promise that personal details never leave the user’s device is to remove them before the request is made. |
| **Replay instead of mutating state** | Replies, choices and undo become simple and exact: the state is always “request + replies + choices”, recomputed. |
| **Rule-only fallback** | With no key, or when Gemini fails, users still get vague words, dates, amounts, pages, the clash check and the full checklist, with a clear notice. |
| **No database, no login** | Nothing to secure or leak on our side; drafts stay in the browser; judges and users can start immediately. |

## Reliability

- **Timeouts and fallbacks:** 12 s per AI call; a busy model (HTTP 429/503) goes straight to the backup model; other errors get one retry; then rule-only mode. The browser gives up after 45 s with a clear message, and the text is kept.
- **Input handling:** empty, too long (413), malformed JSON (400), unknown decision ids (400), emoji-only text (works). Double clicks and repeated replies are blocked.
- **Saved drafts:** versioned; a broken or old draft is detected and the app starts fresh with a notice.
- **Cold starts:** the page sends a cheap GET to the analysis routes when it opens, so the first real request is less likely to wait for a serverless cold start.
- **Code checks:** a type check and a linter (Biome, including accessibility rules) must pass on every push.
- **Tests:** 142 unit tests (94% of the lines in `src/lib`, including the Gemini call and the browser’s network calls with a fake network), 25 end-to-end tests in a real browser (including an axe accessibility check), and an evaluation script, all run on every push (details in [TESTING.md](TESTING.md)).
