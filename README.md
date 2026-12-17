# BriefReady

[![CI](https://github.com/dhruvilshah0303/briefready/actions/workflows/ci.yml/badge.svg)](https://github.com/dhruvilshah0303/briefready/actions/workflows/ci.yml)

**Paste a client’s message. See what they actually asked for, what’s still vague, and what nobody has decided yet.**

BriefReady turns one vague project request (like *“Build a modern website quickly”*) into an honest, editable draft brief. Every point is labelled **✓ Confirmed**, **? Unclear** or **○ Missing**. Confirmed and Unclear items quote the client’s exact words, and the open decisions become a short, ranked list of questions to send to the client. When the client replies, the brief updates, and any change or contradiction is shown before it goes in.

Our one rule: **quote it or ask it.** If a detail can’t be quoted from the client’s own words, BriefReady never treats it as agreed.

> Team **Duo Dynamic** (Dhruvil Shah, Hetavi Desai) · CodeEncoders India 2026, National Hackathon · Round 3: Finished product

- **Live product:** https://briefready-dusky-six.vercel.app/ (no sign-up, no demo account needed)
- **Walkthrough video (2 min 55 s, captioned):** https://drive.google.com/file/d/12cMir-quPGcFvcQ4fx-1OYoxAXVF5bMD/view
- **Architecture and implementation:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Testing details:** [docs/TESTING.md](docs/TESTING.md)
- **Privacy, security, accessibility and responsible design:** [docs/RESPONSIBLE_DESIGN.md](docs/RESPONSIBLE_DESIGN.md)
- **Round 3 improvements and changelog:** [docs/CHANGELOG.md](docs/CHANGELOG.md)
- **Roadmap:** [docs/ROADMAP.md](docs/ROADMAP.md)
- **User testing:** [docs/USER_TESTING.md](docs/USER_TESTING.md) (Round 3 session plan: [docs/USER_TEST_GUIDE.md](docs/USER_TEST_GUIDE.md)) · **Progress since Round 1:** [docs/PROGRESS.md](docs/PROGRESS.md) · **Who did what:** [docs/CONTRIBUTIONS.md](docs/CONTRIBUTIONS.md)

## The three improvements we committed to in Round 2

| # | Improvement | What it changes for the user | Where |
|---|---|---|---|
| 1 | **Client-Reply Round Trip v2** | A client reply can now *change* or *contradict* something already confirmed, and BriefReady catches it. Dates, amounts, pages and app platforms are compared by our code. A deliberate change (“postpone… 15 February instead”) is applied and can be reversed; a contradiction without such words becomes a **Conflict**: both quotes side by side, the brief waits, and the first question asks which one stands. A reply that drops something (“we don’t need home delivery any more”) replaces it with “Not needed: Home delivery”, quoting the client, and the user can keep the old one. Each decision has a history, answered words are highlighted in the reply, and any reply can be undone. | `src/lib/thread.ts`, `src/lib/facts.ts`, `src/components/ReplyTab.tsx`, `ChoiceCard.tsx` · tests: `tests/thread.test.ts`, `e2e/round3.spec.ts` |
| 2 | **Checklists for each project type + more business types** | BriefReady picks the project type (website, mobile app, online store, booking system) **from the client’s words** (the AI only breaks ties) and uses that type’s checklist: an app is asked about Android/iOS, login, admin panel and notifications; a store about products, payments and GST, shipping and returns; a booking system about slots, reminders and cancellations. The user can switch the type and everything recalculates without losing anything. Business-type questions grew from 3 to 8 kinds of business. | `src/lib/checklist.ts`, `src/lib/business.ts` · tests: `tests/project-types.test.ts`, `e2e/round3.spec.ts` |
| 3 | **Privacy Shield** | Phone numbers, emails, UPI IDs, Aadhaar, PAN, GST numbers, PIN codes, addresses and names (after an intro word, a title, a relation like “my nephew”, before an action like “will approve”, or in a sign-off) are found **in the browser** and replaced with placeholders such as `[PHONE 1]` before anything is sent. The AI only sees placeholders. The user’s screen shows the real details (marked 🔒), the quote check still works, and the user can see exactly what will be sent and un-hide anything that isn’t personal. | `src/lib/privacy.ts`, `src/lib/shield.ts`, `src/components/PrivacyPreview.tsx` · tests: `tests/privacy.test.ts`, `e2e/round3.spec.ts` (checks the network traffic) |

## Try it in 3 minutes (no explanation needed)

1. Open the live product, click **Saree store (with contact details)**. The **Privacy Shield** box lists the name, phone and email it will hide; click *See exactly what will be sent*.
2. Click **Analyse request**. The project type is **Online store**, chosen from the client’s words “online store”, so the checklist asks about products, payments and GST, shipping and returns. Try switching the type with the dropdown.
3. Click **New request → Clear**, then **Bakery website → Analyse request**. On the left, open **🧪 Try to fool the quote check** → **Made-up words** → **Check it**: the AI’s “Confirmed” is moved to Unclear because those words aren’t in the request.
4. Open **3 · Questions**: the clash (“Budget is tight” vs “quickly”) comes first, then two questions *For food businesses*. **Copy … questions as a message**.
5. Open **4 · Client reply** and click the sample reply **Answers the questions** → **Update the brief**. Then click **Changes the deadline** → **Update the brief**: the deadline change is shown with both quotes, and you can keep the old one. Click **Gives a different budget** → **Update the brief**: a **Conflict** appears, the brief waits, and Review shows ⚠ until you choose. **↶ Undo reply** puts everything back.

## Screenshots

![Review: real Gemini result for the bakery request](docs/screenshots/review.png)

| Privacy Shield (before sending) | Project type: app checklist |
|---|---|
| ![Privacy Shield preview](docs/screenshots/privacy.png) | ![Gym app request with the app checklist](docs/screenshots/project-type.png) |

| Client reply: change, conflict, history, undo | Quote check you can test | Phone |
|---|---|---|
| ![Client reply round trip v2](docs/screenshots/client-reply.png) | ![Try to fool the quote check](docs/screenshots/quote-check.png) | ![Phone layout](docs/screenshots/mobile.png) |

| Share link: a read-only brief, stored nowhere |
|---|
| ![Shared brief](docs/screenshots/share.png) |

<sub>The bakery screenshots show real Gemini output recorded from the live site (`fixtures/live-gemini-bakery.json`), replayed through the current code. The other screens are the app itself.</sub>

## Complete feature list

**Analysing a request**
- Paste one message (up to 5,000 characters) or load one of 6 samples (including Hinglish, an app and a store with contact details)
- Privacy Shield: personal details hidden in the browser before sending; preview of exactly what is sent; un-hide anything that isn’t personal
- Google Gemini suggests items with the client’s exact quotes (structured JSON output, validated with Zod)
- Quote check: Confirmed only if the quote is found word for word; added numbers, dates or services and vague words inside the quote move an item to Unclear, with the reason shown
- “How we checked this” panel with counts, and a **Try to fool the quote check** tester
- Rule checks that work without the AI: English and Hinglish vague words, very short deadlines (“within 4 hours”), dates, amounts (₹, k, lakh, plain numbers after “budget”), page lists, app platforms
- Clash check: tight budget together with a rush deadline or a long feature list
- Project type (website, mobile app, online store, booking system) chosen from the client’s words, with a checklist for each type; the user can switch it
- Business-type questions for 8 kinds of business (food, clinics/hospitals, shops/brands, coaching/education, real estate, salons, events/photography, local services), dropped once answered
- Backup model when Gemini is busy, and rule-only mode with a clear notice when the AI is unavailable

**Reviewing and editing**
- Original request shown read-only with green (confirmed) and yellow (unclear) highlights; click or press Enter on a phrase to jump to its item; hidden details marked 🔒
- Decision checklist for the project type: settled, unclear, missing or conflict; click a decision to jump to it
- Items grouped into Confirmed / Unclear / Missing with filters; change a label, edit, delete or add your own item (tagged “added by you”)

**Brief and questions**
- Brief built only from Confirmed items; everything else “To be confirmed”; conflicts shown until resolved
- Editable fields (tagged), deliverables checklist; Copy brief, Download .md and **Save as PDF** (with a title, the date and the open questions) at the top of the Brief tab
- **Share link:** a read-only copy of the brief and its open questions. The brief travels inside the link (after “#”), so nothing is stored on a server
- Ranked questions with grey example answers; reorder, edit, remove or **add your own**; copy as one ready-to-send message

**Client replies (Round Trip v2)**
- Paste a reply (or try one of 3 sample replies); the same Privacy Shield and quote check run on it
- Answers to open questions settle decisions; changes and conflicts on deadline, budget, pages and app platforms are detected by our code
- A reply that drops an agreed item turns it into “Not needed: …” (shown as **Removed**, reversible)
- “What changed” after each reply, conflict cards with “Use this”, history by decision, highlighted answered words, undo any reply, duplicate replies refused

**Reliability and usability**
- Step tabs (1 Review → 2 Brief → 3 Questions → 4 Client reply) with a “next step” hint under each
- Drafts saved in the browser and restored after a refresh; a broken saved draft is detected and the app starts fresh
- Clear messages for offline, slow network (45 s timeout), rate limit, server errors and unexpected answers; the text is never lost
- Honest notices when a request has no words, or is mostly in Gujarati or Hindi script
- The page wakes the analysis routes up when it opens, to cut serverless cold starts
- Double clicks and Ctrl+Enter send one request; empty input can’t be sent; inline “Sure?” confirmations instead of browser pop-ups
- Works on phones; keyboard-usable (every highlight and item has a keyboard way in, including “Show in message”); labels use symbols and words, not only colour; WCAG AA contrast, checked by axe on every push; respects reduced-motion settings

## Run it locally

Requires **Node.js 20.9 or newer** and npm.

```bash
git clone https://github.com/dhruvilshah0303/briefready.git
cd briefready
npm ci
cp .env.example .env.local      # optional: paste a Gemini key (https://aistudio.google.com/apikey) into .env.local
npm run dev                     # open http://localhost:3000
```

Without a key the app works fully in **rule-only mode** and says so on screen. With a key, the AI step runs too.

| Command | What it does |
|---|---|
| `npm run dev` | Development server on http://localhost:3000 |
| `npm run build` then `npm start` | Production build and server |
| `npm test` | 142 unit tests (Vitest); `npm run test:coverage` adds a coverage report (94% of lines in `src/lib`) |
| `npm run lint` | Biome linter, including its accessibility rules (must report nothing) |
| `npm run eval` | Runs the 6 samples + 3 real tester requests; fails if any Confirmed item lacks a verified quote |
| `npm run typecheck` | TypeScript check |
| `npx playwright install chromium` then `npm run test:e2e` | 26 end-to-end tests of the main journeys in a real browser, including an axe accessibility check (needs `npm run build` first) |

Environment variables (all optional, see `.env.example`): `GEMINI_API_KEY`, `GEMINI_MODEL` (default `gemini-3.5-flash-lite`), `GEMINI_FALLBACK_MODEL` (default `gemini-3.8-flash`), `GEMINI_TIMEOUT_MS` (default 12000), `GEMINI_TEMPERATURE`.

Every push runs the type check, linter, unit tests with coverage, evaluation, production build and end-to-end tests on GitHub Actions (see the CI badge).

### Project structure

```
src/app/page.tsx              the main screen (input and results); src/app/share/ the read-only shared brief
src/app/api/analyze|reply|health   server routes (validation, rate limit, AI call)
src/components/               Review, Brief, Questions, Client reply tabs; Privacy preview; choice cards; page parts
src/lib/ai.ts                 Gemini call, prompt, JSON schema, fallback
src/lib/verify.ts             Quote Verification Guard
src/lib/rules.ts, facts.ts    rule checks: vague words, dates, amounts, pages, platforms
src/lib/checklist.ts          checklists per project type + project type detection
src/lib/business.ts           business-type questions (8 kinds of business)
src/lib/thread.ts             Round Trip v2: replay replies, changes, conflicts, history
src/lib/privacy.ts, shield.ts Privacy Shield: find, mask, map back
src/lib/share.ts, draft.ts    share links (compressed, inside the URL fragment); the saved draft
src/lib/analyze.ts, coverage.ts, questions.ts, brief.ts   the pipeline
tests/ (unit) · e2e/ (browser) · scripts/eval.ts · fixtures/ (real requests, recorded AI output)
```

## Deploy (Vercel)

1. Import this GitHub repository at [vercel.com/new](https://vercel.com/new) (framework: Next.js, no settings to change).
2. In **Settings → Environment Variables**, add `GEMINI_API_KEY`.
3. Deploy. Every push to `main` deploys again.

## APIs, models, libraries and services used

| Type | What | Used for |
|---|---|---|
| AI model | **Google Gemini API**, `gemini-3.5-flash-lite` (backup `gemini-3.8-flash`), free tier | Suggesting items, labels and exact quotes (structured JSON output) |
| Framework | Next.js 16 (React 19) + TypeScript | Website and API routes in one project |
| Styling | Tailwind CSS 4 | Layout and design |
| Validation | Zod 4 | Checking API input and the AI’s JSON |
| Testing and linting | Vitest (+ V8 coverage), Playwright, axe-core, Biome | Unit tests; end-to-end tests in a real browser; accessibility check; linter |
| Dev tool | tsx | Running the evaluation script |
| Hosting / CI | Vercel, GitHub Actions | Deployment; checks on every push |
| Datasets | None external. `src/lib/samples.ts`: 6 sample requests and 3 sample replies **written by our team** (names and numbers made up). `fixtures/requests.json`: the 3 real requests typed by our user-testing participants (no personal details). `fixtures/live-gemini-bakery.json`: real Gemini output recorded from our live site. | Demo buttons, tests and the evaluation script |
| Templates | None. The project was set up by hand (no starter template or boilerplate). | — |

Our own data (written by us): the vague-word list, the checklists for 4 project types, the business-type questions, the personal-detail patterns and the service-name list.

## Privacy, security and human oversight

- **Data handling in plain words:** the first screen explains what stays in the browser, what is sent and what is stored; the full page is `/privacy` (*How BriefReady handles your data*).
- **Privacy Shield:** personal details are replaced with placeholders in the browser before sending; the server and the AI never receive them (checked by an end-to-end test that reads the network traffic).
- **No accounts, no database.** Requests are processed in memory and never stored or logged by BriefReady. Drafts stay in the user’s browser; *New request* clears them.
- **Gemini free tier:** Google may use submitted text to improve its products. The app says this on screen.
- **API key** stays on the server and never reaches the browser. `/api/health` only reports whether a key is set.
- **Prompt injection:** the request is sent as clearly marked data, the output must match a strict schema, and the quote check rejects anything not really in the text (tested).
- **Share links:** the brief is inside the link after “#”, which browsers never send to a server; the shared page says anyone with the link can read it.
- **Limits:** 5,000 characters per request; per-IP rate limit (20 per 10 minutes, per server instance).
- **Human in charge:** everything is marked *Draft*; every label, field and choice is editable; user changes are tagged; nothing is ever sent to the client by the app.

## Known limitations

- A found quote proves the words exist, **not** that the label is right. That’s why the user can change everything.
- Change and conflict detection compares deadlines, budgets, pages and app platforms. For other topics (features, services…), a reply can add items or drop one (“we don’t need X any more”), but two different descriptions of the same feature are not compared.
- Privacy Shield uses patterns: it finds names after a title or an intro word, after a relation (“my nephew Rohan”), before an action (“Rahul will approve”) or in a sign-off, but not a name standing alone (“Rahul and I discussed it”) or in lower case, and it does not hide business names. The preview lets the user check before sending.
- The four checklists cover websites, mobile apps, online stores and booking systems; other project types use the website checklist with a notice.
- Hinglish support covers common vague words; requests in Hindi or Gujarati script get a notice that our own checks read English letters only (the AI can still read them).
- On Gemini’s free tier the main model is sometimes busy; the app then uses the backup model or rule-only mode and says so.
- The rate limit is per server instance (fine for this scale, not a strict global limit).

## Licence

MIT, see [LICENSE](LICENSE).

## Disclosures

- All code was written during the official event window.
- **AI assistance:** we used an AI coding assistant (Claude, by Anthropic) to help write, test and review significant parts of the code and documentation. We read, tested and are responsible for all of it, and can explain any part.
- The product itself uses the Google Gemini API, as listed above.
