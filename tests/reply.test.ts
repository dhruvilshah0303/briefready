import { describe, expect, it } from "vitest";
import { analyze, recompute } from "@/lib/analyze";
import { analyzeReply } from "@/lib/reply";
import { SAMPLES } from "@/lib/samples";
import type { AiResult, Extractor } from "@/lib/ai";

const bakery = SAMPLES.find((s) => s.id === "bakery")!.text;
const fake = (result: AiResult): Extractor => async () => ({ result, model: "fake-model" });

describe("client-reply round trip (Improvement ③)", () => {
  it("settles deadline and budget from explicit facts in the reply (rule-only mode)", async () => {
    const a = await analyze(bakery, { extractor: null });
    const open = a.decisions.filter((d) => d.status !== "settled").map((d) => d.id);
    const r = await analyzeReply("We need it live by 28 December. Budget is around ₹15,000.", open, [], { extractor: null });
    expect(r.items.every((i) => i.source === "reply")).toBe(true);
    const after = recompute(a.request, [...a.items, ...r.items]);
    const status = (id: string) => after.decisions.find((d) => d.id === id)!.status;
    expect(status("deadline")).toBe("settled");
    expect(status("budget")).toBe("settled");
    expect(after.brief.fields.find((f) => f.key === "deadline")!.sources).toContain("reply");
  });

  it("checks AI quotes against the reply text, not the request", async () => {
    const r = await analyzeReply(
      "Home, Menu and Contact pages please. Online payment is not needed.",
      ["pages", "services"],
      ["Which pages do you need?"],
      {
        extractor: fake({
          projectType: "website",
          items: [
            { decision: "pages", title: "Home, Menu and Contact pages", label: "confirmed", quotes: ["Home, Menu and Contact pages"], reason: "" },
            // quote from the original request, not the reply: must not confirm anything
            { decision: "services", title: "Instagram feed", label: "confirmed", quotes: ["on Instagram somehow"], reason: "" },
          ],
        }),
      },
    );
    expect(r.items.find((i) => i.decision === "pages")!.label).toBe("confirmed");
    expect(r.items.find((i) => i.title === "Instagram feed")!.label).toBe("unclear");
  });

  it("keeps answers about decisions that were already settled, so a change can be detected (Round Trip v2)", async () => {
    const r = await analyzeReply("It's a website. Budget ₹10,000.", ["deadline"], [], { extractor: null });
    expect(r.items.some((i) => i.decision === "budget" && i.label === "confirmed")).toBe(true);
    expect(r.items.some((i) => i.decision === "deliverable")).toBe(false);
  });
});

describe("visibility of the quote check and deliverable fallback", () => {
  it("marks downgraded AI items and counts them", async () => {
    const a = await analyze(bakery, {
      extractor: fake({
        projectType: "website",
        items: [
          { decision: "features", title: "Menu", label: "confirmed", quotes: ["show our menu"], reason: "" },
          { decision: "features", title: "Free home delivery", label: "confirmed", quotes: ["free home delivery"], reason: "" },
        ],
      }),
    });
    expect(a.stats.aiSuggested).toBe(2);
    expect(a.stats.verifiedQuotes).toBe(1);
    expect(a.stats.downgraded).toBe(1);
    expect(a.items.find((i) => i.title === "Free home delivery")!.downgraded).toBe(true);
  });

  it("adds the deliverable with a rule when the AI leaves it out", async () => {
    const a = await analyze(bakery, {
      extractor: fake({ projectType: "website", items: [{ decision: "features", title: "Menu", label: "confirmed", quotes: ["show our menu"], reason: "" }] }),
    });
    const d = a.items.find((i) => i.decision === "deliverable");
    expect(d?.label).toBe("confirmed");
    expect(d?.source).toBe("rules");
    expect(a.brief.fields.find((f) => f.key === "deliverables")!.value).toBe("Website");
  });
});

describe("rule-only replies", () => {
  it("a sentence that is already a confirmed answer isn't reused as a vague mention of another topic", async () => {
    const r = await analyzeReply("Pages: Home, Menu and Contact. We will send all the photos.", [], ["features", "content", "pages"], { extractor: null });
    expect(r.items.find((i) => i.decision === "features")).toBeUndefined();
    expect(r.items.find((i) => i.decision === "pages")?.label).toBe("confirmed");
  });
});
