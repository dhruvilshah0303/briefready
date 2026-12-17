import { describe, expect, it } from "vitest";
import fixture from "../fixtures/live-gemini-bakery.json";
import { analyze, recompute } from "@/lib/analyze";
import { analyzeReply } from "@/lib/reply";
import type { AiResult, Extractor } from "@/lib/ai";

// Replays REAL Gemini output recorded from the live site through our checks.
const replay = (r: unknown): Extractor => async () => ({ result: r as AiResult, model: fixture.model });

describe("real Gemini output, replayed (live site, 2026-12-10)", () => {
  it("keeps every Confirmed item backed by a quote found in the request", async () => {
    const a = await analyze(fixture.request, { extractor: replay(fixture.requestSuggestions) });
    expect(a.mode).toBe("ai");
    for (const i of a.items.filter((x) => x.label === "confirmed")) {
      expect(i.verified, i.title).toBe(true);
      expect(i.spans.length).toBeGreaterThan(0);
    }
    // the AI's unverifiable "Build a modern website" is replaced by the verified rule deliverable
    expect(a.items.filter((i) => i.decision === "deliverable").map((i) => i.title)).toEqual(["Website"]);
    expect(a.brief.fields.find((f) => f.key === "deadline")!.value).toBeNull();
  });

  it("settles deadline, budget, pages and payments from the real reply", async () => {
    const a = await analyze(fixture.request, { extractor: replay(fixture.requestSuggestions) });
    const open = a.decisions.filter((d) => d.status !== "settled").map((d) => d.id);
    const r = await analyzeReply(fixture.reply, open, a.questions.map((q) => q.text), { extractor: replay(fixture.replySuggestions) });
    const after = recompute(a.request, [...a.items, ...r.items]);
    const status = (id: string) => after.decisions.find((d) => d.id === id)!.status;
    for (const id of ["deadline", "budget", "pages", "services"]) expect(status(id), id).toBe("settled");
    // Gemini titled the pages item “Required pages”; the brief must show the client's actual pages
    expect(after.brief.fields.find((f) => f.key === "pages")!.value).toBe("Home, Menu and Contact");
  });
});
