// The saved draft: a refresh must never lose work, and a broken draft must never break the app.
import { describe, expect, it } from "vitest";
import { EMPTY, readDraft } from "@/lib/draft";

describe("saved draft", () => {
  it("reads back a good draft and fills in fields added later", () => {
    const { userChecks: _drop, ...older } = { ...EMPTY, text: "Need a site" };
    const d = readDraft(JSON.stringify(older));
    expect(d?.text).toBe("Need a site");
    expect(d?.userChecks).toEqual([]);
  });
  it("ignores nothing, broken JSON, old versions and hand-edited drafts", () => {
    expect(readDraft(null)).toBeNull();
    expect(readDraft("{not json")).toBeNull();
    expect(readDraft(JSON.stringify({ ...EMPTY, version: 1 }))).toBeNull();
    expect(readDraft(JSON.stringify({ ...EMPTY, items: "oops" }))).toBeNull();
    expect(readDraft(JSON.stringify({ ...EMPTY, analysis: { request: 5, items: [] } }))).toBeNull();
  });
});
