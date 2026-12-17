// The two places that talk to the network: the Gemini call on the server (ai.ts)
// and our own API call in the browser (net.ts). fetch is faked, so no key or network is needed.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { geminiExtractorFromEnv } from "@/lib/ai";
import { ApiError, postJSON } from "@/lib/net";

const GOOD = {
  projectType: "website",
  items: [{ decision: "deadline", title: "Deadline", label: "confirmed", quotes: ["before New Year"], reason: "Stated." }],
};

function geminiAnswer(json: unknown, extraParts: Array<{ text: string; thought?: boolean }> = []) {
  return new Response(
    JSON.stringify({ candidates: [{ content: { parts: [...extraParts, { text: typeof json === "string" ? json : JSON.stringify(json) }] } }] }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}
const status = (code: number) => new Response("busy", { status: code });

describe("Gemini call (ai.ts)", () => {
  const env = { ...process.env };
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_MODEL = "main-model";
    process.env.GEMINI_FALLBACK_MODEL = "backup-model";
    process.env.GEMINI_TIMEOUT_MS = "50";
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    process.env = { ...env };
    vi.unstubAllGlobals();
  });
  const modelOf = (call: number) => String(fetchMock.mock.calls[call][0]).match(/models\/([^:]+):/)?.[1];

  it("returns null without a key, so the app runs in rule-only mode", () => {
    delete process.env.GEMINI_API_KEY;
    expect(geminiExtractorFromEnv()).toBeNull();
  });

  it("sends the request as marked data, keeps the key out of the URL, and validates the answer", async () => {
    fetchMock.mockResolvedValueOnce(geminiAnswer(GOOD));
    const out = await geminiExtractorFromEnv()!("We need it before New Year.");
    expect(out.model).toBe("main-model");
    expect(out.result.items[0].quotes).toEqual(["before New Year"]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).not.toContain("test-key");
    expect(init.headers["x-goog-api-key"]).toBe("test-key");
    expect(JSON.parse(init.body).contents[0].parts[0].text).toContain("<request>\nWe need it before New Year.\n</request>");
  });

  it("ignores the model's 'thinking' parts", async () => {
    fetchMock.mockResolvedValueOnce(geminiAnswer(GOOD, [{ text: "let me think…", thought: true }]));
    const out = await geminiExtractorFromEnv()!("x");
    expect(out.result.items).toHaveLength(1);
  });

  it("moves straight to the backup model when the main model is busy (503 or 429)", async () => {
    fetchMock.mockResolvedValueOnce(status(503)).mockResolvedValueOnce(geminiAnswer(GOOD));
    const out = await geminiExtractorFromEnv()!("x");
    expect(out.model).toBe("backup-model");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect([modelOf(0), modelOf(1)]).toEqual(["main-model", "backup-model"]);
  });

  it("retries the main model once on a server error, then uses the backup", async () => {
    fetchMock.mockResolvedValueOnce(status(500)).mockResolvedValueOnce(status(500)).mockResolvedValueOnce(geminiAnswer(GOOD));
    const out = await geminiExtractorFromEnv()!("x");
    expect([modelOf(0), modelOf(1), modelOf(2)]).toEqual(["main-model", "main-model", "backup-model"]);
    expect(out.model).toBe("backup-model");
  });

  it("doesn't repeat a bad request (400) on the same model; tries the backup once", async () => {
    fetchMock.mockImplementation(async () => status(400));
    await expect(geminiExtractorFromEnv()!("x")).rejects.toThrow(/HTTP 400/);
    expect([modelOf(0), modelOf(1)]).toEqual(["main-model", "backup-model"]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("rejects an answer that isn't JSON, after trying every model", async () => {
    fetchMock.mockImplementation(async () => geminiAnswer("Sure! Here is the JSON you asked for"));
    await expect(geminiExtractorFromEnv()!("x")).rejects.toThrow(/not valid JSON/);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("rejects an answer that doesn't match our schema (an invented decision)", async () => {
    fetchMock.mockImplementation(async () =>
      geminiAnswer({ projectType: "website", items: [{ ...GOOD.items[0], decision: "logo-colour" }] }),
    );
    await expect(geminiExtractorFromEnv()!("x")).rejects.toThrow(/schema/);
  });

  it("gives up on a model that doesn't answer in time", async () => {
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_, reject) => init.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")))),
    );
    await expect(geminiExtractorFromEnv()!("x")).rejects.toThrow(/timed out/);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});

describe("Browser → our API (net.ts)", () => {
  afterEach(() => vi.unstubAllGlobals());
  const json = (body: unknown, code = 200) => new Response(JSON.stringify(body), { status: code });

  it("returns the answer when all is well", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ ok: 1 })));
    await expect(postJSON("/api/x", {})).resolves.toEqual({ ok: 1 });
  });

  it("explains a network failure and says the text is safe", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(postJSON("/api/x", {})).rejects.toThrow(/Your text is still here/);
  });

  it("shows the server's own message for a rate limit", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ error: "Please wait 5 minutes." }, 429)));
    await expect(postJSON("/api/x", {})).rejects.toThrow("Please wait 5 minutes.");
  });

  it("hides server details on a 500, even an HTML error page", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>Internal error</html>", { status: 500 })));
    const err = (await postJSON("/api/x", {}).catch((e: unknown) => e)) as Error;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.message).toMatch(/on our side/);
    expect(err.message).not.toMatch(/html/i);
  });

  it("shows the validation message for a bad request", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ error: "The request is empty." }, 400)));
    await expect(postJSON("/api/x", {})).rejects.toThrow("The request is empty.");
  });

  it("treats a non-JSON success as unexpected", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("ok", { status: 200 })));
    await expect(postJSON("/api/x", {})).rejects.toThrow(/unexpected answer/);
  });

  it("stops waiting after the time limit", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_, reject) => init.signal?.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")))),
      ),
    );
    await expect(postJSON("/api/x", {}, 30)).rejects.toThrow(/taking too long/);
  });
});
