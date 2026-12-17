# Team contributions

> This is what each of us actually did. Most commits are pushed from Dhruvil’s account; Hetavi’s Round 2 work is in her own commits (`101b2d1`, `fb0f46f`) and as co-author on `8fb0d4e`. Judges can ask either of us to explain any part (Rule 16).

## Dhruvil Shah (team lead): most of the build

- Shared JSON format (`src/lib/types.ts`)
- AI step: prompt, Gemini call, schema, retries and fallback (`src/lib/ai.ts`)
- Rule checks: vague words incl. Hinglish, dates, money, very short deadlines (`src/lib/rules.ts`)
- **Improvement ①** Quote Verification Guard (`src/lib/verify.ts`)
- **Improvement ②** Decision Coverage Map, clash check, question ranking (`src/lib/checklist.ts`, `coverage.ts`, `questions.ts`)
- **Improvement ③** reply analysis (`src/lib/reply.ts`, `src/app/api/reply/route.ts`)
- Pipeline and brief template (`src/lib/analyze.ts`, `brief.ts`), API routes, rate limit
- Main screens: paste screen, highlighted request, Review, Brief, Questions and Client reply tabs, *How we checked this* panel and “try to fool it” tester (`src/app/page.tsx`, `src/components/`)
- GitHub Actions CI, unit tests, evaluation script, deployment on Vercel
- Fixes after each user-testing session, and the docs (README, architecture, progress, user-testing write-up)

## Hetavi Desai: usability pass and user-testing evidence

- **Usability pass** (her commit `fb0f46f`): “How it works” steps and loading progress (`HowItWorks.tsx`, `LoadingSteps.tsx`), review list grouped by label with Missing collapsed (`ReviewTab.tsx`), Ctrl+Enter shortcut and focus moved to results (`page.tsx`), skip link and theme colour (`layout.tsx`), reduced-motion support (`globals.css`), app icon (`icon.svg`) and 404 page (`not-found.tsx`)
- **User-testing evidence:** the screenshots from all three test sessions (`docs/user-testing/`), co-author on the commit that applied the testers’ feedback (`8fb0d4e`)

## Round 3

- **Dhruvil Shah:** built the three Round 3 improvements (Client-Reply Round Trip v2, project-type checklists and business types, Privacy Shield), the reliability and usability work, the end-to-end tests and CI, and wrote the documentation and the final PDF.
- **Hetavi Desai:** tested the Round 3 features, ran the Round 3 user-test session with a freelance web developer (17 Dec 2026), and reviewed the documentation and the final PDF.

## Planned vs actual

In our Round 1 plan, Hetavi was going to build most of the frontend and run user testing with freelancers. In practice Dhruvil built most of the app, including the main screens, and Hetavi did the usability pass and the user-testing screenshots. We also planned a freelancer survey; we didn’t run it, so there are no survey results in this submission. Testing was done with 3 small business owners (the client side) in Round 2, and with one freelance web developer in Round 3.

## AI assistance

We used an AI coding assistant (Claude, by Anthropic) to help write and review significant parts of the code and documentation. Each of us reviewed, tested and understands the parts listed under our name.
