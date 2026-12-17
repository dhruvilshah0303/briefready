# Roadmap and future development

BriefReady works today for one freelancer and one client message at a time, with no account. The plan below grows it in the order our users asked for things, keeping the same rule: **quote it or ask it**.

## Now (finished in Round 3)
- Quote-checked analysis with Gemini and a rule-only fallback
- Four project-type checklists and 8 kinds of business
- Client-Reply Round Trip v2 (changes, conflicts, history, undo)
- Privacy Shield in the browser
- 100 unit tests, 21 end-to-end tests, evaluation on every push

## Next 1–2 months: make it a daily tool for freelancers
| Feature | Why | Effort |
|---|---|---|
| **Client answer link** | The client answers the questions in a simple form instead of a WhatsApp reply; answers flow straight into the brief (still quote-checked) | Medium: needs storage (e.g. Postgres or a key-value store) and expiring links |
| **Saved projects** (optional sign-in) | Freelancers juggle several clients; today a draft lives in one browser | Medium |
| **Compare more topics in replies** | Today deadline, budget and pages are compared by value; add services (“no Instagram after all”), platforms and product counts, including “not / no longer” | Small |
| **Quote and timeline helper** | Once the brief is settled, suggest a rough price/time range from the freelancer’s own past projects (never from the AI alone) | Medium |
| **More languages** | Hindi and Gujarati in Devanagari/Gujarati script, not only Hinglish | Medium: rules + tests per language |

## Next 3–6 months: teams and agencies
- Shared workspace for small agencies: assign a brief, comment, approve.
- Brief versions: what changed between version 1 and 2, signed off by the client.
- Export to Google Docs / Notion / PDF with the client’s quotes as footnotes.
- More checklists (logo and branding, SEO, mobile app redesign, WhatsApp chatbot) built with freelancers who do that work.

## Making the AI part stronger
- A larger evaluation set of real, anonymised requests (with permission), reported openly: precision of Confirmed, how often Missing is right.
- Run the evaluation against each new Gemini model before switching.
- A second, cheaper model as a cross-check for Unclear vs Confirmed (code still has the final say).

## Business model (if it grows)
- Free for single requests (as today).
- Small monthly plan for freelancers: saved projects, client answer links, exports.
- Agency plan: team workspace and custom checklists.

## Risks we are watching
| Risk | Plan |
|---|---|
| Gemini free-tier limits and data use | Paid tier or another provider behind the same `Extractor` interface; Privacy Shield already keeps personal details out |
| Pattern-based privacy can miss a detail | Preview before sending (today); add an on-device name finder later |
| Clients writing in many styles | Grow the rules and the evaluation set with real messages from users |
