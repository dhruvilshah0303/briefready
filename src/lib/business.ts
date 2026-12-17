// Business-type questions. All three testers asked for questions that fit their
// kind of business (USER_TESTING.md). These are our own templates, matched by
// plain keywords. The AI is not asked to invent them.
// Round 2: food, clinics/hospitals, shops/brands. Round 3 (Improvement 2): + education,
// real estate, salons and beauty, events and photography, local services.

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
  id: "food" | "health" | "retail" | "education" | "realestate" | "beauty" | "events" | "services";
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
  {
    id: "education",
    label: "For coaching and education",
    // “classes” alone is not enough: gyms and yoga studios have classes too.
    match: /\b(coaching|tuition|tutor(ing|s)?|school|college|academy|institute|online courses?|students?|batches|coaching classes|tuition classes)\b/i,
    questions: [
      {
        id: "q-biz-edu-admissions",
        decision: "features",
        text: "Should students or parents be able to enrol and pay fees online, or only send an enquiry?",
        examples: ["Enquiry form only", "Online admission + fee payment", "Enquiry, then we call"],
        answered: /\b(enrol(l?ment)?|admissions?|pay (the )?fees? online|online fees?|fee payment|enquiry form|inquiry form)\b/i,
      },
      {
        id: "q-biz-edu-updates",
        decision: "content",
        text: "Batches, timetables, fees and results change often. Who will update them, and how often?",
        examples: ["We’ll update it ourselves", "Once a term", "Please update it for us"],
        answered: /\b(update (the )?(batches|timetable|schedule|fees|results)|we will update)\b/i,
      },
    ],
  },
  {
    id: "realestate",
    label: "For real estate",
    match: /\b(real estate|propert(y|ies)|realtors?|brokers?|builders?|developers? of|flats? for (sale|rent)|apartments?|villas?|rental listings?)\b/i,
    questions: [
      {
        id: "q-biz-re-listings",
        decision: "features",
        text: "Will you list properties with photos, price and location? Roughly how many, and who will add new ones?",
        examples: ["Under 20, we add them", "50+, please add a simple admin", "Only our current project"],
        answered: /\b(listings?|list (our )?propert(y|ies)|\d+\s+propert(y|ies))\b/i,
      },
      {
        id: "q-biz-re-leads",
        decision: "services",
        text: "How should buyers contact you: book a site visit, send an enquiry, or message you on WhatsApp?",
        examples: ["Book a site visit", "WhatsApp button", "Enquiry form"],
        answered: /\b(site visits?|whatsapp|enquiry|inquiry|call (us|back))\b/i,
      },
    ],
  },
  {
    id: "beauty",
    label: "For salons and beauty",
    match: /\b(salon|parlou?r|spa|beauty|makeup|make-up|barber|nails?|grooming|bridal makeup)\b/i,
    questions: [
      {
        id: "q-biz-beauty-booking",
        decision: "features",
        text: "Should customers book appointments online and choose the service and stylist, or just call or WhatsApp you?",
        examples: ["Online booking", "Call / WhatsApp only", "Booking without choosing a stylist"],
        answered: /\b(book(ing)?|appointments?|stylists?)\b/i,
      },
      {
        id: "q-biz-beauty-prices",
        decision: "content",
        text: "Do you want to show a price list and before/after photos? Who will provide them?",
        examples: ["Yes, we’ll send photos", "Price list only", "Not needed"],
        answered: /\b(price list|rate card|before[ /-]?after|gallery)\b/i,
      },
    ],
  },
  {
    id: "events",
    label: "For events and photography",
    match: /\b(weddings?|events?|(?:birthday|wedding|private) part(?:y|ies)|photograph(y|er|ers)|videograph(y|er)|decorat(or|ors|ion)|event planner|dj)\b/i,
    questions: [
      {
        id: "q-biz-events-dates",
        decision: "features",
        text: "Should clients check your available dates and send an enquiry, or book and pay an advance online?",
        examples: ["Enquiry with the event date", "Book + pay advance online", "Call us"],
        answered: /\b(available dates|availability|advance|enquiry|inquiry)\b/i,
      },
      {
        id: "q-biz-events-gallery",
        decision: "content",
        text: "Do you want a gallery or portfolio of past events? Roughly how many photos, and who will choose them?",
        examples: ["Yes, we’ll pick 30–50 photos", "Just a few highlights", "No gallery"],
        answered: /\b(gallery|portfolio|past (work|events))\b/i,
      },
    ],
  },
  {
    id: "services",
    label: "For local services",
    match: /\b(plumb(er|ing)|electrician|repairs?|cleaning|pest control|carpent(er|ry)|painters?|ac service|chartered accountant|ca firm|lawyers?|advocates?|consultants?|consultancy|interior design(er)?|tax filing)\b/i,
    questions: [
      {
        id: "q-biz-services-area",
        decision: "features",
        text: "Which areas do you serve, and should customers request a visit or a quote online?",
        examples: ["Our city only", "Request a visit online", "Call for a quote"],
        answered: /\b(areas?|cities|request a (visit|quote)|book a (visit|service))\b/i,
      },
      {
        id: "q-biz-services-prices",
        decision: "content",
        text: "Do you want to show prices for your services, or ask customers to call for a quote?",
        examples: ["Show a price list", "Starting-from prices", "Call for a quote"],
        answered: /\b(price list|rates?|starting (from|at)|call for (a )?quote)\b/i,
      },
    ],
  },
];

/** Which kinds of business the request mentions (at most two, in checklist order). */
export function businessPacks(request: string): BusinessPack[] {
  return BUSINESS_PACKS.filter((p) => p.match.test(request)).slice(0, 2);
}

/** The business questions still worth asking, given what the client already confirmed. */
export function businessQuestions(request: string, items: Item[], noun: "site" | "app" | "store"): Question[] {
  const confirmed = items
    .filter((i) => i.label === "confirmed" && !i.superseded)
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
