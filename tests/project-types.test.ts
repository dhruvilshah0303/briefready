// Improvement 2 (Round 3): a checklist for each project type, chosen by our code.
import { describe, expect, it } from "vitest";
import { analyze, recompute } from "@/lib/analyze";
import { checklistFor, decisionFor, detectProjectType } from "@/lib/checklist";
import { businessPacks } from "@/lib/business";
import type { AiResult } from "@/lib/ai";
import type { Item } from "@/lib/types";

const fake = (result: AiResult) => async () => ({ result, model: "fake" });

describe("project type detection (code decides, from the client's words)", () => {
  it.each([
    ["i want to create a fully functional food delivery app within 4 hours for my cloud kitchen", "app", "food delivery app"],
    ["We need an Android and iOS app for our gym members.", "app", "Android"],
    ["I want an online store to sell my handmade candles.", "store", "online store"],
    ["Need an e-commerce site for sarees with cart and checkout.", "store", "e-commerce"],
    ["We need a booking system for our salon so clients can pick a slot.", "booking", "booking system"],
    ["We need a 4 page website. Patients should be able to book appointments online.", "website", null],
    ["i need a website for my clothing brand named MAX , budget is of 10000", "website", null],
    ["We need a web app for internal reports.", "website", null],
  ])("%s → %s", (text, type, quote) => {
    const r = detectProjectType(text);
    expect(r.type).toBe(type);
    if (quote) expect(r.quote?.toLowerCase()).toContain(quote.toLowerCase());
  });

  it("never picks a type from the AI's guess alone", () => {
    expect(detectProjectType("Build a modern website quickly.", "app").type).toBe("website");
    expect(detectProjectType("Build something for my bakery.", "store").type).toBe("website");
  });

  it("uses the AI's guess only to break a tie between types the words support", () => {
    const t = "An app where customers can book appointments online.";
    expect(detectProjectType(t, "booking").type).toBe("booking");
    expect(detectProjectType(t, "app").type).toBe("app");
  });
});

describe("checklists per project type", () => {
  it("each type has its own decisions", () => {
    const ids = (t: Parameters<typeof checklistFor>[0]) => checklistFor(t).map((d) => d.id);
    expect(ids("website")).toHaveLength(12);
    expect(ids("app")).toEqual(expect.arrayContaining(["platforms", "accounts", "admin", "notifications"]));
    expect(ids("store")).toEqual(expect.arrayContaining(["catalog", "payments", "shipping", "returns"]));
    expect(ids("booking")).toEqual(expect.arrayContaining(["slots", "payments", "reminders", "cancellations"]));
    expect(ids("app")).not.toContain("services");
  });

  it("an app request gets app questions, not website questions", async () => {
    const a = await analyze("We need an Android app for our gym. Members should log in with OTP.", { extractor: null });
    expect(a.projectType).toBe("app");
    const text = a.questions.map((q) => q.text).join(" ");
    // “Android” is stated, so Platforms is settled by our rule and appears in the brief
    expect(a.decisions.find((d) => d.id === "platforms")!.status).toBe("settled");
    expect(a.brief.fields.find((f) => f.key === "platforms")!.value).toBe("Android");
    expect(text).toMatch(/admin panel/);
    expect(text).not.toMatch(/\bwebsite\b|the site\b|\bvisitors\b/);
    expect(a.decisions.map((d) => d.id)).toContain("platforms");
  });

  it("a store request asks about payments, shipping and returns", async () => {
    const a = await analyze("I want an online store for my handmade candles. Budget ₹30,000.", { extractor: null });
    expect(a.projectType).toBe("store");
    const missing = a.items.filter((i) => i.label === "missing").map((i) => i.decision);
    expect(missing).toEqual(expect.arrayContaining(["payments", "shipping", "returns", "catalog"]));
    expect(a.brief.fields.map((f) => f.label)).toEqual(expect.arrayContaining(["Shipping and delivery", "Returns and refunds"]));
  });

  it("a topic not on the checklist counts towards the closest decision", () => {
    expect(decisionFor("payments", "website")).toBe("services");
    expect(decisionFor("platforms", "website")).toBe("features");
    expect(decisionFor("services", "app")).toBe("features");
    expect(decisionFor("pages", "store")).toBe("features");
  });

  it("switching the type recalculates without losing confirmed items", async () => {
    const a = await analyze("We need a website for our salon. Customers should pay with UPI. Budget ₹20,000.", {
      extractor: fake({
        projectType: "website",
        items: [{ decision: "payments", title: "UPI payments", label: "confirmed", quotes: ["pay with UPI"], reason: "" }],
      }),
    });
    expect(a.projectType).toBe("website");
    expect(a.decisions.find((d) => d.id === "services")!.status).toBe("settled");
    const asBooking = recompute(a.request, a.items, "booking");
    expect(asBooking.decisions.find((d) => d.id === "payments")!.status).toBe("settled");
    expect(asBooking.decisions.map((d) => d.id)).toContain("slots");
    expect(asBooking.brief.fields.find((f) => f.key === "payments")!.value).toBe("UPI payments");
    // and back again
    const back = recompute(a.request, asBooking.items, "website");
    expect(back.decisions.find((d) => d.id === "services")!.status).toBe("settled");
    expect(back.items.some((i) => i.decision === "slots" && i.label === "missing")).toBe(false);
  });
});

describe("business-type questions (8 kinds)", () => {
  it.each([
    ["We run a cloud kitchen in Surat.", "food"],
    ["Website for our dental clinic.", "health"],
    ["Online boutique for kurtis.", "retail"],
    ["Hamare coaching classes ke liye website.", "education"],
    ["We are builders with 3 residential projects and flats for sale.", "realestate"],
    ["New website for my beauty salon.", "beauty"],
    ["I am a wedding photographer.", "events"],
    ["We do AC service and plumbing repairs in Vadodara.", "services"],
  ])("%s → %s", (text, id) => {
    expect(businessPacks(text).map((p) => p.id)).toContain(id);
  });

  it("does not fire on loosely related words", () => {
    expect(businessPacks("Integrate a third party payment gateway.")).toEqual([]);
    // found on the live site: gym members “book classes” is not a coaching business
    expect(businessPacks("Members should log in with OTP, book classes and get reminders.").map((p) => p.id)).not.toContain("education");
    expect(businessPacks("I need a portfolio website for my architecture work.")).toEqual([]);
  });

  it("a salon request gets salon questions, dropped once the client answers", async () => {
    const a = await analyze("We need a website for our beauty salon in Anand.", { extractor: null });
    expect(a.questions.some((q) => q.id === "q-biz-beauty-booking")).toBe(true);
    const answer: Item = {
      id: "r1", decision: "features", title: "Online booking", label: "confirmed", reason: "",
      quotes: ["customers should book appointments online"], spans: [], verified: true, source: "reply",
    };
    const after = recompute(a.request, [...a.items, answer], a.projectType);
    expect(after.questions.some((q) => q.id === "q-biz-beauty-booking")).toBe(false);
  });
});
