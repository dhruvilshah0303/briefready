# BriefReady

[![CI](https://github.com/dhruvilshah0303/briefready/actions/workflows/ci.yml/badge.svg)](https://github.com/dhruvilshah0303/briefready/actions/workflows/ci.yml)

**Paste a client’s message. See what they actually asked for, what’s still vague, and what nobody has decided yet.**

BriefReady turns one vague project request (like *“Build a modern website quickly”*) into an honest, editable draft brief. Every point is labelled **✓ Confirmed**, **? Unclear** or **○ Missing**, Confirmed and Unclear items quote the client’s exact words, and the open decisions become a short, ranked list of questions to send to the client.

Our one rule: **quote it or ask it.** If a detail can’t be quoted from the client’s own words, BriefReady never treats it as agreed.

> Team **Duo Dynamic** (Dhruvil Shah, Hetavi Desai) · CodeEncoders India 2026, National Hackathon · Round 2: The Build

- **Live demo:** https://briefready-dusky-six.vercel.app/
- **Demo video (74 s, with captions):** [watch on Google Drive](https://drive.google.com/file/d/1etQWtB1YB9foY4yHAlCGdvH2V0VVcEeg/view?usp=drive_link)
- **Architecture and technical decisions:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Progress against our Round 1 plan:** [docs/PROGRESS.md](docs/PROGRESS.md)
- **User testing:** [docs/USER_TESTING.md](docs/USER_TESTING.md)
- **Who did what:** [docs/CONTRIBUTIONS.md](docs/CONTRIBUTIONS.md)

### Round 2 requirements: where to find each one

| Requirement | Where |
|---|---|
| Functional product | Live site above. Works with the AI on, and in rule-only mode without it |
| Public repository | This repo, with full commit history and CI on every push |
| Deployed link / demonstration | https://briefready-dusky-six.vercel.app/ and the 74-second demo video above |
| Architecture and main technical decisions | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| APIs, AI models, datasets, libraries, templates, external services | [APIs, models, libraries and services used](#apis-models-libraries-and-services-used) below |
| Evidence of user testing | [docs/USER_TESTING.md](docs/USER_TESTING.md): 3 real sessions, testers’ own feedback, [screenshots](docs/user-testing/), and what we changed |
| Each team member’s contribution | [docs/CONTRIBUTIONS.md](docs/CONTRIBUTIONS.md) |

### Try it in 2 minutes

1. Open the live site and click **Bakery website**, then **Analyse request**.
2. On the left, click **🧪 Try to fool the quote check** → **Made-up words** → **Check it**. The AI’s “Confirmed” is moved to Unclear because those words aren’t in the request.
3. Open **Questions**: the clash (“Budget is tight” vs “quickly”) comes first. Further down, two questions are marked *For food businesses*.
4. Open **Client reply** and paste: *We want it live by 28 December. Budget is around ₹15,000. Pages: Home, Menu and Contact.* → **Update the brief**. *What changed* shows the decisions that moved to ✓ settled, and the **Brief** fills in.

![Review screen: real Gemini result for the bakery request](docs/screenshots/review.png)

| Quote check (Improvement ①) | Client reply (Improvement ③) |
|---|---|
| ![Try to fool the quote check](docs/screenshots/quote-check.png) | ![What changed after the client replied](docs/screenshots/client-reply.png) |

| Brief | Questions | Phone |
|---|---|---|
| ![Brief](docs/screenshots/brief.png) | ![Questions](docs/screenshots/questions.png) | ![Phone layout](docs/screenshots/mobile.png) |

<sub>Screenshots show real Gemini output recorded from the live site on 10 Dec 2026 (`fixtures/live-gemini-bakery.json`), rendered by this app.</sub>

---

## How to use it

1. **Paste** one client request (or click a sample).
2. **Analyse.** A few seconds later you get the review.
3. **Review:** the original message is on the left with highlights, labelled items on the right. Click a phrase or an item to link them.
4. **Fix anything:** change a label, edit or delete an item, or add your own. Your changes are tagged *added by you*.
5. **Brief:** built only from Confirmed items. Everything else says *To be confirmed*. Edit any field, tick the checklist, copy it, download it as Markdown or print it.
6. **Questions:** the top 5 questions, most important first (more on tap), each with grey example answers. Copy them as one message. For food businesses, clinics/hospitals and shops/brands, up to two extra questions fit that kind of business (asked for by all three of our testers).
7. **Client reply ↺:** when the client answers, paste the reply. Answers are checked against the reply text, answered decisions turn ✓ settled, the brief fills in with *from client reply* tags, and a *What changed* box shows the difference.

**See the quote check working:** under the request, *How we checked this* shows how many AI suggestions were verified or moved to Unclear. Click **🧪 Try to fool the quote check** to claim something the client never said and watch it get caught.

Drafts are saved only in your browser.

## What’s built (Round 2)

| | Feature | Status |
|---|---|---|
| F1 | Paste + original request shown beside the review, with click-to-highlight | ✅ |
| F2 | Extraction of deliverables, features, dates, budget, responsibilities (only where stated) | ✅ |
| F3 | Confirmed / Unclear / Missing labels with the client’s exact words | ✅ |
| F4 | Vague-word flags, English and common Hinglish (“jaldi”, “sasta”, “simple sa”) | ✅ |
| F5 | Editable brief + deliverables checklist, “To be confirmed” fields | ✅ |
| F6 | Top 5 ranked questions (more on tap), example answers, copy as a message | ✅ |
| F7 | Copy, Markdown download, print / save as PDF | ✅ |
| F8 | Clash check (tight budget vs rush deadline or many features) | ✅ |
| ① | **Quote Verification Guard**: nothing is Confirmed unless its quote is found in the request. Visible in the *How we checked this* panel, with a live “try to fool it” tester | ✅ |
| ② | **Decision Coverage Map**: 12-point website checklist decides what’s Missing | ✅ |
| ③ | **Client-Reply Round Trip** (simple version): paste the client’s answer, answers are quote-checked against the reply, brief updates, *What changed* view | ✅ ahead of plan (polish in Round 3) |
| — | Rule-only fallback when the AI is unavailable | ✅ |
| — | Deliverable rule: if the AI forgets “website”/“app”, our rule adds it | ✅ |
| — | Very short deadlines (“within 4 hours”, “by tomorrow”) flagged and asked about | ✅ from user testing |
| — | Business-type questions for food, clinics/hospitals and shops/brands | ✅ from user testing |
| — | Wording adapts for app projects (“the app”, “screens”, “users”) | ✅ from user testing |

## How it works (short version)

```
Request → clean + split sentences → rule checks (vague words, dates, money)
        → AI step (Gemini suggests items + exact quotes as JSON, validated with Zod)
        → Quote check ① (is every quote really in the request? does the item add facts?)
        → Clash check → Checklist ② (which of 12 decisions are open?)
        → Questions (templates, ranked) → Brief (template, Confirmed items only)
```

The AI only **suggests**. Our own code **checks** every suggestion and **writes** the brief and questions. Full details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Run it locally

Requires Node.js 20 or newer.

```bash
npm install
cp .env.example .env.local     # then paste your Gemini key into .env.local
npm run dev                    # http://localhost:3000
```

Without a key the app still works in **rule-only mode** (vague words, dates, amounts, checklist), and shows a “Limited analysis” notice.

```bash
npm test        # 37 unit tests, including real Gemini output replayed through our checks for the engine and the reply round trip
npm run eval    # runs the 4 samples + 3 real tester requests; fails if any Confirmed item lacks a verified quote
npm run build   # production build
```

All four checks (type check, tests, evaluation, build) run automatically on every push with GitHub Actions; see the CI badge at the top.

## Deploy (Vercel)

1. Import this GitHub repository at [vercel.com/new](https://vercel.com/new).
2. In **Settings → Environment Variables**, add `GEMINI_API_KEY` (from [Google AI Studio](https://aistudio.google.com/apikey)).
3. Deploy, then put the link at the top of this README.

## APIs, models, libraries and services used

| Type | What | Used for |
|---|---|---|
| AI model | **Google Gemini API**, `gemini-3.5-flash-lite` (fallback `gemini-3.8-flash`), free tier | Suggesting items, labels and exact quotes (structured JSON output) |
| Framework | Next.js 16 (React 19) + TypeScript | Website and API routes in one project |
| Styling | Tailwind CSS 4 | Layout and design |
| Validation | Zod 4 | Checking the AI’s JSON before we use it |
| Testing | Vitest | Unit tests for the engine |
| Dev tool | tsx | Running the evaluation script |
| Hosting | Vercel | Deployment |
| Datasets | None external. `src/lib/samples.ts`: 4 sample requests **written by our team**. `fixtures/requests.json`: the 3 real requests typed by our user-testing participants (no personal details). `fixtures/live-gemini-bakery.json`: real Gemini output recorded from our live site. | Demo buttons, tests and the evaluation script |
| Templates | None. The project was set up by hand (no starter template or boilerplate). | — |

Our own data (written by us): the vague-word list (`src/lib/rules.ts`), the 12-point website checklist (`src/lib/checklist.ts`), the business-type questions (`src/lib/business.ts`) and the service-name list (`src/lib/verify.ts`).

## Privacy, security and human oversight

- **No accounts, no database.** The request is processed in memory and never stored or logged by BriefReady. Drafts stay in the user’s browser (`localStorage`); *New request* clears them.
- **Gemini free tier:** Google may use submitted text to improve its products. The app says this on screen and asks users to remove names and phone numbers first.
- **API key** stays on the server (environment variable) and never reaches the browser. `/api/health` only reports whether a key is set.
- **Prompt injection:** the request is sent as clearly marked data; the output must match a strict schema; and the quote check rejects anything not really in the text (tested).
- **Limits:** 5,000 characters per request; basic per-IP rate limit (20 per 10 minutes, per server instance).
- **Human in charge:** everything is marked *Draft*, every label and field is editable, user changes are tagged, and the app never sends anything to the client.
- **Accessibility:** labels use symbols and words (✓ ? ○), not just colour; keyboard-usable controls; works on phones.

## Known limitations

- A found quote proves the words exist in the request, **not** that the label is right. That’s why the user can change everything.
- The checklist is built for **website** projects. App projects get adapted wording and a warning; a separate app checklist comes later.
- Business-type questions cover three kinds of business so far (food, clinics/hospitals, shops/brands).
- On Gemini’s free tier the main model is sometimes busy. The app then uses the fallback model, and if both are busy it runs in rule-only mode and says so.
- Hinglish support is limited to common vague words; full Hindi/Gujarati comes later.
- The rate limit is per server instance (good enough for a demo, not a strict global limit).

## Disclosures

- All code was written during the official build window.
- **AI assistance:** we used an AI coding assistant (Claude, by Anthropic) to help write, test and review significant parts of the code and documentation, and to edit the demo video. We read, tested and are responsible for all of it, and can explain any part.
- The product itself uses the Google Gemini API, as listed above.
