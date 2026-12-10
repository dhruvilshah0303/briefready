# Team contributions

> Before submitting, check that this matches what each of you **actually** did, and edit it if not. Judges can ask either of us to explain or demonstrate any part (Rule 16), and the commit history should back this up.

## Dhruvil Shah (team lead): engine, backend and reliability

- Shared JSON format (`src/lib/types.ts`)
- AI step: prompt, Gemini call, schema, retries and fallback (`src/lib/ai.ts`)
- Rule checks: vague words incl. Hinglish, dates, money (`src/lib/rules.ts`)
- **Improvement ①** Quote Verification Guard (`src/lib/verify.ts`)
- **Improvement ②** Decision Coverage Map, clash check, question ranking (`src/lib/checklist.ts`, `coverage.ts`, `questions.ts`)
- Pipeline and brief template (`src/lib/analyze.ts`, `brief.ts`), API routes, rate limit
- **Improvement ③** reply analysis (`src/lib/reply.ts`, `src/app/api/reply/route.ts`)
- GitHub Actions CI (`.github/workflows/ci.yml`)
- Unit tests and evaluation script; deployment

## Hetavi Desai: frontend, design and user testing

- Paste screen, samples, privacy note (`src/app/page.tsx`)
- Highlighted original request with click-to-link (`src/components/RequestView.tsx`)
- Review tab: item cards, label editing, add-your-own item, checklist view (`src/components/ReviewTab.tsx`)
- Brief tab and checklist, copy / Markdown / print (`src/components/BriefTab.tsx`)
- Questions tab: top 5, show more, reorder, edit, copy as message (`src/components/QuestionsTab.tsx`)
- *How we checked this* panel and “try to fool it” tester (`src/components/ChecksPanel.tsx`)
- Client reply tab and *What changed* view (`src/components/ReplyTab.tsx`)
- Usability pass: “How it works” steps and loading progress (`HowItWorks.tsx`, `LoadingSteps.tsx`), review list grouped by label with Missing collapsed, Ctrl+Enter shortcut, focus moved to results, skip link, reduced-motion support, scrollable tabs on phones, app icon, 404 page
- Visual design, mobile layout, accessibility
- User testing sessions and write-up (`docs/USER_TESTING.md`)

## Together

- Freelancer survey and sample requests
- Website checklist and vague-word list
- Code reviews, documentation, demo

## AI assistance

We used an AI coding assistant (Claude, by Anthropic) to help write and review significant parts of the code and documentation. Each of us reviewed, tested and understands the parts listed under our name.
