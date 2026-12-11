# Architecture and main technical decisions

## The big idea

> **The AI suggests. Our code checks and writes.**

Language models are helpful by nature: ask one for a brief and it will happily add “5 pages” or “launch in 2 weeks”. That’s exactly what the problem statement says not to do. So in BriefReady the AI never has the final say:

- it **suggests** items, labels and the client’s exact words,
- our code **checks** that those words really exist in the request (Improvement ①),
- our code decides what is **Missing** using a fixed checklist (Improvement ②),
- our code **writes** the brief and the questions from templates.

## Pipeline

```mermaid
flowchart LR
  UI[Browser<br/>Next.js page] -->|POST /api/analyze| P[1 Prepare<br/>clean text, sentences]
  P --> R[2 Rule checks<br/>vague words, dates, money]
  P --> AI[3 AI step<br/>Gemini → JSON]
  AI --> Z{Zod schema ok?}
  Z -->|no, after retry + fallback model| RO[Rule-only mode]
  Z -->|yes| V[4 Quote check ①]
  R --> V
  RO --> T
  V --> T[5 Clash check]
  T --> C[6 Checklist ②<br/>12 decisions → Missing]
  C --> Q[7 Questions<br/>rank, top 5<br/>+ business-type]
  C --> B[8 Brief<br/>Confirmed only]
  Q --> UI
  B --> UI
```

All steps run in one server request. Only step 3 calls an outside service.

## How an item gets its label (`src/lib/verify.ts`)

```
AI suggests item + quote
  → Is every quote piece found in the request?        no  → Unclear (“couldn’t verify”)
  → Does the title add a number, date or service name? yes → Unclear (“adds a detail the client didn’t write”)
  → Is a vague word inside the quote, on the same topic? yes → Unclear (reason shown)
  → otherwise                                              → Confirmed (positions saved for highlighting)
Separately: any checklist decision with nothing found      → Missing → becomes a question
```

Matching ignores capital letters, curly vs straight quotes, punctuation and extra spaces, and only matches whole words. A quote may have up to three pieces; they must appear in order, each in the same or the next sentence. If the AI shortens a quote with “...” (e.g. “Build a ... website”), the gap splits it into pieces that are each checked. We found this case in live testing.

## Modules

| File | What it does |
|---|---|
| `src/lib/types.ts` | The shared JSON format (`Analysis`, `Item`, `Question`, `Brief`). Agreed first, so the UI and engine could be built in parallel. |
| `src/lib/text.ts` | Cleaning, sentence splitting, normalised matching with a map back to original positions. |
| `src/lib/rules.ts` | Vague words (English + Hinglish) with reasons; very short deadlines (“within 4 hours”); explicit dates, money and page counts. |
| `src/lib/ai.ts` | Prompt, Gemini REST call with structured-output schema, Zod validation, retry and fallback model. |
| `src/lib/verify.ts` | **Improvement ①**: quote location, added-fact check, vague-word check. |
| `src/lib/checklist.ts` | **Improvement ②**: the 12 website decisions, their priority tier and question templates. |
| `src/lib/coverage.ts` | Decision status (settled / unclear / missing), Missing items, clash check. |
| `src/lib/questions.ts` | Builds and ranks questions; formats them as a message. |
| `src/lib/business.ts` | Business-type questions (food, clinics/hospitals, shops/brands), matched by keywords and skipped once answered. Added after all three testers asked for them. |
| `src/lib/brief.ts` | Fills the brief template from Confirmed items only; Markdown export. |
| `src/lib/analyze.ts` | Runs the whole pipeline; `recompute()` is reused in the browser after user edits. Adds the deliverable by rule if the AI leaves it out. |
| `src/lib/reply.ts` | **Improvement ③**: runs the client’s reply through the same AI step and quote check (against the *reply* text), plus rule checks. Items are tagged `source: "reply"`. |
| `src/app/api/reply/route.ts` | Reply endpoint: input checks, rate limit, calls `analyzeReply()`. |
| `src/components/ChecksPanel.tsx` | Makes Improvement ① visible: AI suggestions vs verified vs downgraded, and a live “try to fool the quote check” tester that runs `verifyItem()` in the browser. |
| `src/components/ReplyTab.tsx` | Paste a reply, see *What changed* (decision status before → after). |
| `src/app/api/analyze/route.ts` | Input checks, rate limit, calls `analyze()`. Never logs the request text. |
| `src/app/page.tsx` + `src/components/*` | The UI: paste screen, highlighted request, Review / Brief / Questions / Client reply tabs. |

## Main technical decisions

| Decision | Why |
|---|---|
| **Next.js + TypeScript, one codebase** | Front end and API in one project and one language, so both of us can work on any part. Shared types catch mismatches at build time. |
| **Gemini instead of Claude Haiku** (change from our Round 1 plan) | Gemini has a free tier, so we could build and demo without paying. Because of our design, swapping models only touches `src/lib/ai.ts`. |
| **REST call instead of an SDK** | One small `fetch` call with a JSON schema. Fewer dependencies and easy to explain. |
| **Structured output + Zod** | Gemini is asked for JSON matching a schema, and Zod checks it again before use. Bad output → one retry → fallback model → rule-only mode. |
| **Consistency comes from code, not temperature** | The AI’s output can vary a little between runs, but every Confirmed item must pass the same deterministic checks, and Missing items always come from the same checklist. (Google recommends the default temperature for Gemini 3 models; `GEMINI_TEMPERATURE` can override it.) |
| **Quote check in code, not in the prompt** | A prompt can only *ask* the AI not to invent. Code can *prove* a quote exists. That makes “no invented facts” something we can test (`npm test`, `npm run eval`). |
| **Missing decided by a fixed checklist** | AI models are poor at noticing what isn’t there, and their answer changes between runs. A checklist gives the same result every time. |
| **Templates for questions and brief** | AI-written sentences never reach the brief, only verified values and user edits. |
| **Rule-only fallback** | If there’s no key or Gemini fails, users still get vague-word flags, dates, amounts and the full checklist, with a clear “Limited analysis” notice. |
| **No database, no login** | Nothing to secure or leak on our side; drafts stay in the browser. Fits “no integrations required”. |
| **`recompute()` shared by server and browser** | After a user edits an item, the browser recalculates the checklist, questions and brief with exactly the same code as the server. |

## Client-Reply Round Trip (③)

```
Reply + the open questions (as context)
  → AI step (quotes must come from the reply)
  → Quote check against the REPLY text
  → explicit dates / amounts / page counts in the reply (rules)
  → only open decisions are updated → recompute() → What changed
```

A quote copied from the *original request* can’t confirm anything in a reply, because it isn’t in the reply text (tested).

## Reliability

- **CI:** GitHub Actions runs the type check, tests, evaluation and production build on every push.
- **37 unit tests** in three files: `tests/engine.test.ts` (quote matching, multi-piece quotes, partial-word rejection, added-fact detection incl. “four” = “4”, vague words incl. Hinglish, very short deadlines, the clash check, rule-only fallback, prompt injection, the brief never containing invented details, business-type questions, the deliverable rule), `tests/reply.test.ts` (the reply round trip) and `tests/live-fixture.test.ts` (real Gemini output replayed). Each request from our three user-testing sessions is a test.
- **Real AI output as a test:** `fixtures/live-gemini-bakery.json` holds Gemini’s actual suggestions recorded from the live site. `tests/live-fixture.test.ts` replays them through our checks, so a future change can’t silently break what works with the real model.
- **Evaluation script** (`npm run eval`) runs the 4 samples and the 3 real requests from user testing, and fails if any Confirmed item lacks a verified quote. Current result: **0**. The same 7 requests with the live AI: 38 suggestions, 36 quotes verified, 2 kept out of Confirmed, **0** Confirmed items without a verified quote (table in [PROGRESS.md](PROGRESS.md)).
- **Timeouts and fallbacks:** 12 s per AI call. If the main model is busy (HTTP 429/503) we go straight to the fallback model; other errors get one retry. If both fail, rule-only mode.
