# Team contributions

> Before submitting, check that this matches what each of you **actually** did, and edit it if not. Judges can ask either of us to explain or demonstrate any part (Rule 16), and the commit history should back this up.

## Dhruvil Shah (team lead): engine, backend and reliability

- Shared JSON format (`src/lib/types.ts`)
- AI step: prompt, Gemini call, schema, retries and fallback (`src/lib/ai.ts`)
- Rule checks: vague words incl. Hinglish, dates, money (`src/lib/rules.ts`)
- **Improvement ①** Quote Verification Guard (`src/lib/verify.ts`)
- **Improvement ②** Decision Coverage Map, clash check, question ranking (`src/lib/checklist.ts`, `coverage.ts`, `questions.ts`)
- Pipeline and brief template (`src/lib/analyze.ts`, `brief.ts`), API routes, rate limit
- Unit tests and evaluation script; deployment

## Hetavi Desai: frontend, design and user testing

- Paste screen, samples, privacy note (`src/app/page.tsx`)
- Highlighted original request with click-to-link (`src/components/RequestView.tsx`)
- Review tab: item cards, label editing, add-your-own item, checklist view (`src/components/ReviewTab.tsx`)
- Brief tab and checklist, copy / Markdown / print (`src/components/BriefTab.tsx`)
- Questions tab: top 5, show more, reorder, edit, copy as message (`src/components/QuestionsTab.tsx`)
- Visual design, mobile layout, accessibility
- User testing sessions and write-up (`docs/USER_TESTING.md`)

## Together

- Freelancer survey and sample requests
- Website checklist and vague-word list
- Code reviews, documentation, demo

## AI assistance

We used an AI coding assistant (Claude, by Anthropic) to help write and review significant parts of the code and documentation. Each of us reviewed, tested and understands the parts listed under our name.
