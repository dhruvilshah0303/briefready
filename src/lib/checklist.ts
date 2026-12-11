// The website decision checklist (Improvement ②: Decision Coverage Map).
// Every website brief needs an answer to these 12 decisions. If the request
// doesn't settle one, our code (not the AI) marks it Missing.

import type { DecisionId, Item, Tier } from "./types";

export interface DecisionDef {
  id: DecisionId;
  title: string;
  tier: Tier;
  why: string; // shown when the decision is missing
  ask: string; // question when nothing was said
  askUnclear: string; // question when it was mentioned vaguely; {q} = client's words
  examples: string[]; // example answers (never added to the brief)
  keywords: RegExp; // used in rule-only mode to spot mentions
}

export const TIER_NAMES: Record<Tier, string> = {
  1: "Blocks start",
  2: "Changes scope",
  3: "Who does what",
  4: "Quality",
  5: "Setup",
};

export const CHECKLIST: DecisionDef[] = [
  {
    id: "goal",
    title: "Goal and audience",
    tier: 4,
    why: "Nothing says what the site is for or who will use it.",
    ask: "What is the main goal of the website, and who is it for?",
    askUnclear: "You mentioned {q}. What should the website achieve for you, and who are your main visitors?",
    examples: ["Get more orders", "Show our work", "Share information"],
    keywords: /\b(goal|purpose|audience|target|so that|to help|we run|we are a|our business)\b/i,
  },
  {
    id: "pages",
    title: "Pages",
    tier: 2,
    why: "The number of pages, and which ones, isn’t mentioned.",
    ask: "Which pages do you need?",
    askUnclear: "You mentioned {q}. Which pages exactly should the site have?",
    examples: ["Just one page", "Home, About, Contact", "Not sure, please suggest"],
    keywords: /\b(pages?|screens?|landing|home ?page|sections?)\b/i,
  },
  {
    id: "features",
    title: "Features",
    tier: 2,
    why: "Nothing says what visitors should be able to do on the site.",
    ask: "What should visitors be able to do on the site?",
    askUnclear: "You mentioned {q}. Could you describe exactly how that should work?",
    examples: ["Only view information", "Contact us", "Book or order something"],
    keywords:
      /\b(login|sign ?up|order|booking|book|cart|checkout|contact form|form|blog|gallery|menu|search|chat|admin|dashboard|enquiry|inquiry|upload|portfolio|catalog(ue)?)\b/i,
  },
  {
    id: "content",
    title: "Content (who provides it)",
    tier: 3,
    why: "It’s not clear who will provide the text, images and logo.",
    ask: "Who will provide the text, images and logo?",
    askUnclear: "You mentioned {q}. Who will provide the rest of the content, like text and logo?",
    examples: ["We’ll send everything", "You write it, we review", "A mix of both"],
    keywords: /\b(content|text|photos?|images?|pictures?|copy|logo|videos?|write-?ups?)\b/i,
  },
  {
    id: "design",
    title: "Design style",
    tier: 4,
    why: "No style, colours or example websites are given.",
    ask: "Do you have a style in mind? Links to 2–3 websites you like would help a lot.",
    askUnclear: "You said {q}. Could you share 2–3 websites you like, so we mean the same thing?",
    examples: ["I’ll send links", "Use our brand colours", "Up to you"],
    keywords: /\b(design|look|style|colou?rs?|theme|layout|font|branding|brand colou?rs?|brand guidelines)\b/i,
  },
  {
    id: "deadline",
    title: "Deadline",
    tier: 1,
    why: "There’s no date for when the site must be ready.",
    ask: "By what date do you need the site to be live?",
    askUnclear: "You mentioned {q}. What exact date does the site need to be live?",
    examples: ["A specific date", "Within a month", "No fixed date"],
    keywords: /\b(deadline|launch|go live|live by|ready by|due|date)\b/i,
  },
  {
    id: "budget",
    title: "Budget",
    tier: 1,
    why: "There’s no budget or price range.",
    ask: "What budget range should I plan for?",
    askUnclear: "You mentioned {q}. Roughly what budget range should I plan for?",
    examples: ["A range in ₹", "A fixed amount", "Not sure, please suggest options"],
    keywords: /(\bbudget\b|\bprice\b|\bcost\b|₹|\brs\.?\b|\binr\b|\$|\blakh\b|\bk\b)/i,
  },
  {
    id: "hosting",
    title: "Domain and hosting",
    tier: 5,
    why: "Domain name and hosting aren’t mentioned.",
    ask: "Do you already have a domain name and hosting?",
    askUnclear: "You mentioned {q}. Do you already have a domain name and hosting set up?",
    examples: ["Yes, both", "Only a domain", "Neither, please set them up"],
    keywords: /\b(domain|hosting|host|server|deploy|\.com|\.in)\b/i,
  },
  {
    id: "services",
    title: "Connected services",
    tier: 2,
    why: "Nothing says whether payments, maps, WhatsApp or social media should be connected.",
    ask: "Should the site connect to anything else, like online payments, WhatsApp or social media?",
    askUnclear: "You mentioned {q}. What exactly should that connect to or do?",
    examples: ["Online payments", "WhatsApp button", "Nothing else needed"],
    keywords:
      /\b(instagram|facebook|whatsapp|payments?|pay|razorpay|paytm|upi|stripe|paypal|google maps|maps|shopify|wordpress|youtube|linkedin|social media)\b/i,
  },
  {
    id: "signoff",
    title: "Who approves",
    tier: 3,
    why: "It’s not clear who checks and approves the work.",
    ask: "Who will review and approve the work before it goes live?",
    askUnclear: "You mentioned {q}. Who will give the final approval?",
    examples: ["Me", "My partner and me", "Our team"],
    keywords: /\b(approve|approval|sign ?-?off|final say)\b/i,
  },
  {
    id: "done",
    title: "Definition of done",
    tier: 1,
    why: "Nothing says how we’ll both know the project is finished.",
    ask: "How will we decide the project is finished? A short list of what you’ll check would help.",
    askUnclear: "You mentioned {q}. What exactly needs to be working for the project to count as done?",
    examples: ["A list of pages and features", "Site is live on our domain", "Let’s agree a list together"],
    keywords: /\b(done|complete|completed|finished|acceptance|handover|hand over)\b/i,
  },
  {
    id: "support",
    title: "Support after launch",
    tier: 5,
    why: "Help or updates after launch aren’t mentioned.",
    ask: "Will you need help or updates after the site goes live?",
    askUnclear: "You mentioned {q}. What kind of help do you need after launch, and for how long?",
    examples: ["Yes, monthly updates", "Only fixing bugs", "No, we’ll manage"],
    keywords: /\b(maintenance|maintain|support|updates?|after launch)\b/i,
  },
];

export const CHECKLIST_BY_ID: Record<DecisionId, DecisionDef> = Object.fromEntries(
  CHECKLIST.map((d) => [d.id, d]),
) as Record<DecisionId, DecisionDef>;

/** “site” or “app”, from the confirmed deliverable, so questions don’t ask an app client about “the site”. */
export function projectNoun(items: Item[]): "site" | "app" {
  const d = items.find((i) => i.decision === "deliverable" && i.label === "confirmed");
  if (!d) return "site";
  const t = `${d.title} ${d.quotes.join(" ")}`;
  return /\b(app|application)\b/i.test(t) && !/\b(web ?site|landing page|web app|webapp)\b/i.test(t) ? "app" : "site";
}

/** Swap “the site/website” for “the app” when the project is an app. */
export function forNoun(text: string, noun: "site" | "app"): string {
  if (noun === "site") return text;
  return text
    .replace(/\bthe (web)?site\b/g, "the app")
    .replace(/\bwebsite\b/g, "app")
    .replace(/\bpages\b/g, "screens")
    .replace(/\bvisitors\b/g, "users");
}
