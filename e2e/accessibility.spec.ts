// Automated accessibility check (axe-core) on every main screen: no serious or critical problems allowed.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { analyse, fresh, sendReply } from "./helpers";

async function check(page: Page, where: string) {
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => `${where}: ${v.id} (${v.nodes.length}) ${v.help}`)).toEqual([]);
}

test("input screen, results tabs and the reply view pass axe (WCAG 2.1 AA, serious/critical)", async ({ page }) => {
  await fresh(page);
  await page.locator("#req").fill("Hi, this is Priya Shah. We need a website before 15 January. Budget is ₹20,000. Call 98765 43210.");
  await check(page, "input");
  await analyse(page, "Hi, this is Priya Shah. We need a website before 15 January. Budget is ₹20,000. Call 98765 43210.");
  await check(page, "review");
  await page.getByRole("tab", { name: /Brief/ }).click();
  await check(page, "brief");
  await page.getByRole("tab", { name: /Questions/ }).click();
  await check(page, "questions");
  await sendReply(page, "Budget is ₹25,000.");
  await check(page, "reply with a conflict");
  await page.goto("/privacy");
  await check(page, "privacy page");
});
