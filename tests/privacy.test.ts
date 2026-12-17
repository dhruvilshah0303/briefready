// Improvement 3 (Round 3): Privacy Shield.
import { describe, expect, it } from "vitest";
import { collectEntities, findPersonal, leaksPersonal, maskKnown, maskText, unmask } from "@/lib/privacy";
import { restoreAnalysis, restoreReply } from "@/lib/shield";
import { analyze } from "@/lib/analyze";
import { analyzeReply } from "@/lib/reply";
import { cleanRequest } from "@/lib/text";
import type { AiResult } from "@/lib/ai";

const fake = (result: AiResult) => async () => ({ result, model: "fake" });
const kinds = (t: string) => findPersonal(t).map((h) => `${h.kind}:${h.text}`);

describe("finding personal details", () => {
  it.each([
    ["Call me on +91 98765 43210", "PHONE:+91 98765 43210"],
    ["my number 9876543210.", "PHONE:9876543210"],
    ["WhatsApp 098765-43210", "PHONE:098765-43210"],
    ["Office 0265-2345678", "PHONE:0265-2345678"],
    ["mail priya.shah@gmail.com today", "EMAIL:priya.shah@gmail.com"],
    ["pay to sweettreats@okaxis", "UPI:sweettreats@okaxis"],
    ["GSTIN 24ABCDE1234F1Z5", "GSTIN:24ABCDE1234F1Z5"],
    ["PAN ABCDE1234F", "PAN:ABCDE1234F"],
    ["Aadhaar 2345 6789 0123", "AADHAAR:2345 6789 0123"],
    ["Vadodara, PIN 390007.", "PIN:390007"],
    ["Our shop is at Shop No. 12, Alkapuri Road", "ADDRESS:Shop No. 12, Alkapuri Road"],
    ["Dr. Mehta will approve the final design.", "NAME:Mehta"],
    ["Hi, this is Priya Shah from Sweet Treats.", "NAME:Priya Shah"],
    ["I am Rahul Verma, the owner.", "NAME:Rahul Verma"],
    ["Thanks,\nAnjali", "NAME:Anjali"],
    ["Rahul will approve the final design.", "NAME:Rahul"],
    ["Photos: Priya Mehta will send them.", "NAME:Priya Mehta"],
    ["Ask before launch, Kiran handles payments.", "NAME:Kiran"],
    ["My nephew Rohan will help with photos.", "NAME:Rohan"],
    ["our accountant, Mehul Shah, needs GST invoices", "NAME:Mehul Shah"],
    ["call 98765.43210", "PHONE:98765.43210"],
  ])("%s", (text, expected) => {
    expect(kinds(text)).toContain(expected);
  });

  it.each([
    "Budget is ₹1,50,000, around 100000 rupees max.",
    "Budget 15000, deadline 20 december, 4 pages.",
    "Order number 1234567890.",
    "I am looking for a website. I am planning a sale.",
    "We run a small bakery in Pune called Sweet Treats.",
    "Our Instagram is @sweet_treats_pune and our site is sweettreats.in",
    "Need it by 15/01/2027. 5 pages, 30 products.",
    "My nephew will send the photos.",
    "Everything will be ready by March. Admin will approve orders.",
    "Customers can book slots. Payment will be by UPI.",
    "Google will index it. Swiggy handles delivery. Our designer will send the logo.",
    "Price is 12000.50 per month.",
  ])("leaves normal project details alone: %s", (text) => {
    expect(findPersonal(text)).toEqual([]);
  });
});

describe("masking", () => {
  const text = cleanRequest(
    "Hi, this is Priya Shah from Sweet Treats bakery. We need a website before 20 December. Call me on 98765 43210 or mail priya@sweettreats.in. Dr. Mehta (my partner) will approve. Budget ₹25,000.",
  );
  const entities = collectEntities(text);
  const m = maskText(text, entities);

  it("nothing personal is left in what we send", () => {
    expect(m.masked).toContain("[PHONE 1]");
    expect(m.masked).toContain("[EMAIL 1]");
    expect(m.masked).toContain("Dr. [NAME 2]");
    expect(leaksPersonal(m.masked, entities)).toBe(false);
    expect(m.masked).not.toMatch(/98765|Priya|Mehta|sweettreats\.in/);
    // project details stay
    expect(m.masked).toContain("before 20 December");
    expect(m.masked).toContain("₹25,000");
  });

  it("the same detail written twice gets the same placeholder", () => {
    const t = "Call 98765 43210 or WhatsApp 9876543210.";
    const e = collectEntities(t);
    expect(e).toHaveLength(1);
    expect(maskText(t, e).masked).toBe("Call [PHONE 1] or WhatsApp [PHONE 1].");
  });

  it("details the user chose to show are not hidden", () => {
    const e = collectEntities(text, [], ["Mehta"]);
    expect(maskText(text, e).masked).toContain("Dr. Mehta");
  });

  it("questions that quote the client are masked before being sent with a reply", () => {
    const q = maskKnown("You mentioned “call Priya Shah on 98765 43210”. Who approves?", entities);
    expect(leaksPersonal(q, entities)).toBe(false);
    expect(unmask(q, entities)).toContain("Priya Shah");
  });

  it("the quote check runs on the masked text, and the answer maps back to the real text", async () => {
    const a = await analyze(m.masked, {
      extractor: fake({
        projectType: "website",
        items: [
          { decision: "signoff", title: "Dr. [NAME 2] approves", label: "confirmed", quotes: ["Dr. [NAME 2] (my partner) will approve"], reason: "" },
          { decision: "goal", title: "Sweet Treats bakery", label: "confirmed", quotes: ["Sweet Treats bakery"], reason: "" },
        ],
      }),
    });
    expect(a.items.find((i) => i.decision === "signoff")!.verified).toBe(true);
    const r = restoreAnalysis(a, text, entities);
    expect(r.request).toBe(text);
    const signoff = r.items.find((i) => i.decision === "signoff")!;
    expect(signoff.title).toBe("Dr. Mehta approves");
    expect(signoff.spans[0].text).toBe("Dr. Mehta (my partner) will approve");
    // every span points at exactly the right words in the real text
    for (const i of r.items) for (const s of i.spans) expect(text.slice(s.start, s.end)).toBe(s.text);
    expect(r.brief.fields.find((f) => f.key === "signoff")!.value).toBe("Dr. Mehta approves");
  });

  it("a reply is masked with the same table and mapped back", async () => {
    const replyText = "Sure, call Priya on 98765 43210. Live by 28 December.";
    const e2 = collectEntities(replyText, entities);
    expect(e2.filter((e) => e.kind === "PHONE")).toHaveLength(1); // same phone, same placeholder
    const mr = maskText(replyText, e2);
    expect(mr.masked).toContain("[PHONE 1]");
    const r = await analyzeReply(mr.masked, ["deadline"], [], { extractor: null });
    const back = restoreReply(r, replyText, e2);
    expect(back.reply).toBe(replyText);
    for (const i of back.items) for (const s of i.spans) expect(replyText.slice(s.start, s.end)).toBe(s.text);
  });
});
