# Progress against our Round 1 plan

## Build schedule (from the plan)

| Phase | Planned | Status |
|---|---|---|
| B1 | Setup + first deploy | ✅ Live at https://briefready-dusky-six.vercel.app/ |
| B2 | AI step + Quote Verification Guard ① | ✅ `src/lib/ai.ts`, `src/lib/verify.ts` |
| B3 | Review screen + editing | ✅ Split view, click-to-highlight, change label, edit, delete, add own item |
| B4 | Brief, questions, export | ✅ Editable brief, checklist, top 5 questions, copy / Markdown / print |
| B5 | Decision Coverage Map ② + ranking | ✅ `src/lib/checklist.ts`, `src/lib/coverage.ts`, `src/lib/questions.ts` |
| B6 | Testing + user feedback | ✅ 20 unit tests + evaluation script. User testing: see `USER_TESTING.md` |

## Cut line check

| Must have | Status |
|---|---|
| F1–F8 core features | ✅ all built |
| Quote check ① | ✅ |
| Live link | ✅ https://briefready-dusky-six.vercel.app/ |

| Should have | Status |
|---|---|
| Checklist ② | ✅ (ahead of schedule) |
| Round Trip ③ (simple version) | Round 3, as planned |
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

## Next (Round 3)

- Improvement ③: Client-Reply Round Trip (paste the reply → items become Confirmed with “source: client reply”).
- Fixes from user testing.
- Re-run evaluation on real anonymised requests from our survey and report every miss.
