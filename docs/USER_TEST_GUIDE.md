# Round 3 user test: session guide

How we test the Round 3 features with real people. One session takes about 15 minutes. Results go into [USER_TESTING.md](USER_TESTING.md) **only after a session has really happened**, in the participant’s own words.

## Who to invite (2–3 people)

- At least one person who takes paid web, app or design work (a freelancer, or a student doing paid projects).
- At least one small business owner, or someone who has asked a freelancer to build something.
- Not team members, and preferably not people who tried BriefReady in Round 2.

## Before the session

- Ask: *“Can I watch you try a tool for 15 minutes and note what you say? I won’t record your name or contact details, only your role and your comments. May I take screenshots of the screen?”* Continue only if they agree.
- Open https://briefready-dusky-six.vercel.app/ on their laptop or phone. Use **New request → Clear** if anything is already there.
- Don’t explain the tool. If they ask what to do, say *“What would you try?”* Only help after they have been stuck for a minute, and note that you helped.

## Tasks (read each one out; don’t show them where to click)

| # | Task | It worked if… | Note down |
|---|---|---|---|
| 1 | “A client sent you this message. Find out what they really asked for.” Give them the **Saree store (with contact details)** sample. | They analyse it and can say one Confirmed and one Missing point | Did they notice the Privacy Shield box? Did they open the preview? |
| 2 | “Which of the client’s personal details did the tool send to the AI?” | They answer “none” and can show where it says so | Did they trust it? Why or why not? |
| 3 | “Prepare the questions you would send to this client.” | They open Questions and copy them | Did they understand the order? Any question that confused them? |
| 4 | Start a new request with the **Bakery website** sample. Then: “The client answered. Add the reply.” Use the sample reply **Changes the deadline**, then **Gives a different budget**. | They find the Conflict and choose which budget stands | Did they understand Changed vs Conflict? How long did choosing take? |
| 5 | “You made a mistake with the last reply. Remove it.” | They undo the reply | Did they find “Undo reply” without help? |
| 6 (optional) | “Send the brief to your designer.” | They use Copy brief or Copy a share link | Which one, and why? |

Time each task roughly (under 1 minute / 1–3 minutes / more than 3 minutes / gave up).

## After the tasks: ask these, and write down the answers word for word

1. On a scale of 1 to 5, how useful would this be for your work? Why that number?
2. Would you use it for a real client message? (yes / maybe / no) What would make it a yes?
3. What was the most confusing moment?
4. What was the most useful thing?
5. Did you feel safe pasting a real client message into it? Why?

## Results template (copy into USER_TESTING.md, one block per person)

```
### Round 3 session N: <role, e.g. "freelance web developer, 2 years">, <date>, <laptop or phone>

| Task | Result | Time | Notes (what they said or did) |
|---|---|---|---|
| 1 Find what was asked | worked / needed help / gave up | | |
| 2 Personal details | | | |
| 3 Questions | | | |
| 4 Reply: change and conflict | | | |
| 5 Undo | | | |
| 6 Share (optional) | | | |

Rating: _/5 · Would use: yes / maybe / no
Most confusing: "<their words>"
Most useful: "<their words>"
Felt safe pasting a real message: "<their words>"
What we changed because of it: <fill in after fixing, or "not yet: added to the roadmap">
```

## Rules we keep

- Record only what happened. No invented sessions, ratings or quotes.
- No names, phone numbers or emails of participants in the repository; role and date only.
- Screenshots only with permission, with no personal details visible.
- If a session shows a problem, write it down even if we can’t fix it in time; it goes into the roadmap.
