# User testing

> **Status:** test plan ready. Fill in the results table with **real** sessions before submitting. Don’t add made-up feedback.

## Who

3–5 people who have done paid freelance work (web, app or design), for example seniors or classmates at CHARUSAT.

## Session (about 10 minutes each)

1. Give them the live link and the **Bakery website** sample (or a real request they received, with names removed).
2. Ask them to: (a) find what the client actually confirmed, (b) fix one label they disagree with, (c) copy the questions they would send.
3. Don’t help unless they’re stuck for more than a minute. Note where they hesitate.
4. Ask the feedback questions below.

## Feedback questions

1. On a scale of 1–5, how easy was it to see what the client actually confirmed?
2. Was any label wrong? Which one, and why?
3. Would you send these questions to a real client? What would you change?
4. What confused you?
5. Would you use this before quoting a project? (Yes / Maybe / No)

## Results

| # | Who (role, experience) | Task done? | Ease (1–5) | Wrong labels found | Would use? | Main comment | What we changed |
|---|---|---|---|---|---|---|---|
| 1 | _(fill in: role, experience)_ | Pasted their own request: a food delivery app for a cloud kitchen | _(fill in)_ | 3 problems (see session 1 notes) | _(fill in)_ | _(fill in: their words)_ | 4 fixes, commit “Fix issues from first client test” |
| 2 | | | | | | | |
| 3 | | | | | | | |

## Session notes

### Session 1: client test on the live site (10 Dec 2026)

**Request they typed:** “i want to create a fully functional food delivery app within 4 hours for my cloud kitchen”

**What went wrong (seen in their screenshots):**
1. Gemini confirmed the deadline as “Within four hours”. Our quote check moved it to Unclear, but for the wrong reason: it thought “four” was a detail the client didn’t write, because the client wrote “4”.
2. A 4-hour deadline for a full app was treated like a normal date. The question asked “What exact date does the site need to be live?” instead of pointing out it is far too little time.
3. “Fully functional” wasn’t flagged as vague, so nobody asked what “working” means.
4. It was an app, but questions and Missing items talked about “the site”, “pages” and “visitors”. The warning also said “a app”. The Questions tab said (5) while 8 questions existed.

**What we changed:**
- Number words and digits now count as the same fact (“four” = “4”).
- Very short timelines (any number of hours, “by tomorrow”, “in 2 days”) are flagged as Unclear, with the question: “That is very little time. What must be ready by then (a first demo, or the full app), and by what date do you need everything?” Delivery times like “food delivered within 2 hours” and “opening hours” are not flagged.
- Added “fully functional”, “full-fledged”, “end-to-end”, “production ready” and similar to the vague-word list.
- For app projects, questions say “the app”, “screens” and “users”. Fixed “a app” and the question count.
- This exact request is now a test (AI mode and rule-only mode).

## Summary

_Write 3–4 lines after testing: what worked, what didn’t, what you fixed._
