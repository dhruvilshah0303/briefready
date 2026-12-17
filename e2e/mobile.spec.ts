// The main journey on a phone-sized screen.
import { expect, test } from "@playwright/test";
import { fresh } from "./helpers";

test("phone: sample → analyse → all four steps reachable, nothing wider than the screen", async ({ page }) => {
  await fresh(page);
  await page.getByRole("button", { name: "Bakery website" }).click();
  await page.getByRole("button", { name: "Analyse request" }).click();
  await expect(page.getByRole("region", { name: "Decision checklist" })).toBeVisible();
  for (const t of [/Brief/, /Questions/, /Client reply/, /Review/]) {
    await page.getByRole("tab", { name: t }).click();
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
