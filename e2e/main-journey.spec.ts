// The main journey a judge will take, with nobody explaining anything.
import { expect, test } from "@playwright/test";
import { analyse, fresh, sendReply } from "./helpers";

test("sample → review → brief → questions → client reply → brief updates", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await fresh(page);
  await expect(page.getByText("No sign-up and no demo account needed")).toBeVisible();

  // 1. load a sample and analyse
  await page.getByRole("button", { name: "Bakery website" }).click();
  await expect(page.locator("#req")).toHaveValue(/small bakery in Pune/);
  await page.getByRole("button", { name: "Analyse request" }).click();
  await expect(page.getByText("How we checked this").first()).toBeVisible();

  // 2. review: labels, the checklist and the clash
  await expect(page.getByRole("region", { name: "Decision checklist" })).toBeVisible();
  await expect(page.getByText("Tight budget + rush deadline")).toBeVisible();
  await expect(page.getByText(/Project type:/)).toBeVisible();

  // clicking a highlighted phrase selects its item
  await page.getByRole("button", { name: /Unclear: Budget is tight/ }).first().click();
  await expect(page.locator("li.ring-2")).toBeVisible();

  // 3. brief: only confirmed items, the rest "To be confirmed"
  await page.getByRole("tab", { name: /Brief/ }).click();
  await expect(page.getByText("To be confirmed").first()).toBeVisible();
  await page.getByRole("button", { name: "Copy brief" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Brief copied" })).toBeVisible();

  // 4. questions: the clash comes first; copy as a message
  await page.getByRole("tab", { name: /Questions/ }).click();
  await expect(page.getByText(/If the budget is tight, what matters most/)).toBeVisible();
  await page.getByRole("button", { name: /questions as a message/ }).click();
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip).toContain("1. If the budget is tight");

  // 5. client reply fills the brief
  await sendReply(page, "We want it live by 28 December. Budget is around ₹15,000. Pages: Home, Menu and Contact.");
  await expect(page.getByRole("region", { name: "What changed" })).toContainText("Deadline");
  await page.getByRole("tab", { name: /Brief/ }).click();
  await expect(page.getByRole("row", { name: /Deadline/ })).toContainText("28 December");
  await expect(page.getByRole("row", { name: /Pages/ })).toContainText("Home, Menu and Contact");
  await expect(page.getByRole("row", { name: /Deadline/ })).toContainText("from client reply 1");
});

test("the quote check can be tested live from the page", async ({ page }) => {
  await fresh(page);
  await page.getByRole("button", { name: "Clinic (fairly clear)" }).click();
  await page.getByRole("button", { name: "Analyse request" }).click();
  await page.getByRole("button", { name: /Try to fool the quote check/ }).click();
  await page.getByRole("button", { name: "Made-up words" }).click();
  await page.getByRole("button", { name: "Check it", exact: true }).click();
  await expect(page.getByText(/Couldn’t find these exact words/).first()).toBeVisible();
});

test("the user can edit, relabel and add items, and the checklist follows", async ({ page }) => {
  await fresh(page);
  await analyse(page, "We need a website for our gym in Surat.");
  await page.getByRole("button", { name: "+ Add your own item" }).click();
  await page.getByLabel("What was agreed").fill("₹40,000 agreed on the phone");
  await page.getByLabel("Topic").selectOption("budget");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("added by you").first()).toBeVisible();
  await expect(page.getByRole("button", { name: /Budget: settled/ })).toBeVisible();
});

test("share link: a read-only copy of the brief, carried inside the link", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await fresh(page);
  await analyse(page, "We need a website for our bakery before 15 January. Budget is ₹20,000. Pages: Home, Menu and Contact.");
  await page.getByRole("tab", { name: /Brief/ }).click();
  await page.getByRole("button", { name: "Copy a share link" }).click();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toMatch(/\/share#[A-Za-z0-9_-]+$/);

  const seen: string[] = [];
  page.on("request", (r) => seen.push(r.url()));
  await page.goto(link);
  await expect(page.getByText("Shared project brief · read-only")).toBeVisible();
  await expect(page.getByRole("row", { name: /Deadline/ })).toContainText("15 January");
  await expect(page.getByRole("row", { name: /Done when/ })).toContainText("To be confirmed");
  await expect(page.getByRole("region", { name: "Open questions" })).toBeVisible();
  // the brief is after “#”, which the browser never sends to a server
  const hash = link.split("#")[1];
  expect(seen.some((u) => u.includes(hash))).toBe(false);

  // a link cut short says so instead of showing a broken page
  await page.goto(link.slice(0, -10));
  await page.reload();
  await expect(page.getByText("This link doesn’t hold a brief")).toBeVisible();
});
