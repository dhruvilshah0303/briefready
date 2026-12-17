# User testing

> **Status:** 4 real sessions done: 3 in Round 2 (10–11 Dec 2026) with small business owners, and 2 in Round 3 (17 Dec 2026) with freelancers (a web developer and a UI/UX designer). Feedback below is as written down during each session.

## Who

**Planned:** 3–5 people who have done paid freelance work.
**Actually tested:** 3 small business owners, the *client* side: the people who write these vague requests. They typed a real request for their own business and, in session 3, a client reply. In Round 3 we added a session with a freelancer, the main user (see the end of this page).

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
| 1 | Runs a small cloud kitchen; manages orders, some small business projects | Pasted their own request: a food delivery app for a cloud kitchen | 4/5 | 4 problems (see session 1 notes) | Yes | “It saves time by putting everything in one place. I’d like to see a little more clarity around order management and delivery features.” | 4 fixes, commit “Fix issues from first client test” |
| 2 | Hospital administrative work; basic idea of hospital websites and services | Pasted their own request: a hospital website | 4/5 | 1 problem, 1 rough edge (see session 2 notes) | Maybe | “I found it quite useful, especially for understanding what is included in a project. The interface could be a little more straightforward, but overall it’s a good concept.” | 2 fixes, commit “Fix issues from client tests 2 and 3” |
| 3 | Small clothing business; handles products, customers and online selling | Pasted their own request (clothing brand website), then a client reply with the pages | 5/5 | 2 problems (see session 3 notes) | Yes | “I liked that it doesn’t make things unnecessarily complicated. It gives a clear idea of what needs to be done before starting.” | 2 fixes, commit “Fix issues from client tests 2 and 3” |

## Session notes

### Session 1: client test on the live site (10 Dec 2026)

**Request they typed:** “i want to create a fully functional food delivery app within 4 hours for my cloud kitchen”

Screenshots (before our fixes): [review](user-testing/session1-cloud-kitchen-review.png) · [questions](user-testing/session1-cloud-kitchen-questions.png)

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

Screenshots (before our fixes): [review](user-testing/session2-hospital-review.png) · [questions](user-testing/session2-hospital-questions.png)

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

Screenshots (before our fixes): [review](user-testing/session3-clothing-review.png) · [brief](user-testing/session3-clothing-brief.png) · [client reply](user-testing/session3-clothing-reply.png)

**What worked (seen in their screenshots):** all 4 of Gemini’s suggestions passed the quote check. Budget and deadline were confirmed. The client reply moved Pages from missing to settled, and the “What changed” box showed it with the client’s words.

**What went wrong:**
1. The brief said “Budget: Budget amount” and “Deadline: Deadline date”. Gemini gave generic titles, so the brief hid the actual values (10000, 20 December).
2. Our rule-only check read “clothing brand” as a design topic. It didn’t show here because Gemini was working, but it would have when Gemini is busy.

**What we changed:**
- A Confirmed budget, deadline or page item must show the real value. If the AI’s title is generic, we use the value from its quote, so the brief now reads “Budget: 10000” and “Deadline: 20 December”. A plain number after “budget” (“budget is of 10000”) is now recognised as an amount.
- “Brand” alone no longer counts as a design topic (“brand colours” and “branding” still do).
- This request is now a test.

## Summary

All 3 testers got a brief and a question list from their own real request, and every Confirmed item passed the quote check. Each session also exposed a weakness: very short deadlines and number words (session 1), open lists ending in “etc” (session 2), and generic AI titles hiding values in the brief (session 3). We fixed each one the same day and added the request as a test.

**What the testers said:** ease scores were 4, 4 and 5 out of 5; two would use it, one maybe. All three said it helps to see everything in one place before starting. The same request came from all three: **questions specific to their business** (order management and delivery for the cloud kitchen; patient registration and appointment booking for the hospital; sizes, stock and orders for the clothing brand). One tester was unsure which features were final and which were only suggestions, and one found the interface could be more straightforward.

**What we changed from their feedback:**
- *“Unsure which features were finalized and which were just suggestions”* (tester 1): the Review tab now says, above the list, that only ✓ Confirmed items are the client’s own words and everything Unclear or Missing still needs an answer.
- *“The interface could be a little more straightforward”* (tester 2): on phones, the “How we checked this” panel now starts folded, so the results come first.

- *More questions specific to my business* (all three testers): when a request mentions a food business, a clinic or hospital, or a shop or brand, BriefReady now adds up to two questions for that kind of business, marked with a small label. For example: “How should orders reach you: on the app itself, on WhatsApp, or through Swiggy/Zomato? And who handles delivery?”, “Should patients book appointments or register online, or only see information and call you?”, “Do your products come in sizes or colours, and should stock update automatically when something sells?” They are our own templates, not AI output, and disappear once the client has answered them.

## Round 3 sessions

The Round 3 features (Privacy Shield, Round Trip v2, project-type checklists, share link) are tested with the plan in [USER_TEST_GUIDE.md](USER_TEST_GUIDE.md): 2–3 new people, including at least one freelancer. Results are added here only after each session has happened.

### Round 3 session 1: freelance web developer (1–2 years), 17 Dec 2026, in person, laptop

Run by Hetavi with the [session guide](USER_TEST_GUIDE.md) on the live site. Not a team member and not one of the Round 2 testers. Answers as written down during the session.

| Task | Result | Notes |
|---|---|---|
| 1 Analyse a client message (saree store sample) | Worked | Easily identified the confirmed requirements and the missing details |
| 2 Privacy Shield | Worked | Understood that personal details are not sent to the AI; the privacy explanation was reassuring |
| 3 Prepare questions | Worked | Questions were relevant and easy to copy |
| 4 Add client replies (change, then different budget) | Worked, slight confusion | Slightly confused between **Changed** and **Conflict** |
| 5 Undo a reply | Worked | Useful, but could be more visible |
| 6 Share the brief | Worked | Used **Copy brief**: convenient for sharing with a designer |

**Rating: 4/5.** *“Clients usually explain their requirements through random WhatsApp messages. This tool makes it easier to understand exactly what they want before starting development.”*
**Would use it for a real client message: yes.** *“Especially when a client gives incomplete requirements. I would use it before preparing a quotation so that there is less confusion later.”*
**Most confusing:** *“Initially, I was a little confused between Changed and Conflict when adding the client's replies. A small explanation or example would make it easier to understand.”*
**Most useful:** *“Separating confirmed requirements from missing information. The suggested questions are also helpful because I don't have to think of everything myself.”*
**Felt safe pasting a real client message:** *“Mostly yes. The Privacy Shield is a good feature because client information can be sensitive. I would still like a clear explanation of exactly what information is processed and what stays in the browser.”*

**Their suggestions, and what we changed the same day:**

| Suggestion | What we changed |
|---|---|
| Make Changed and Conflict more visually distinct | Cards now have their own symbol and colour (↻ Changed in teal, ⚠ Conflict in orange, − Removed) and one line saying what each means; the Client reply tab explains all three before the first reply |
| Simple explanations beside technical terms | The decision checklist now has a one-line key (settled / unclear / missing / conflict) |
| Allow editing generated questions before copying | This already existed (Edit, ↑ ↓, Remove on each question) but wasn’t noticed, so the Questions tab now says so in bold at the top |
| Make Copy Brief more noticeable | Copy brief, share link, download and print moved to the top of the Brief tab, with a line on when to use which |
| A clear privacy explanation before pasting | The first screen has “Is it safe to paste a real client message?”: what stays in the browser, what is sent for analysis, and what is stored (nothing by us) |
| (Task 5) Undo could be more visible | “↶ Undo this reply” now sits next to “What changed after reply N”, as well as under each reply |

Each change is covered by an end-to-end test (“Changes from Round 3 user testing (session 1)”).

### Round 3 session 2: freelance UI/UX designer (about 1 year), 17 Dec 2026, laptop

A different person from session 1, using the same [session guide](USER_TEST_GUIDE.md) on the live site (the version before the session 1 changes were deployed). Answers as written down during the session.

| Task | Result | Notes |
|---|---|---|
| 1 Analyse a client message | Worked | Helped identify the client’s main requirements and unclear points |
| 2 Privacy Shield | Worked | Understood the privacy information and found it reassuring |
| 3 Prepare questions | Worked | Useful, but a few could be more specific |
| 4 Add client replies | **Needed slight help** | Understanding the difference between Changed and Conflict took some time |
| 5 Undo a reply | Worked | Helpful, though it could be easier to locate |
| 6 Share the brief | Worked | Copying the brief was simple and saved time |

**Rating: 4/5.** *“Clients sometimes have an idea in mind but cannot explain it properly. This tool helps organise their thoughts and gives us a better understanding before starting the actual work.”*
**Would use it for a real client message: yes.** *“I would definitely consider using it, especially for new clients. It could help avoid misunderstandings and save time during the initial discussion.”*
**Most confusing:** *“The Changed and Conflict section was slightly confusing. I think adding a small example or tooltip explaining both terms would make the experience smoother.”*
**Most useful:** *“The way BriefReady converts an unorganised client message into a structured brief. The missing information section is particularly helpful because it highlights what still needs to be discussed.”*
**Felt safe pasting a real client message:** *“Yes, to some extent. The Privacy Shield makes the tool feel more trustworthy. However, I would prefer to know exactly how client information is handled before using it for confidential projects.”*

**Their suggestions, and what we changed the same day:**

| Suggestion | What we changed |
|---|---|
| Add examples to explain Changed and Conflict | The Client reply tab now shows a small card for each of ↻ Changed, ⚠ Conflict and − Removed, each with a real example (“let’s make it 15 February instead” vs a plain “budget is ₹18,000”) |
| Improve the visibility of important buttons | “Copy questions as a message” moved to the top of the Questions tab (like Copy brief on the Brief tab after session 1) |
| Allow users to customise the suggested questions | Editing, reordering and removing already existed; now there is also **+ Add your own question**, tagged “Added by you” and included in the copied message |
| Download the final brief as a PDF | The button is now called **Save as PDF**; the saved PDF has a title, the date and the open questions, without buttons or the side panel |
| More detailed privacy and data-handling information | A new page, **How BriefReady handles your data** (linked before pasting and in the footer): what the Shield hides and can miss, what our server, Google’s Gemini and your browser each receive and keep, share links, and tips for confidential projects |
| (Task 3) A few questions could be more specific | Noted for the roadmap; the business-type questions are the first step |

**What both Round 3 sessions agree on:** both freelancers rated it 4/5 and would use it on real client messages; both found separating confirmed from missing the most useful part; both were confused at first by Changed vs Conflict and wanted to know exactly how client data is handled. Those two points got the most changes.

Each change is covered by an end-to-end test (“Changes from Round 3 user testing (session 2)”).
