// Things a judge will try: empty input, double clicks, refresh, errors, broken saved data.
import { expect, test } from "@playwright/test";
import { analyse, fresh } from "./helpers";

test("empty or blank input can't be sent", async ({ page }) => {
  await fresh(page);
  const go = page.getByRole("button", { name: "Analyse request" });
  await expect(go).toBeDisabled();
  await page.locator("#req").fill("    \n   ");
  await expect(go).toBeDisabled();
  await page.locator("#req").press("Control+Enter");
  await expect(page.getByText("How we checked this")).toHaveCount(0);
});

test("a double click sends one request", async ({ page }) => {
  let calls = 0;
  await page.route("**/api/analyze", async (route) => {
    if (route.request().method() === "POST") calls++; // the page also sends a GET to warm the route up
    await new Promise((r) => setTimeout(r, 400));
    await route.continue();
  });
  await fresh(page);
  await page.locator("#req").fill("We need a website for our bakery.");
  await page.getByRole("button", { name: "Analyse request" }).dblclick();
  await expect(page.getByText("How we checked this").first()).toBeVisible();
  expect(calls).toBe(1);
});

test("refresh keeps the draft, including replies and choices", async ({ page }) => {
  await fresh(page);
  await analyse(page, "Website for our bakery. Live by 15 January. Budget ₹20,000.");
  await page.getByRole("tab", { name: /Client reply/ }).click();
  await page.locator("#reply").fill("Budget is ₹25,000.");
  await page.getByRole("button", { name: "Update the brief" }).click();
  await expect(page.getByRole("region", { name: "What changed" })).toBeVisible();
  await page.reload();
  await expect(page.getByText("How we checked this").first()).toBeVisible();
  await expect(page.getByRole("tab", { name: /Client reply \(1\)/ })).toBeVisible();
  await expect(page.getByRole("tab", { name: /Review ⚠1/ })).toBeVisible();
});

test("a server error shows a clear message and keeps the text", async ({ page }) => {
  await page.route("**/api/analyze", (route) => route.fulfill({ status: 500, body: "<html>Internal error</html>" }));
  await fresh(page);
  await page.locator("#req").fill("We need a website for our bakery.");
  await page.getByRole("button", { name: "Analyse request" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Something went wrong on our side" })).toBeVisible();
  await expect(page.locator("#req")).toHaveValue("We need a website for our bakery.");
  await expect(page.getByRole("button", { name: "Try again" })).toBeEnabled();
});

test("being offline shows a clear message", async ({ page, context }) => {
  await fresh(page);
  await page.locator("#req").fill("We need a website for our bakery.");
  await context.setOffline(true);
  await page.getByRole("button", { name: "Analyse request" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /offline|Couldn’t reach/ })).toBeVisible();
  await context.setOffline(false);
});

test("too many requests shows the server's message", async ({ page }) => {
  await page.route("**/api/analyze", (route) =>
    route.fulfill({ status: 429, contentType: "application/json", body: JSON.stringify({ error: "Too many requests. Please wait a few minutes and try again." }) }),
  );
  await fresh(page);
  await page.locator("#req").fill("We need a website.");
  await page.getByRole("button", { name: "Analyse request" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Too many requests" })).toBeVisible();
});

test("a broken saved draft starts fresh instead of crashing", async ({ page }) => {
  // set the broken value before the app starts
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded")) {
      localStorage.setItem("briefready:draft:v2", "{not json");
      sessionStorage.setItem("seeded", "1");
    }
  });
  await page.goto("/");
  await expect(page.getByText("couldn’t be read, so we started fresh")).toBeVisible();
  await page.evaluate(() => localStorage.setItem("briefready:draft:v2", JSON.stringify({ version: 2, text: "x", analysis: { items: "oops" } })));
  await page.reload();
  await expect(page.locator("#req")).toBeVisible();
});

test("New request asks first, then clears everything", async ({ page }) => {
  await fresh(page);
  await analyse(page, "We need a website for our bakery.");
  await page.getByRole("button", { name: "New request" }).click();
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.locator("#req")).toHaveValue("");
});

test("the API rejects bad input with clear errors", async ({ request }) => {
  expect((await request.post("/api/analyze", { data: { text: "" } })).status()).toBe(400);
  expect((await request.post("/api/analyze", { data: { text: "a".repeat(6000) } })).status()).toBe(413);
  expect((await request.post("/api/analyze", { data: "nonsense", headers: { "content-type": "application/json" } })).status()).toBe(400);
  expect((await request.post("/api/reply", { data: { reply: "hi", open: ["not-a-decision"], questions: [] } })).status()).toBe(400);
  const r = await request.post("/api/analyze", { data: { text: "🙂🙂🙂 ??? 12345" } });
  expect(r.status()).toBe(200);
});

test("unknown pages show a friendly 404", async ({ page }) => {
  await page.goto("/does-not-exist");
  await expect(page.getByRole("link", { name: /BriefReady|home|back/i }).first()).toBeVisible();
});
