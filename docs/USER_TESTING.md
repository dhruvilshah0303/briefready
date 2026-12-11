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
| 1 | _(fill in: role, experience)_ | Pasted their own request: a food delivery app for a cloud kitchen | _(fill in)_ | 4 problems (see session 1 notes) | _(fill in)_ | _(fill in: their words)_ | 4 fixes, commit “Fix issues from first client test” |
| 2 | _(fill in: role, experience)_ | Pasted their own request: a hospital website | _(fill in)_ | 1 problem, 1 rough edge (see session 2 notes) | _(fill in)_ | _(fill in: their words)_ | 2 fixes, commit “Fix issues from second client test” |
| 3 | _(fill in: role, experience)_ | Pasted their own request (clothing brand website), then a client reply with the pages | _(fill in)_ | 2 problems (see session 3 notes) | _(fill in)_ | _(fill in: their words)_ | 2 fixes, commit “Fix issues from third client test” |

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

### Session 2: client test on the live site (11 Dec 2026)

**Request they typed:** “We need an website for our multispeciality hospital before 15th december including doctos name, beds availability, etc”

**What worked (seen in their screenshots):** Gemini’s 3 suggestions all passed the quote check, including the misspelt “doctos name”. The deadline “before 15th december” was confirmed, “etc” was flagged as vague, and the brief only filled in confirmed fields.

**What went wrong:**
1. Features showed as ✓ settled because doctors’ names and beds availability were confirmed, even though “etc” means the list isn’t finished. So no question asked what else the site should show.
2. “Hospital website” appeared as the client/goal and “Website” as the deliverable, which looked like the same item twice.

**What we changed:**
- A decision with confirmed items *and* an open vague item from the request is now “? unclear”, not settled. It becomes settled once the client replies or the user confirms it. The new question: “You listed “doctos name”, “beds availability” and then “etc”. What else should the site show or let people do? A full list helps us quote correctly.” The brief still keeps what was confirmed.
- The AI is now told that the goal names the client or business (“Multispeciality hospital”), and the thing to build goes in a separate deliverable item.
- This request is now a test.

### Session 3: client test on the live site (11 Dec 2026)

**Request they typed:** “i need a website for my clothing brand named MAX , budget is of 10000, deadline is 20 december”
**Client reply they pasted:** “Pages: HOME,Menu, Contact Details”

**What worked (seen in their screenshots):** all 4 of Gemini’s suggestions passed the quote check. Budget and deadline were confirmed. The client reply moved Pages from missing to settled, and the “What changed” box showed it with the client’s words.

**What went wrong:**
1. The brief said “Budget: Budget amount” and “Deadline: Deadline date”. Gemini gave generic titles, so the brief hid the actual values (10000, 20 December).
2. Our rule-only check read “clothing brand” as a design topic. It didn’t show here because Gemini was working, but it would have when Gemini is busy.

**What we changed:**
- A Confirmed budget, deadline or page item must show the real value. If the AI’s title is generic, we use the value from its quote, so the brief now reads “Budget: 10000” and “Deadline: 20 December”. A plain number after “budget” (“budget is of 10000”) is now recognised as an amount.
- “Brand” alone no longer counts as a design topic (“brand colours” and “branding” still do).
- This request is now a test.

## Summary

All 3 testers got a brief and a question list from their own real request, and every Confirmed item passed the quote check. Each session also exposed a weakness: very short deadlines and number words (session 1), open lists ending in “etc” (session 2), and generic AI titles hiding values in the brief (session 3). We fixed each one the same day and added the request as a test. _(Add the testers’ own feedback here once rows 1–3 are filled in.)_
