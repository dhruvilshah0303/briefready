// Sharing a brief as a link: the brief is inside the link, nothing is stored on a server.
import { describe, expect, it } from "vitest";
import { decodeBrief, encodeBrief, type SharedBrief } from "@/lib/share";

const BRIEF: SharedBrief = {
  v: 1,
  title: "Website for Sweet Treats bakery",
  type: "Website",
  at: "17 Dec 2026",
  fields: [
    { label: "Deadline", value: "15 January", from: "client reply 1" },
    { label: "Budget", value: null, conflict: ["₹15,000", "₹18,000"], from: "" },
    { label: "Pages", value: "Home · Menu · Contact (हिंदी ✓)", from: "the request" },
  ],
  checklist: [{ text: "Home page", done: true }],
  questions: ["What exact date should the site be live?"],
};

describe("share link", () => {
  it("round-trips a brief, including Indian scripts and ₹", async () => {
    const hash = await encodeBrief(BRIEF);
    expect(hash).toMatch(/^[A-Za-z0-9_-]+$/); // safe in a URL
    expect(await decodeBrief(`#${hash}`)).toEqual(BRIEF);
  });
  it("is shorter than the brief itself", async () => {
    const long = { ...BRIEF, questions: Array(15).fill("What exact date should the site be live, and is that date fixed?") };
    expect((await encodeBrief(long)).length).toBeLessThan(JSON.stringify(long).length);
  });
  it("returns null for an empty, broken or edited link", async () => {
    expect(await decodeBrief("")).toBeNull();
    expect(await decodeBrief("#not-a-brief")).toBeNull();
    const hash = await encodeBrief(BRIEF);
    expect(await decodeBrief(`#${hash.slice(0, -6)}`)).toBeNull();
  });
});
