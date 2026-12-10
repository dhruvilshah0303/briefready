# Hetavi: usability pass for BriefReady

This zip holds one batch of frontend and usability work (10 files). It sits on top of Dhruvil's latest push, so it won't clash with his code if you follow the steps in order.

> **Be honest about how this was made.** An AI assistant (Claude) prepared these changes. That's allowed (Rule 7), and the README already says AI helped. Before you push, **read every change below and run the app**, because judges can ask you to explain any of it (Rule 16). The commit message in step 5 includes a `Co-Authored-By` line so the history is honest too.

---

## Steps (do them in this order)

**0. Wait for Dhruvil.** He must push his latest changes first, and add you as a collaborator (repo → Settings → Collaborators → `HetaviDesai`). Accept the invite from your GitHub email or notifications.

**1. Get the latest code**

```bash
git clone https://github.com/dhruvilshah0303/briefready.git
cd briefready
```

If you already have it cloned, run `git pull` inside the folder instead.

**2. Make sure your commits show as *you***

```bash
git config user.name "Hetavi Desai"
git config user.email "hetavihdesai007@gmail.com"
```

Use the email that is verified on your **HetaviDesai** GitHub account (Settings → Emails).

**3. Copy the files in.** Copy everything inside this zip's `files` folder into the `briefready` folder, and choose **Replace** when asked. Folders match exactly (`src/...`, `docs/...`).

**4. Check it works**

```bash
npm install
npm test          # should say 25 passed
npm run dev       # open http://localhost:3000 and try the Bakery sample
```

**5. Commit and push**

```bash
git add .
git commit -m "Usability pass: how-it-works, loading steps, grouped review list, keyboard and mobile fixes" -m "Co-Authored-By: Claude <noreply@anthropic.com>"
git push
```

Vercel redeploys on its own. **Tell Dhruvil when you've pushed**, so he runs `git pull` before he edits anything again.

> **No clashes:** until your push is done, Dhruvil should not edit `src/app/page.tsx`, `src/app/layout.tsx`, `src/app/globals.css`, `src/components/ReviewTab.tsx`, `docs/CONTRIBUTIONS.md` or `docs/PROGRESS.md`. If `git push` is rejected because he pushed something meanwhile, run `git pull` and then `git push` again.

---

## What each change does (so you can explain it)

| File | Change | Why it helps |
|---|---|---|
| `src/components/HowItWorks.tsx` *(new)* | Three cards on the start screen: Paste → Check → Ask | First-time users (and judges) understand the tool before using it |
| `src/components/LoadingSteps.tsx` *(new)* | While analysing, shows steps ticking off: reading, vague words, AI, checking quotes, questions | The wait feels shorter, and it shows the pipeline. Uses `aria-live` so screen readers hear progress |
| `src/components/ReviewTab.tsx` | In “All” view, items are grouped under **Confirmed / Unclear / Missing** headings; **Missing is collapsed** into one line until you click it | The list was long; now the important part (what the client said) comes first |
| `src/app/page.tsx` | **Ctrl+Enter** (Cmd+Enter on Mac) analyses; after analysing, keyboard focus moves to a hidden results heading; tabs scroll sideways on phones; both columns get `min-w-0` | Keyboard users and screen readers land on the results. It also fixes the results page being wider than a phone screen |
| `src/app/layout.tsx` | **Skip to content** link, page metadata for link previews, theme colour | Accessibility, and nicer previews when the link is shared on WhatsApp |
| `src/app/globals.css` | Skip-link style; turns off animations if the user prefers reduced motion | Accessibility |
| `src/app/icon.svg` *(new)* | App icon (document with a ✓ and an orange ?) | Shows in the browser tab |
| `src/app/not-found.tsx` *(new)* | Friendly 404 page with a link home | Polish |
| `docs/CONTRIBUTIONS.md`, `docs/PROGRESS.md` | Lists this usability pass under your name and in the progress notes | Contribution record |

## Things a judge might ask you

- *Why collapse Missing items?* Missing items have no quote to check, and the checklist at the top already shows them. Collapsing them keeps the client’s actual words in focus.
- *How does the loading list know the steps?* It doesn’t wait on the server; it’s a timed walkthrough of the real pipeline steps while the request runs (usually 2–5 seconds).
- *What did you do for accessibility?* Symbols plus words on labels (not colour alone), skip link, focus moved to results, `aria-live` progress, keyboard shortcut, reduced-motion support, phone layout.

**Your next real contribution:** run 3 user tests with `docs/USER_TESTING.md`, fill in the table with what people actually said, fix what confused them, and push that yourself.
