// Business-type questions. All three testers asked for questions that fit their
// kind of business (USER_TESTING.md). These are our own templates, matched by
// plain keywords. The AI is not asked to invent them.

import type { DecisionId, Item, Question } from "./types";

interface BizQuestion {
  id: string;
  decision: DecisionId;
  text: string;
  examples: string[];
  /** Skip the question if a Confirmed item already answers it. */
  answered: RegExp;
}

export interface BusinessPack {
  id: "food" | "health" | "retail";
  label: string;
  match: RegExp;
  questions: BizQuestion[];
}

export const BUSINESS_PACKS: BusinessPack[] = [
  {
    id: "food",
    label: "For food businesses",
    match: /\b(restaurant|caf[eé]|cloud kitchen|kitchen|bakery|bakers?|food|dhaba|catering|caterers?|tiffin|sweet shop|mithai|pizza|biryani)\b/i,
    questions: [
      {
        id: "q-biz-food-orders",
        decision: "features",
        text: "How should orders reach you: on the {noun} itself, on WhatsApp, or through Swiggy/Zomato? And who handles delivery?",
        examples: ["Orders on the {noun}, our own delivery", "WhatsApp orders", "Only Swiggy/Zomato links"],
        // “food delivery app” names the product; it doesn't say how orders arrive or who delivers.
        answered: /\b(swiggy|zomato|own delivery|delivery (partners?|boys?|staff|team)|we deliver|we will deliver|dunzo|porter|whatsapp orders?|orders? (on|via) whatsapp|pick ?up)\b/i,
      },
      {
        id: "q-biz-food-menu",
        decision: "content",
        text: "Menus and prices change. Should you be able to update them yourself, and how often do they change?",
        examples: ["We’ll update it ourselves", "Rarely, you can update it", "Daily specials"],
        answered: /\b(update (the )?(menu|prices?)|menu updates?)\b/i,
      },
    ],
  },
  {
    id: "health",
    label: "For clinics and hospitals",
    match: /\b(hospital|clinic|doctors?|dental|dentist|patients?|health ?care|diagnostics?|pathology|nursing home|physio(therapy)?|medical)\b/i,
    questions: [
      {
        id: "q-biz-health-appointments",
        decision: "features",
        text: "Should patients book appointments or register online, or only see information and call you?",
        examples: ["Online booking", "Show info and a call button", "Online registration too"],
        answered: /\b(appointments?|book(ing)?|registration|register)\b/i,
      },
      {
        id: "q-biz-health-updates",
        decision: "content",
        text: "Details like doctors’ timings or bed availability change often. Who will update them, and how often?",
        examples: ["Our front desk, daily", "Once a week is fine", "It should come from our hospital software"],
        answered: /\b(updated? (daily|weekly|by)|live (data|updates?)|hospital (software|system))\b/i,
      },
    ],
  },
  {
    id: "retail",
    label: "For shops and brands",
    match: /\b(clothing|clothes|fashion|boutique|apparel|garments?|sarees?|kurtis?|jewell?ery|footwear|shoes|online store|e-?commerce|products?)\b/i,
    questions: [
      {
        id: "q-biz-retail-products",
        decision: "features",
        text: "Do your products come in sizes or colours, and should stock update automatically when something sells?",
        examples: ["Sizes and colours, auto stock", "Sizes only, we’ll update stock", "No variants"],
        answered: /\b(sizes?|colou?rs? options?|variants?|stock|inventory)\b/i,
      },
      {
        id: "q-biz-retail-orders",
        decision: "services",
        text: "How should customers buy: pay online and get it delivered, or message you on WhatsApp/Instagram to order?",
        examples: ["Pay online + delivery", "WhatsApp/Instagram orders", "Both"],
        answered: /\b(pay(ment)? online|online payments?|upi|razorpay|cash on delivery|cod|whatsapp orders?|instagram orders?|shipping|courier)\b/i,
      },
    ],
  },
];

/** Which kinds of business the request mentions (at most two, in checklist order). */
export function businessPacks(request: string): BusinessPack[] {
  return BUSINESS_PACKS.filter((p) => p.match.test(request)).slice(0, 2);
}

/** The business questions still worth asking, given what the client already confirmed. */
export function businessQuestions(request: string, items: Item[], noun: "site" | "app"): Question[] {
  const confirmed = items
    .filter((i) => i.label === "confirmed")
    .map((i) => `${i.title} ${i.quotes.join(" ")}`)
    .join(" ");
  const fill = (s: string) => s.replace(/\{noun\}/g, noun);
  return businessPacks(request).flatMap((p) =>
    p.questions
      .filter((q) => !q.answered.test(confirmed))
      .map((q) => ({
        id: q.id,
        decision: q.decision,
        tier: 2 as const,
        text: fill(q.text),
        examples: q.examples.map(fill),
        business: p.label,
      })),
  );
}
