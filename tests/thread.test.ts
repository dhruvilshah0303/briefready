// Improvement 1 (Round 3): Client-Reply Round Trip v2 — changes, conflicts, history, undo.
import { describe, expect, it } from "vitest";
import { analyze, recompute } from "@/lib/analyze";
import { analyzeReply } from "@/lib/reply";
import { mergeThread, decisionHistory, type ReplyRecord } from "@/lib/thread";
import { compareFacts, amountValues, dateValues, pageValues } from "@/lib/facts";
import type { AiResult } from "@/lib/ai";

const fake = (result: AiResult) => async () => ({ result, model: "fake" });
const REQUEST = "We need a website for our bakery. It must be live by 15 January. Budget is ₹20,000. Pages: Home, Menu and Contact.";

async function reply(text: string, n: number, ai?: AiResult): Promise<ReplyRecord> {
  const r = await analyzeReply(text, [], [], { extractor: ai ? fake(ai) : null });
  return { id: `r${n}`, text: r.reply, items: r.items, mode: r.mode, warnings: r.warnings, at: n };
}
const status = (items: Parameters<typeof recompute>[1], id: string) =>
  recompute(REQUEST, items).decisions.find((d) => d.id === id)!.status;
const brief = (items: Parameters<typeof recompute>[1], key: string) =>
  recompute(REQUEST, items).brief.fields.find((f) => f.key === key)!;

describe("fact values (our code, not the AI)", () => {
  it("reads dates, amounts and pages", () => {
    expect(dateValues("live by 15 January")).toEqual(["15-1"]);
    expect(dateValues("January 28th works")).toEqual(["28-1"]);
    expect(dateValues("by 28/01/2027")).toEqual(["28-1"]);
    expect(amountValues("around ₹15,000")).toEqual([15000]);
    expect(amountValues("we can do 25k")).toEqual([25000]);
    expect(amountValues("1.5 lakh max")).toEqual([150000]);
    expect(pageValues("Pages: Home, Menu and Contact").names).toEqual(["contact", "home", "menu"]);
    expect(pageValues("a 5 page website").count).toBe(5);
  });
  it("compares answers by value", () => {
    expect(compareFacts("deadline", "live by 15 January", "15th Jan is fine")).toBe("same");
    expect(compareFacts("deadline", "live by 15 January", "28 January")).toBe("different");
    expect(compareFacts("budget", "₹20,000", "around 20k")).toBe("same");
    expect(compareFacts("budget", "₹20,000", "₹25,000")).toBe("different");
    expect(compareFacts("pages", "Home, Menu and Contact", "Home, Menu, Contact and Gallery")).toBe("different");
    expect(compareFacts("budget", "tight budget", "₹25,000")).toBe("unknown");
  });
});

describe("thread replay", () => {
  it("a reply that repeats a confirmed value changes nothing", async () => {
    const a = await analyze(REQUEST, { extractor: null });
    const t = mergeThread(a.items, [await reply("Yes, 15 January is right.", 1)]);
    expect(t.events[0].find((e) => e.decision === "deadline")!.kind).toBe("same");
    expect(status(t.items, "deadline")).toBe("settled");
    expect(brief(t.items, "deadline").value).toBe("15 January");
  });

  it("a deliberate change (“instead”, “postpone”) replaces the old value, and can be undone by choosing the old one", async () => {
    const a = await analyze(REQUEST, { extractor: null });
    const r1 = await reply("Can we postpone? Let's make it 28 January instead.", 1);
    const t = mergeThread(a.items, [r1]);
    const ev = t.events[0].find((e) => e.decision === "deadline")!;
    expect(ev.kind).toBe("changed");
    expect(ev.before).toContain("15 January");
    expect(ev.after).toContain("28 January");
    expect(status(t.items, "deadline")).toBe("settled");
    expect(brief(t.items, "deadline").value).toBe("28 January");
    expect(brief(t.items, "deadline").sources).toEqual(["reply"]);
    // the user keeps the old date
    const old = t.items.find((i) => i.decision === "deadline" && !i.reply)!;
    const kept = mergeThread(a.items, [r1], { [ev.key!]: old.id });
    expect(brief(kept.items, "deadline").value).toBe("15 January");
  });

  it("a different value without change words is a conflict: both shown, brief waits, a question is asked", async () => {
    const a = await analyze(REQUEST, { extractor: null });
    const r1 = await reply("Budget is ₹25,000.", 1);
    const t = mergeThread(a.items, [r1]);
    const ev = t.events[0].find((e) => e.decision === "budget")!;
    expect(ev.kind).toBe("conflict");
    expect(status(t.items, "budget")).toBe("conflict");
    const f = brief(t.items, "budget");
    expect(f.value).toBeNull();
    expect(f.conflict).toEqual(expect.arrayContaining(["₹20,000", "₹25,000"]));
    const q = recompute(REQUEST, t.items).questions[0];
    expect(q.text).toMatch(/Earlier you said “₹20,000”, but later “₹25,000”/);
    // the user chooses the reply
    const chosen = mergeThread(a.items, [r1], { [ev.key!]: ev.itemId });
    expect(status(chosen.items, "budget")).toBe("settled");
    expect(brief(chosen.items, "budget").value).toBe("₹25,000");
  });

  it("pages: adding a page is a change in scope that the user sees", async () => {
    const a = await analyze(REQUEST, {
      extractor: fake({ projectType: "website", items: [{ decision: "pages", title: "Home, Menu and Contact", label: "confirmed", quotes: ["Pages: Home, Menu and Contact"], reason: "" }] }),
    });
    const r1 = await reply("Actually we also need a Gallery page, so pages: Home, Menu, Contact and Gallery.", 1, {
      projectType: "website",
      items: [{ decision: "pages", title: "Home, Menu, Contact and Gallery", label: "confirmed", quotes: ["pages: Home, Menu, Contact and Gallery"], reason: "" }],
    });
    const t = mergeThread(a.items, [r1]);
    expect(t.events[0].find((e) => e.decision === "pages")!.kind).toBe("changed");
    expect(brief(t.items, "pages").value).toBe("Home, Menu, Contact and Gallery");
  });

  it("undo: dropping a reply restores exactly the state before it", async () => {
    const a = await analyze(REQUEST, { extractor: null });
    const r1 = await reply("Let's change the deadline to 28 January.", 1);
    const r2 = await reply("Budget can go up to ₹30,000 now.", 2);
    const both = mergeThread(a.items, [r1, r2]);
    expect(brief(both.items, "budget").value).toBe("₹30,000");
    const undone = mergeThread(a.items, [r1]);
    expect(brief(undone.items, "budget").value).toBe("₹20,000");
    expect(brief(undone.items, "deadline").value).toBe("28 January");
    const none = mergeThread(a.items, []);
    expect(recompute(REQUEST, none.items).brief).toEqual(recompute(REQUEST, a.items).brief);
  });

  it("history shows each decision across the request and replies", async () => {
    const a = await analyze(REQUEST, { extractor: null });
    const t = mergeThread(a.items, [await reply("Please move it to 28 January.", 1), await reply("Yes, 28 January.", 2)]);
    const h = decisionHistory(t.items, "deadline");
    expect(h.map((e) => `${e.from}:${e.status}`)).toEqual(["Request:replaced", "Reply 1:current", "Reply 2:repeat"]);
  });

  it("a reply answering an open question settles it (as before)", async () => {
    const a = await analyze("We need a website for our salon.", { extractor: null });
    const r1 = await reply("We want it live by 10 March.", 1);
    const t = mergeThread(a.items, [r1]);
    expect(t.events[0].find((e) => e.decision === "deadline")!.kind).toBe("answered");
    expect(recompute(a.request, t.items).decisions.find((d) => d.id === "deadline")!.status).toBe("settled");
  });

  it("the clash question goes away once the client gives a budget, and a conflict question comes first", async () => {
    const bakery = "We need a website quickly for our bakery. It should show our menu and let customers order cakes online. We also want it on Instagram somehow. Budget is tight.";
    const a = await analyze(bakery, {
      extractor: fake({
        projectType: "website",
        items: [
          { decision: "features", title: "Menu and cake orders", label: "confirmed", quotes: ["show our menu and let customers order cakes online"], reason: "" },
          { decision: "services", title: "Instagram", label: "unclear", quotes: ["on Instagram somehow"], reason: "" },
        ],
      }),
    });
    const q0 = recompute(a.request, a.items).questions[0];
    expect(q0.id).toBe("q-tension");
    expect(q0.text).toMatch(/features you asked for/);
    expect(q0.text).not.toContain("somehow");
    const r1 = await reply("Budget is around ₹15,000.", 1);
    const t1 = mergeThread(a.items, [r1]);
    expect(recompute(a.request, t1.items).questions.some((q) => q.id === "q-tension")).toBe(false);
    const r2 = await reply("Budget is ₹25,000.", 2);
    const t2 = mergeThread(a.items, [r1, r2]);
    expect(recompute(a.request, t2.items).questions[0].text).toMatch(/Earlier you said .*₹15,000.*but later .*₹25,000/);
  });
});
