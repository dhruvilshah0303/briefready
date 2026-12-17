// Decision checklists (Improvement ② in Round 2, one checklist per project type in Round 3).
// Every brief needs an answer to each decision on its project type's checklist.
// If the request doesn't settle one, our code (not the AI) marks it Missing.

import type { DecisionId, Item, ProjectType, Tier } from "./types";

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

/** Every decision BriefReady knows about. Each project type uses a subset. */
const DEFS: DecisionDef[] = [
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
  // ---- decisions used by the app, store and booking checklists ----
  {
    id: "platforms",
    title: "Platforms",
    tier: 2,
    why: "Nothing says whether the app is for Android, iPhone (iOS) or both.",
    ask: "Should the app work on Android, iPhone (iOS), or both?",
    askUnclear: "You mentioned {q}. Which platforms exactly: Android, iPhone, or both?",
    examples: ["Android only", "Both Android and iPhone", "Also a website"],
    keywords: /\b(android|ios|iphone|play ?store|app ?store|both platforms|cross[- ]platform)\b/i,
  },
  {
    id: "accounts",
    title: "User accounts and login",
    tier: 2,
    why: "Nothing says whether users need to sign up or log in.",
    ask: "Do users need to create an account and log in? If yes, how (phone OTP, email, Google)?",
    askUnclear: "You mentioned {q}. Do users need an account? How should they log in?",
    examples: ["Phone number + OTP", "Email and password", "No login needed"],
    keywords: /\b(login|log in|sign ?up|register|accounts?|otp|profiles?)\b/i,
  },
  {
    id: "admin",
    title: "Admin panel",
    tier: 2,
    why: "Nothing says who manages the data (orders, users, content) or how.",
    ask: "Do you need an admin panel to manage orders, users or content? Who will use it?",
    askUnclear: "You mentioned {q}. What should the admin panel let you manage, and who will use it?",
    examples: ["Yes, for my staff", "Only me, keep it simple", "Not needed"],
    keywords: /\b(admin|dashboard|back ?office|cms|manage (orders|users|content))\b/i,
  },
  {
    id: "notifications",
    title: "Notifications",
    tier: 4,
    why: "Nothing says whether users should get notifications.",
    ask: "Should users get notifications (order updates, reminders, offers)? By push, SMS or WhatsApp?",
    askUnclear: "You mentioned {q}. Which notifications should users get, and how?",
    examples: ["Push notifications", "SMS / WhatsApp", "None"],
    keywords: /\b(notifications?|notify|alerts?|push|sms)\b/i,
  },
  {
    id: "catalog",
    title: "Products and stock",
    tier: 2,
    why: "Nothing says how many products there are, their sizes or colours, or how stock is tracked.",
    ask: "Roughly how many products will you sell, do they come in sizes or colours, and should stock update automatically?",
    askUnclear: "You mentioned {q}. How many products, which variants (sizes, colours), and who updates the stock?",
    examples: ["Under 50 products", "Sizes and colours", "We’ll update stock ourselves"],
    keywords: /\b(products?|catalog(ue)?|stock|inventory|sizes?|variants?|sku|collections?)\b/i,
  },
  {
    id: "payments",
    title: "Payments and GST invoices",
    tier: 1,
    why: "Nothing says how customers will pay, or whether GST invoices are needed.",
    ask: "How should customers pay (UPI, cards, cash on delivery), and do you need GST invoices?",
    askUnclear: "You mentioned {q}. Which payment methods exactly, and do you need GST invoices?",
    examples: ["UPI and cards", "Cash on delivery too", "GST invoices needed"],
    keywords: /\b(pay(ment)?s?|upi|razorpay|paytm|phonepe|cards?|cod|cash on delivery|gst|invoices?)\b/i,
  },
  {
    id: "shipping",
    title: "Shipping and delivery",
    tier: 2,
    why: "Nothing says where you deliver, how shipping is charged or who ships the orders.",
    ask: "Where will you deliver, how will shipping be charged, and who ships the orders (you or a courier partner)?",
    askUnclear: "You mentioned {q}. Where do you deliver, and how is shipping charged?",
    examples: ["Only in our city", "All India via courier", "Free above ₹999"],
    keywords: /\b(ship(ping)?|deliver(y|ies)?|courier|dispatch|pin ?codes?)\b/i,
  },
  {
    id: "returns",
    title: "Returns and refunds",
    tier: 3,
    why: "Nothing says what happens when a customer wants to return or cancel an order.",
    ask: "What is your return and refund policy (for example 7-day returns, exchanges only, or no returns)?",
    askUnclear: "You mentioned {q}. What exactly is the return and refund policy?",
    examples: ["7-day returns", "Exchange only", "No returns"],
    keywords: /\b(returns?|refunds?|exchanges?)\b/i,
  },
  {
    id: "slots",
    title: "Services and time slots",
    tier: 1,
    why: "Nothing says what can be booked, for how long, or when you’re available.",
    ask: "What can customers book, how long is each slot, and on which days and times are you available?",
    askUnclear: "You mentioned {q}. What can be booked, how long is a slot, and when are you available?",
    examples: ["30-minute slots", "Mon–Sat, 10am–7pm", "Different services, different durations"],
    keywords: /\b(slots?|timings?|appointments?|availability|schedule|calendar)\b/i,
  },
  {
    id: "reminders",
    title: "Confirmations and reminders",
    tier: 4,
    why: "Nothing says whether customers get a booking confirmation or a reminder.",
    ask: "Should customers get a confirmation and a reminder before their booking? By SMS, WhatsApp or email?",
    askUnclear: "You mentioned {q}. How and when should customers be reminded?",
    examples: ["WhatsApp reminder", "SMS + email", "Not needed"],
    keywords: /\b(reminders?|remind|confirmations?|notify|notifications?)\b/i,
  },
  {
    id: "cancellations",
    title: "Cancellations and no-shows",
    tier: 3,
    why: "Nothing says how cancellations, rescheduling or no-shows are handled.",
    ask: "Can customers cancel or reschedule online? Until when, and is there a charge for no-shows?",
    askUnclear: "You mentioned {q}. What are the rules for cancelling or rescheduling?",
    examples: ["Free until 24 hours before", "Reschedule only", "Advance payment, no refund"],
    keywords: /\b(cancel(lation|led|ling)?s?|reschedul(e|ing)|no[- ]shows?)\b/i,
  },
];

const BY_ID = Object.fromEntries(DEFS.map((d) => [d.id, d])) as Record<DecisionId, DecisionDef>;

export interface ProjectTypeDef {
  id: ProjectType;
  label: string;
  /** How questions refer to the thing being built. */
  noun: "site" | "app" | "store";
  decisions: DecisionId[];
  /** Wording that changes for this type. */
  overrides?: Partial<Record<DecisionId, Partial<Omit<DecisionDef, "id" | "keywords">>>>;
}

export const PROJECT_TYPE_DEFS: Record<ProjectType, ProjectTypeDef> = {
  website: {
    id: "website",
    label: "Website",
    noun: "site",
    decisions: ["goal", "pages", "features", "content", "design", "deadline", "budget", "hosting", "services", "signoff", "done", "support"],
  },
  app: {
    id: "app",
    label: "Mobile app",
    noun: "app",
    decisions: ["goal", "platforms", "pages", "features", "accounts", "admin", "notifications", "content", "design", "deadline", "budget", "hosting", "signoff", "done", "support"],
    overrides: {
      pages: { title: "Screens" },
      hosting: {
        title: "Publishing and server",
        why: "Nothing says who will publish the app on the Play Store / App Store, or where its data will live.",
        ask: "Do you already have Play Store / App Store developer accounts, and where should the app’s data and server run?",
        askUnclear: "You mentioned {q}. Who publishes the app, and where should its server and data run?",
        examples: ["We have the accounts", "Please set everything up", "Not sure yet"],
      },
    },
  },
  store: {
    id: "store",
    label: "Online store",
    noun: "store",
    decisions: ["goal", "catalog", "features", "payments", "shipping", "returns", "content", "design", "services", "deadline", "budget", "hosting", "signoff", "done", "support"],
    overrides: {
      features: {
        why: "Nothing says what shoppers can do besides buying (wishlist, reviews, coupons, order tracking…).",
        ask: "Besides buying, what should shoppers be able to do: track orders, leave reviews, use coupons, save a wishlist?",
        examples: ["Order tracking", "Coupons and offers", "Just buying is enough"],
      },
      content: {
        why: "It’s not clear who will provide product photos, descriptions and the logo.",
        ask: "Who will provide product photos, descriptions and the logo?",
      },
      services: {
        why: "Nothing says whether the store should connect to WhatsApp, Instagram, Google or other tools.",
        ask: "Should the store connect to anything else, like WhatsApp, Instagram Shopping or Google?",
        examples: ["WhatsApp chat button", "Instagram Shopping", "Nothing else needed"],
      },
    },
  },
  booking: {
    id: "booking",
    label: "Booking system",
    noun: "site",
    decisions: ["goal", "slots", "features", "accounts", "payments", "reminders", "cancellations", "content", "design", "deadline", "budget", "hosting", "signoff", "done", "support"],
    overrides: {
      payments: {
        title: "Payments",
        why: "Nothing says whether customers pay online when booking (full amount, advance or at the visit).",
        ask: "Should customers pay when they book (full amount or an advance), or pay at the visit?",
        askUnclear: "You mentioned {q}. How much should customers pay when booking, and how (UPI, card)?",
        examples: ["Pay at the visit", "Small advance online", "Full payment online"],
      },
      accounts: {
        ask: "Should customers make an account to book, or just enter their name and phone number?",
        examples: ["Just name and phone", "Account with OTP login", "Not sure"],
      },
    },
  },
};

/** A decision's definition, with the wording for this project type. */
export function decisionDef(id: DecisionId, type: ProjectType = "website"): DecisionDef {
  const base = BY_ID[id];
  const o = PROJECT_TYPE_DEFS[type].overrides?.[id];
  return o ? { ...base, ...o } : base;
}

/** The checklist for a project type, in display order. */
export function checklistFor(type: ProjectType = "website"): DecisionDef[] {
  return PROJECT_TYPE_DEFS[type].decisions.map((id) => decisionDef(id, type));
}

/** The website checklist (kept for code that only deals with websites). */
export const CHECKLIST = checklistFor("website");
export const CHECKLIST_BY_ID: Record<DecisionId, DecisionDef> = BY_ID;
export const ALL_DECISIONS = DEFS;

// When an item's topic isn't on the current checklist, it counts towards the closest one
// (a "payments" item on a website settles "Connected services"; "platforms" counts as a feature).
const ALIAS: Partial<Record<DecisionId, DecisionId>> = {
  payments: "services",
  shipping: "services",
  services: "features",
  returns: "features",
  catalog: "features",
  platforms: "features",
  accounts: "features",
  admin: "features",
  notifications: "features",
  slots: "features",
  reminders: "features",
  cancellations: "features",
  pages: "features",
  content: "features",
};

/** Which checklist decision an item counts towards, for this project type. */
export function decisionFor(decision: DecisionId, type: ProjectType = "website"): DecisionId {
  const list = PROJECT_TYPE_DEFS[type].decisions;
  let d: DecisionId | undefined = decision;
  for (let hops = 0; d && hops < 3; hops++) {
    if (list.includes(d)) return d;
    d = ALIAS[d];
  }
  return "features";
}

// ---------------- project type detection ----------------

const TYPE_RULES: Array<{ type: ProjectType; re: RegExp }> = [
  {
    type: "app",
    re: /\b(mobile app|android app|ios app|iphone app|android|ios|play ?store|app ?store|(an|the|our|my|a)\s+(?:[\w-]+\s+){0,4}app)\b/i,
  },
  {
    type: "store",
    re: /\b(online (store|shop)|e-?commerce|shopping (website|site)|sell (?:[\w-]+\s+){0,3}online|online selling|shopify|woocommerce|add to cart|cart|checkout)\b/i,
  },
  {
    type: "booking",
    re: /\b(booking (system|app|website|site|platform|portal|software)|appointment (system|booking|software)|reservation system|table booking|slot booking|book(ing)? (an )?appointments? online|online (booking|appointments?|reservations?))\b/i,
  },
];
const NOT_AN_APP = /\b(web ?app|webapp)\b/i;
const WEBSITE_WORD = /\b(web ?site|site|landing page|web ?page)\b/i;

/**
 * The project type, decided by code from the client's own words (quote it or ask it).
 * The AI's guess only breaks a tie between types the words already support.
 */
export function detectProjectType(request: string, aiGuess?: string): { type: ProjectType; quote: string | null } {
  const found: Array<{ type: ProjectType; quote: string; index: number }> = [];
  for (const r of TYPE_RULES) {
    const m = r.re.exec(request);
    if (!m) continue;
    if (r.type === "app" && NOT_AN_APP.test(m[0])) continue;
    found.push({ type: r.type, quote: m[0], index: m.index });
  }
  // “a 4 page website … book appointments online” is a website with a booking feature.
  const filtered = found.filter(
    (f) => !(f.type === "booking" && WEBSITE_WORD.test(request) && !/\b(system|app|platform|portal|software)\b/i.test(f.quote)),
  );
  if (!filtered.length) return { type: "website", quote: null };
  const byAi = filtered.find((f) => f.type === aiGuess);
  const pick = byAi ?? filtered.sort((a, b) => a.index - b.index)[0];
  // “an Android app” reads better as “Android app”
  return { type: pick.type, quote: pick.quote.replace(/^(an?|the|our|my)\s+/i, "") };
}

// ---------------- wording ----------------

/** “site”, “app” or “store”, from the project type. */
export function projectNoun(_items: Item[], type: ProjectType = "website"): "site" | "app" | "store" {
  return PROJECT_TYPE_DEFS[type].noun;
}

/** Swap “the site/website” for the right noun. */
export function forNoun(text: string, noun: "site" | "app" | "store"): string {
  if (noun === "site") return text;
  if (noun === "store")
    return text
      .replace(/\bthe (web)?site\b/g, "the store")
      .replace(/\bvisitors\b/g, "customers")
      .replace(/\bwebsite\b/g, "store");
  return text
    .replace(/\bthe (web)?site\b/g, "the app")
    .replace(/\bwebsites you like\b/g, "apps or websites you like")
    .replace(/\bexample websites\b/g, "example apps")
    .replace(/\bwebsite\b/g, "app")
    .replace(/\bpages\b/g, "screens")
    .replace(/\bvisitors\b/g, "users");
}
