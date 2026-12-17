# Testing

We test BriefReady at four levels. Everything except the live checks runs automatically on every push (GitHub Actions, see the CI badge in the README), together with a type check and a linter (Biome, including its accessibility rules).

| Level | What | How many | Command |
|---|---|---|---|
| Unit tests | The engine: quote check, rules, checklists, questions, brief, Privacy Shield, reply thread, share links, saved drafts, and the Gemini and network calls (with a fake network) | **142**, covering **94%** of the lines in `src/lib` | `npm test` (`npm run test:coverage` for coverage) |
| End-to-end tests | The main journeys in a real browser against a production build, with no AI key (rule-only mode), plus an automated accessibility check | **26** (25 desktop + 1 phone) | `npm run build && npm run test:e2e` |
| Evaluation | 6 sample requests + 3 real requests from user testing; fails if any Confirmed item lacks a verified quote | 9 requests, result **0** | `npm run eval` |
| Live checks | The deployed site with the real Gemini model | see below | by hand / browser |

Real users: 3 sessions with small business owners in Round 2 and 2 sessions with freelancers in Round 3 (a web developer and a UI/UX designer, both rated 4/5 and would use it), each followed by fixes the same day. See [USER_TESTING.md](USER_TESTING.md).

## Unit tests (142)

| File | Tests | What it covers |
|---|---|---|
| `tests/engine.test.ts` | 34 | Quote matching (whole words, pieces in order, “...”), added facts (“four” = “4”), vague words incl. Hinglish, very short deadlines, the clash check, rule-only mode, prompt injection, the brief never containing invented details, business questions, garbled AI quotes never shown to the client, one test per real user-testing request, honest notices for requests with no words or in Gujarati/Hindi script |
| `tests/project-types.test.ts` | 25 | **Improvement 2**: project type detection for 8 real-style requests; the AI’s guess alone never decides; each type’s checklist; app and store questions; switching type keeps confirmed items; 8 business types; no false matches |
| `tests/privacy.test.ts` | 39 | **Improvement 3**: 21 kinds of personal detail found (including “Rahul will approve”, “my nephew Rohan”, phone numbers with dots); 12 normal project details left alone (including “Admin will approve orders”, “Our designer will send the logo”) (amounts, dates, order numbers, business names, Instagram handles); nothing personal left in what is sent; same detail → same placeholder; un-hide; masked questions; the quote check works on masked text and maps back exactly; replies use the same table |
| `tests/thread.test.ts` | 15 | **Improvement 1**: reading dates, amounts and pages; comparing by value; app platforms compared (“only Android for now” is a change); a reply that drops something (“we don’t need home delivery any more”) replaces it with “Not needed: …”, and the user can keep it; dropping part of a combined item never removes the whole item; repeat → nothing changes; deliberate change → applied and reversible; conflict → brief waits and a question is asked; adding a page is a visible change; undo restores exactly; history order; answering an open question; the clash question disappears once a budget is given and a conflict question comes first |
| `tests/reply.test.ts` | 6 | Replies are quote-checked against the reply text, not the request; without the AI, a sentence that is already a confirmed answer isn’t reused as a vague mention of another topic |
| `tests/live-fixture.test.ts` | 2 | Real Gemini output recorded from the live site, replayed through the current code |
| `tests/ai-and-network.test.ts` | 16 | The Gemini call with a fake network: the key stays out of the URL, the request is sent as marked data, “thinking” parts are ignored, a busy model (503/429) moves straight to the backup, a server error is retried once, a bad request isn’t repeated, non-JSON and off-schema answers are rejected, a slow model times out. The browser’s calls to our API: offline, rate limit, HTML 500, validation message, non-JSON, time limit |
| `tests/share.test.ts` | 3 | Share links: a brief round-trips (including Hindi script and ₹), the link is URL-safe and compressed, a broken or cut-short link is refused |
| `tests/draft.test.ts` | 2 | The saved draft: older drafts get new fields filled in; broken JSON, old versions and hand-edited drafts are ignored |

## End-to-end tests (26)

Run in Chromium with Playwright against `next start`. No AI key, so they also prove the product works when the AI is unavailable.

| Journey | Checks |
|---|---|
| Round 3 user-test changes | Session 1: the privacy explanation is on the first screen; Copy brief is above the brief; the question-editing hint is shown; the Changed card explains itself; “Undo this reply” in What changed works. Session 2: your own question goes first and into the copied message; Save as PDF prints a title and the open questions; the Changed/Conflict/Removed examples are shown; the data-handling page opens |
| Share link | “Copy a share link” → opening it shows the brief read-only, with “To be confirmed” rows and the open questions; **the brief is never in any request the browser makes** (it lives after “#”); a cut-short link says so |
| Main journey | Sample → analyse → checklist and clash visible → click a highlighted phrase → brief “To be confirmed” → copy brief → questions (clash first) → copy questions (clipboard content checked) → client reply → brief shows the reply’s values, tagged “from client reply 1” |
| Quote check tester | “Made-up words” is rejected on screen |
| Editing | Add your own item → tagged “added by you” → the checklist decision becomes settled |
| Privacy Shield | Preview lists 3 details and shows the masked text; **the network traffic is read and must not contain the phone number, email or name** (request and reply); the real details are shown on screen with 🔒; un-hiding a detail sends it |
| Round Trip v2 | A change (“postpone… instead”) is applied, a different budget becomes a conflict; the brief shows the conflict; the first question asks which one stands; choosing in Review fills the brief; “Use this instead” reverses the change; history; highlighted reply words; undo restores the brief; the same reply can’t be added twice; a reply that drops an agreed item (“we don’t need home delivery any more”) shows a **Removed** card and “Not needed: Home delivery” in the brief, and “Use this instead” keeps it |
| Project types | An Android app request uses the app checklist and shows the client’s words; no website wording in questions; switching to Online store shows shipping; salon request gets salon questions |
| Reliability | Empty and blank input can’t be sent (button and Ctrl+Enter); a double click sends one request; refresh keeps the draft, replies and conflicts; a server error (HTML 500) shows a clear message and keeps the text; offline shows a clear message; rate limit (429) shows the server’s message; a broken saved draft starts fresh; New request asks first; the API rejects empty (400), too long (413), malformed JSON (400) and unknown decisions (400) and accepts emoji-only text; unknown pages show a friendly 404 |
| Accessibility | **axe-core** (WCAG 2.1 A + AA rules) on the input screen, Review, Brief, Questions, the reply view with a conflict and the data-handling page: no serious or critical problems allowed |
| Phone (Pixel 7 size) | Sample → analyse → all four tabs reachable; nothing wider than the screen |

## Evaluation (`npm run eval`, rule-only)

| Request | Type | Confirmed | Unclear | Missing | Settled |
|---|---|---|---|---|---|
| Sample: one-liner | website | 1 | 2 | 10 | 0/12 |
| Sample: bakery | website | 1 | 9 | 5 | 0/12 |
| Sample: coaching (Hinglish) | website | 2 | 4 | 8 | 1/12 |
| Sample: dental clinic | website | 4 | 5 | 4 | 3/12 |
| Sample: saree store | store | 3 | 5 | 8 | 2/15 |
| Sample: gym app | app | 2 | 4 | 10 | 1/15 |
| Tester 1: cloud kitchen app | app | 1 | 2 | 13 | 0/15 |
| Tester 2: hospital website | website | 2 | 1 | 10 | 1/12 |
| Tester 3: clothing brand | website | 3 | 0 | 10 | 2/12 |

**Confirmed items without a verified quote: 0.** With the live AI (Round 2 run on the same 7 requests that existed then): 38 AI suggestions, 36 quotes verified, 2 kept out of Confirmed, 0 Confirmed items without a verified quote.

## What the Privacy Shield misses (tested, reported openly)

| Written like this | Hidden? |
|---|---|
| “Dr. Mehta”, “this is Priya Shah”, “I am Rahul Verma”, “my name is…”, “Thanks,\nAnjali” | Yes |
| “Rahul will approve”, “Priya handles payments”, “my nephew Rohan” | Yes (added in the final pass) |
| A name with no intro word and no action (“Rahul and I discussed it”), or written in lower case | **No** |
| “Sweet Treats bakery” (business name) | No, by design |
| “Shop No. 12, Alkapuri Road”, “Our address is …” | Yes |
| “12 Alkapuri Road” with no keyword | **No** |
| “98765 43210”, “+91 98765 43210”, “098765-43210”, “0265-2345678” | Yes |
| “98765.43210” (dots) | Yes (added in the final pass) |

The “See exactly what will be sent” preview is there so the user can catch these before sending.

## Bugs found by testing in Round 3 (all fixed, each now a test)

| Found by | Bug | Fix |
|---|---|---|
| Live AI output | Gemini returned “₹8,000” as “•8,000”; the quote check kept it out of Confirmed, but the budget question quoted the garbled text | Questions quote only words that really are in the text; an unverified AI item can’t keep a decision open |
| Live AI output | A reply item titled “Required pages” hid the actual pages in the brief | Generic titles for pages, budget and deadline are replaced with the client’s words |
| Unit test | “book appointments online” counted as a booking *system* because “appointments” contains “app” | Word boundaries in the type rules |
| Unit test | “1.5 lakh” read as 5 lakh | The money reader now includes the digits before the decimal point |
| Privacy test | “Office 0265-2345678” was taken as an address, hiding the phone number wrongly | Address numbers can’t be the start of a phone number |
| Privacy test | Intro words were case-insensitive, so “this is Priya Shah from…” also hid “from” | Names must be capitalised; only the intro words ignore case |
| End-to-end test | The brief said “from client reply” without saying which reply | Brief rows show “from client reply N” |
| End-to-end test | Decision chips were read by screen readers as “Budget : settled” | Proper labels on each chip |
| Rule-only check | “Pages: Home, Menu and Contact” was only “mentioned” without the AI, and “Menu” was also flagged as a feature | Page lists are read by our rules; a generic mention inside a confirmed fact is dropped |
| Visual check | The history showed the clash item as a budget answer | The clash item is left out of the history |

## Live checks on the deployed site (17 Dec 2026, real Gemini)

Run in a browser on https://briefready-dusky-six.vercel.app/ right after the Round 3 deployment (CI run #16 green).

| Check | Result |
|---|---|
| Saree store sample (with name, phone, email) | AI mode; the request sent to the server contained `[NAME 1]`, `[PHONE 1]`, `[EMAIL 1]` and **none of the real details**; type **Online store** from “online store”; products, payments, shipping, deadline and budget settled. The first call after the deployment took 25 s (a cold start); later calls took 1–6 s |
| Bakery sample + the 3 sample replies | Reply 1: deadline, budget and pages answered (2 → 5 of 12 settled). Reply 2 (“postpone… instead”): deadline **Changed**, 28 December → 15 February. Reply 3 (₹25,000): budget **Conflict**, brief showed both, Review showed ⚠1. Choosing a side filled the brief; undoing replies 3 and 2 restored the brief exactly; a refresh kept everything |
| 5 more requests through the API | Gym app → **app** (“Android and iOS app”), 8/8 quotes verified; cloud kitchen → **app**, 1 AI item moved to Unclear by our check; salon booking → **booking system**; hospital → website with hospital questions; Hinglish coaching → coaching questions. **0 Confirmed items without a verified quote** in all of them |
| Bad input on the live API | empty 400, 6,000 characters 413, malformed JSON 400, unknown decision 400, emoji-only 200 |

**Found in these live checks and fixed the same day** (each now a test): gym members who “book classes” got coaching questions; the clash question quoted the vague word “somehow” as a feature and stayed after the client gave a budget; a conflict question didn’t come first; the booking payment question mentioned GST invoices. We also measured colour contrast and darkened two colours (see [RESPONSIBLE_DESIGN.md](RESPONSIBLE_DESIGN.md)).

**Re-checked on the live site after those fixes were deployed** (commit `2e906f2`, real Gemini): the Gym app sample now gets the app checklist and no coaching questions; the bakery clash question reads “…the deadline, or all the features you asked for?” (no vague word quoted) and is gone once the client’s reply gives a budget; the darker colours are live. Answers took about 6 s.

## Odd-input review (final pass, local production build)

A last pass as a first-time user, typing things a real user might paste:

| Input | What happened |
|---|---|
| Gujarati script (“મને મારી દુકાન માટે વેબસાઇટ જોઈએ છે, જલ્દી. બજેટ ₹20,000.”) | No errors; budget found. “જલ્દી” (quickly) was not flagged, so we added a notice that our own checks read English and Hinglish only |
| Hindi script | Same as Gujarati; same notice |
| Only numbers (“12345 67890 2026”) | No errors; everything Missing. We added a notice that no words were found |
| HTML tags (`<script>alert(1)</script>…`) | Shown as plain text, nothing ran (no pop-up) |
| 5,000 characters (the limit) | Analysed with no errors |
| One word (“website”) | Analysed; “website” Confirmed, all 12 decisions Missing, as expected |
| A link (“a site like https://www.zomato.com/”) | Analysed; deadline and budget found |
| A reply of only spaces | “Update the brief” stays disabled |
| A reply of only “ok” | Accepted; “Nothing in this reply answered a checklist question clearly” |

No page errors or console errors in any of these.
