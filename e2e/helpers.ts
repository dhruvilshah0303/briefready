import { expect, type Page } from "@playwright/test";

export async function fresh(page: Page) {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByRole("heading", { name: "BriefReady" })).toBeVisible();
}

export async function analyse(page: Page, text: string) {
  await page.locator("#req").fill(text);
  await page.getByRole("button", { name: "Analyse request" }).click();
  await expect(page.getByText("How we checked this").first()).toBeVisible();
}

export async function sendReply(page: Page, text: string) {
  await page.getByRole("tab", { name: /Client reply/ }).click();
  await page.locator("#reply").fill(text);
  await page.getByRole("button", { name: "Update the brief" }).click();
  await expect(page.getByRole("region", { name: "What changed" })).toBeVisible();
}
