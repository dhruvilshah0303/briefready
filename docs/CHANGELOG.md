# What changed after Round 2

Round 3 was about finishing the product: delivering the three improvements we committed to, closing the loose ends we declared in Round 2, and making it hold up for someone using it alone.

## The three improvements we named in Round 2: all delivered

### 1. Client-Reply Round Trip v2: changes, conflicts, history and undo
**Committed in Round 2:** a reply can change or contradict something already confirmed; our code compares dates, amounts, page lists and services; “Changed” or “Conflict” with both quotes side by side; the user chooses; per-decision history; highlighted answered words; undo a reply.

**Delivered:**
- Replies are no longer limited to open decisions: every answer is kept and compared with what was agreed before.
- Deadlines, budgets and pages are compared **by value** in code (`src/lib/facts.ts`): “15 January” = “15th Jan”, “₹20,000” = “20k”, page names as a set.
- A deliberate change (“postpone”, “instead”, “move it to”, “can go up to”…) is applied and marked **Changed**, with a “Use this instead” button to keep the earlier answer.
- A different value without such words is a **Conflict**: both quotes side by side, ⚠ on the checklist and the Review tab, the brief row shows both and waits, and the first question asks the client which one stands.
- **History by decision** (request → reply 1 → reply 2), **answered words highlighted** in each reply, **undo any reply** (the thread is replayed, so undo is exact), duplicate replies refused, 3 sample replies so anyone can try it without a real client.
- **Honest note on test data:** we committed to tests “built from real reply threads”. We didn’t collect new real reply threads in Round 3, so the tests use reply threads written by our team in the style of our testers’ messages (`tests/thread.test.ts`, `e2e/round3.spec.ts`).
- **Services:** we committed to comparing services too. Services are added when a reply mentions a new one, and in the final pass we added **Removed**: “we don’t need home delivery any more” turns the earlier item into “Not needed: Home delivery” (reversible). Two different descriptions of the same service are still not compared; this is stated in the README limitations. App platforms are now compared by value as well.

### 2. Checklists for each project type, and more business types
**Committed:** detect website / mobile app / online store / booking system (AI suggests, code confirms from the client’s words); a checklist per type; business-type questions from 3 to about 8; the user can switch the type and everything recalculates.

**Delivered:**
- Project type chosen by code from the client’s words; the AI’s guess only breaks ties (tested: it can never decide alone). The deciding words are shown on screen.
- Four checklists from 23 decisions (website 12, app 15, store 15, booking 15), with wording per type (“Screens”, “Publishing and server”, “Payments and GST invoices”…).
- A type dropdown: switching recalculates the checklist, questions and brief instantly, and nothing confirmed is lost.
- 8 kinds of business: food, clinics/hospitals, shops/brands, coaching/education, real estate, salons and beauty, events and photography, local services.
- New rule checks for these types: app platforms (“Android and iOS”) and page lists (“Pages: Home, Menu and Contact”) are read without the AI.

### 3. Privacy Shield: personal details removed before anything leaves the browser
**Committed:** find phone numbers, emails, UPI IDs, GST numbers, PIN codes, addresses and names in the browser; replace them with placeholders; the AI only sees placeholders; the real details shown back on screen; the quote check keeps working; the user can un-hide anything.

**What it misses (we committed to report this):** a name standing alone with no intro word or action (“Rahul and I discussed it”) or written in lower case, business names (by design: they’re not personal), and addresses written without a keyword such as “address”, “shop no.” or “flat”. In the final pass we fixed names before an action (“Rahul will approve”), names after a relation (“my nephew Rohan”) and phone numbers written with dots. The preview shows exactly what will be sent, so the user can catch the rest.

**Delivered:** all of the above, plus Aadhaar and PAN numbers, a “See exactly what will be sent” preview, replies masked with the same table, questions sent with a reply masked too, a last check that refuses to send if any detail is still present, and an end-to-end test that reads the network traffic.

## Loose ends from Round 2, now closed

| Declared in Round 2 | Now |
|---|---|
| A garbled AI quote could appear in a question | Fixed: questions quote only verified words |
| Generic titles (“Required pages”) could hide values in the brief | Fixed |
| The checklist was built for websites only; apps got a warning | Four project-type checklists |
| Business-type questions covered only 3 kinds of business | 8 kinds |
| Replies only updated open decisions; no undo; answered words not highlighted | Round Trip v2 |
| Users had to remove names and phone numbers by hand | Privacy Shield |
| No “undo reply” | Done |

## Made to hold up without us

- Clear messages for offline, slow network (45 s), rate limit, server errors and unexpected answers; the text is never lost and the button says “Try again”.
- Double clicks and Ctrl+Enter send one request; duplicate replies are refused; empty input can’t be sent.
- Drafts are versioned; a broken saved draft is detected and the app starts fresh with a notice; a refresh keeps replies and choices.
- Inline “Sure?” confirmations instead of browser pop-ups (which can be blocked or missed).
- Server routes catch unexpected errors and answer with a clear JSON message.
- Honest notices when a request has no words at all (only numbers), or is mostly in Gujarati or Hindi script, which our own checks can’t read yet (found in a final review with odd inputs: Gujarati, Hindi, numbers only, HTML tags, 5,000 characters, a link, one word, a reply of only “ok”; none crashed).

## Easier to use without a walkthrough

- “No sign-up and no demo account needed” on the first screen; 6 samples (including a store with contact details and an app) and 3 sample replies.
- Numbered step tabs (1 Review → 2 Brief → 3 Questions → 4 Client reply) and a “next step” hint under each.
- Decision chips are clickable and jump to their item; highlighted phrases work with the keyboard.
- Loading steps show what is happening, including the Privacy Shield.

## Accessibility

- Darkened the orange accent and the grey text so all text meets WCAG AA contrast (at least 4.5:1).
- An automated **axe-core** check runs on every main screen in CI.

## Found in live checks after deployment, fixed the same day

- Gym members who “book classes” got coaching questions → “classes” alone no longer means a coaching business.
- The clash question quoted a vague word (“somehow”) as a feature, and stayed after the client gave a budget → it quotes only confirmed features and disappears once a budget is given; a conflict question now comes first.
- The booking-system payment question mentioned GST invoices → its own wording.

## Testing added

- Unit tests: 38 → **142** (new files for each improvement, for share links and drafts, and for the Gemini and network calls), covering 94% of the lines in `src/lib`.
- **26 end-to-end tests** in a real browser (including an accessibility check), now part of CI.
- A linter (Biome, with accessibility rules) and a coverage report in CI.
- Evaluation: 7 → **9** requests.

## Final pass after a self-review against the marking scheme

We rated our own submission as a judge would and fixed what we could:

- **Round Trip v2, wider:** app platforms are now compared by value (“only Android for now” is a change from “Android and iOS”); a reply that drops something (“we don’t need home delivery any more”) turns the item into “Not needed: Home delivery”, quoting the client, shown as **Removed** and reversible.
- **Privacy Shield, fewer misses:** names before an action (“Rahul will approve”, “Priya handles payments”), after a relation (“my nephew Rohan”) and phone numbers with dots are now hidden; 12 everyday sentences (“Admin will approve orders”, “Our designer will send the logo”) are tested to stay untouched.
- **Share link:** a read-only copy of the brief and its open questions, with nothing stored on a server.
- **Code quality:** linter with accessibility rules in CI (every finding fixed or explained in the code, including keyboard access to items), coverage report, tests for the Gemini call and network errors, main screen split into smaller files.
- **Reliability:** the page warms the analysis routes up on load; the rate limit can be raised for tests only.
- **Licence:** MIT.

## Changed after Round 3 user testing (session 1, a freelance web developer, 17 Dec 2026)

Rating 4/5, would use it. Every suggestion acted on the same day (details in [USER_TESTING.md](USER_TESTING.md)): clearer ↻ Changed / ⚠ Conflict / − Removed cards with one-line meanings; a key for the decision checklist; the question-editing tools pointed out; Copy brief and share link moved to the top of the Brief tab; a “what happens to my text” explanation before pasting; “Undo this reply” next to “What changed”.

## Changed after Round 3 user testing (session 2, a freelance UI/UX designer, 17 Dec 2026)

Rating 4/5, would use it. Examples beside ↻ Changed / ⚠ Conflict / − Removed; **+ Add your own question**; Copy questions moved to the top; **Save as PDF** with a title, the date and the open questions; a full **How BriefReady handles your data** page (also checked by axe).
