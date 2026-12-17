# Progress against our Round 1 plan (and Round 3 summary)

## Build schedule (from the plan)

| Phase | Planned | Status |
|---|---|---|
| B1 | Setup + first deploy | ✅ Live at https://briefready-dusky-six.vercel.app/ |
| B2 | AI step + Quote Verification Guard ① | ✅ `src/lib/ai.ts`, `src/lib/verify.ts` |
| B3 | Review screen + editing | ✅ Split view, click-to-highlight, change label, edit, delete, add own item |
| B4 | Brief, questions, export | ✅ Editable brief, checklist, top 5 questions, copy / Markdown / print |
| B5 | Decision Coverage Map ② + ranking | ✅ `src/lib/checklist.ts`, `src/lib/coverage.ts`, `src/lib/questions.ts` |
| B6 | Testing + user feedback | ✅ 142 unit tests, 26 end-to-end tests, linter, evaluation script, CI on every push. 5 real user-testing sessions (3 business owners, 2 freelancers) with fixes: see `USER_TESTING.md` |

## Cut line check

| Must have | Status |
|---|---|
| F1–F8 core features | ✅ all built |
| Quote check ① | ✅ |
| Live link | ✅ https://briefready-dusky-six.vercel.app/ |

| Should have | Status |
|---|---|
| Checklist ② | ✅ (ahead of schedule) |
| Round Trip ③ (simple version) | ✅ Built in Round 2, ahead of plan. Round 3 adds polish and real-reply testing. |
| Fallback mode | ✅ (ahead of schedule: planned for Round 3) |

## Changes from the plan, and why

| Plan said | What we did | Why |
|---|---|---|
| Claude Haiku 5.5 (Anthropic API) | Google Gemini API (`gemini-3.5-flash-lite`, fallback `gemini-3.8-flash`) | Free tier for a student team. The AI step is isolated in one file, so the change touched nothing else. |
| shadcn/ui components | Plain Tailwind CSS | Fewer moving parts. Accessibility is handled with native elements, labels and visible focus. |
| Upstash rate limiting (Round 1 draft) | Simple in-memory per-IP limit | Enough for a demo with no extra service; the limitation is documented. |
| “~60 vague words” | ~75 words and phrases including Hinglish | Added common Hinglish words because many Indian client messages use them. |

## Fixes after the first live test

- The main model we planned (`gemini-3.8-flash`) kept answering “busy” (HTTP 503) on the free tier, so every request waited for the fallback. We made `gemini-3.5-flash-lite` the main model and stopped retrying a busy model; the app now goes straight to the other model.
- The AI filed “show our menu” as a *page*, which wrongly marked Pages as settled. We made the prompt say that showing information is a feature, and pages only count when the client names them.
- Reworded the clash question so it quotes the client’s feature request.

## Improvements after reviewing our own build

- **Made Improvement ① visible.** Before, judges would only see the quote check if the AI happened to invent something. Now a *How we checked this* panel shows AI suggestions vs verified vs downgraded, and a *Try to fool the quote check* tester lets anyone test it live.
- **Built a simple Improvement ③** (planned for Round 3): paste the client’s reply → quote-checked against the reply → decisions update → *What changed* view.
- **Deliverable rule:** in one live run the AI didn’t return “website” as the deliverable, so the brief said “To be confirmed”. A plain rule now adds it when the AI forgets.
- **CI:** GitHub Actions runs type check, tests, evaluation and build on every push.
- **Usability pass (Hetavi):** “How it works” on the start screen, step-by-step loading progress, review list grouped into Confirmed / Unclear / Missing (Missing collapsed so the list is shorter), Ctrl+Enter to analyse, keyboard focus moves to the results, skip link, reduced-motion support, tabs that scroll on phones, app icon and a 404 page.

## Bugs found in live testing (and fixed, with tests)

- **“...” in AI quotes.** For “Build a modern website quickly.” the AI quoted “Build a ... website”. Our check correctly refused it, because those exact words aren’t in the request, but that left the brief with no deliverable. Now “...” splits a quote into pieces that are each checked, and our deliverable rule steps in whenever no deliverable is confirmed.
- **Vague words inside Confirmed titles.** The AI titled a confirmed deliverable “Simple website”, so the brief showed a vague word as if it were agreed. Confirmed titles now have vague words removed (“Simple website” → “Website”); the vague word itself still shows up as an Unclear item.
- **Duplicate deliverable.** Gemini once suggested “Build a modern website” with quote pieces in the wrong order. It was correctly left unverified, but it showed next to our verified “Website”. Unverified AI deliverables are now dropped when our rule finds a verified one.
- **Garbled AI quote shown to the client.** For our Hinglish sample, Gemini once returned “₹8,000” as “•8,000”. The quote check correctly kept it out of Confirmed, but the budget question still quoted the garbled text, and the item kept Budget open even though our rule had read ₹8,000 from the request. Questions now quote only words that really are in the request, and an unverified AI item can’t keep a decision open.
- **Generic title for pages.** In a real client reply (“Pages: Home, Menu and Contact”), Gemini titled the item “Required pages”, so the brief said *Pages: Required pages*. Generic titles for pages, budget and deadline are now replaced with the client’s own words: *Pages: Home, Menu and Contact*.
- **Real output kept as a test.** We recorded real Gemini suggestions from the live site (`fixtures/live-gemini-bakery.json`) and replay them in tests.
- **Deadline hidden by the budget.** In rule-only mode, “Budget is low and we need it urgently before Diwali” showed the deadline as *Missing*: the Budget item covered the whole sentence and hid “urgently”. A vague word is now only hidden by a specific item on the *same* topic.
- **Clash check missed everyday wording.** “Budget is low” wasn’t in our tight-budget list, so the budget-vs-deadline clash never fired, even in AI mode. Added “budget is low”, “low cost”, “minimum budget”, “budget kam” and similar. This exact message is now a test.

## Fixes from user testing (3 real sessions, details in `USER_TESTING.md`)

- **First client test** (details in `docs/USER_TESTING.md`): a cloud-kitchen app request exposed four problems — “four” vs “4” treated as an added fact, a 4-hour deadline treated as normal, “fully functional” not flagged, and “site” wording for an app. All four fixed; the request is now a test.
- **Second client test** (hospital website): Features showed as settled although the list ended in “etc”, so nothing asked for the rest of the list. A decision with an open vague item now stays “unclear” until the client replies; the goal title now names the client, not the deliverable.
- **Third client test** (clothing brand): the brief showed “Budget amount” and “Deadline date” instead of the values, because the AI's titles were generic. Confirmed budget/deadline/page items now always show the real value from the quote; “budget is of 10000” is recognised as an amount.
- **Tester feedback applied:** a one-line legend on the Review tab saying only ✓ Confirmed items are the client’s words (tester 1 was unsure what was final), and the “How we checked this” panel starts folded on phones (tester 2 wanted a simpler screen). Screenshots from all three sessions are in `docs/user-testing/`.
- **Business-type questions** (all three testers asked for them): up to two extra questions for food businesses, clinics/hospitals, and shops/brands, from our own templates (`src/lib/business.ts`), skipped once the client has answered. Labelled on the Questions tab.

## Evaluation on real requests, with the live AI (11 Dec 2026)

We ran our 4 sample requests and the 3 real requests from user testing (`fixtures/requests.json`) through the live site, with Gemini on.

| Request | AI suggested | Quotes verified | Moved to Unclear by our check | Confirmed / Unclear / Missing | Settled (of 12) | Business questions | Confirmed without a verified quote |
|---|---|---|---|---|---|---|---|
| Tester 1: cloud kitchen app | 4 | 4 | 1 | 2 / 3 / 8 | 1 | 2 | **0** |
| Tester 2: hospital website | 4 | 4 | 0 | 4 / 1 / 9 | 2 | 2 | **0** |
| Tester 3: clothing brand | 4 | 4 | 0 | 4 / 0 / 9 | 3 | 2 | **0** |
| Sample: one-liner | 3 | 3 | 0 | 1 / 2 / 10 | 0 | 0 | **0** |
| Sample: bakery | 8 | 7 | 0 | 4 / 8 / 5 | 2 | 2 | **0** |
| Sample: coaching (Hinglish) | 7 | 6 | 1 | 5 / 4 / 6 | 3 | 0 | **0** |
| Sample: dental clinic | 8 | 8 | 0 | 8 / 0 / 5 | 7 | 1 | **0** |
| **Total** | **38** | **36** | **2** | | | | **0** |

Every Confirmed item, in every request, quotes words that really are in the request. The 2 quotes that weren't found word for word were kept out of Confirmed. Each answer took about 1–2 seconds. The same 7 requests also run in rule-only mode on every push (`npm run eval` in CI), with the same result: 0.

## Round 3 (finished)

The three improvements we named at the end of Round 2 are delivered: **Client-Reply Round Trip v2**, **checklists for each project type + 8 kinds of business**, and the **Privacy Shield**. Details, including what we changed from the commitment and why, are in [CHANGELOG.md](CHANGELOG.md). Testing is in [TESTING.md](TESTING.md); what comes next is in [ROADMAP.md](ROADMAP.md).

From the Round 2 “next” list:
- Improvement ③ polish (highlight answered words, undo a reply): ✅ done as part of Round Trip v2. Testing on more *real* client replies: not done; our reply tests are written by us (see CHANGELOG).
- More business types and an app checklist: ✅ done (8 business types; app, store and booking checklists).
- Testing with freelancers: not done in Round 3; still on the roadmap.
