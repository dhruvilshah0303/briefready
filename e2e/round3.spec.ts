// The three Round 3 improvements, end to end.
import { expect, test } from "@playwright/test";
import { analyse, fresh, sendReply } from "./helpers";

const REQUEST =
  "Hi, this is Priya Shah from Sweet Treats bakery in Vadodara. We need a website before 15 January. Budget is ₹20,000. Pages: Home, Menu and Contact. Call me on 98765 43210 or mail priya@sweettreats.in.";

test.describe("Improvement 3 · Privacy Shield", () => {
  test("personal details never leave the browser, but the user still sees them", async ({ page }) => {
    const sent: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/api/") && r.method() === "POST") sent.push(r.postData() ?? "");
    });
    await fresh(page);
    await page.locator("#req").fill(REQUEST);
    const shield = page.getByRole("region", { name: "Privacy Shield" });
    await expect(shield).toContainText("will hide 3 of 3 personal details");
    await shield.getByText("See exactly what will be sent").click();
    await expect(shield).toContainText("Call me on [PHONE 1] or mail [EMAIL 1]");
    await page.getByRole("button", { name: "Analyse request" }).click();
    await expect(page.getByText("How we checked this").first()).toBeVisible();

    // the user's screen shows the real details, marked as hidden from the AI
    const request = page.getByRole("region", { name: "Original request" });
    await expect(request).toContainText("98765 43210");
    await expect(request.locator(".pii").first()).toBeVisible();

    // a reply with the same phone number is masked with the same placeholder
    await sendReply(page, "Sure. Call Priya on 98765 43210 after 6pm.");
    const all = sent.join("\n");
    expect(all).toContain("[PHONE 1]");
    for (const secret of ["98765", "43210", "priya@sweettreats.in", "Priya Shah", "Priya on"]) expect(all).not.toContain(secret);
  });

  test("a detail that isn't personal can be shown to the AI", async ({ page }) => {
    const sent: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/api/analyze")) sent.push(r.postData() ?? "");
    });
    await fresh(page);
    await page.locator("#req").fill("Dr. Mehta will approve the design. Website for our clinic.");
    await page.getByRole("checkbox", { name: /Name: Mehta/ }).uncheck();
    await page.getByRole("button", { name: "Analyse request" }).click();
    await expect(page.getByText("How we checked this").first()).toBeVisible();
    expect(sent.join()).toContain("Dr. Mehta");
  });
});

test.describe("Improvement 1 · Client-Reply Round Trip v2", () => {
  test("a deliberate change is applied and can be reversed; a conflict waits for the user's choice", async ({ page }) => {
    await fresh(page);
    await analyse(page, REQUEST);
    await sendReply(page, "Sorry, we need to postpone. Let's make it 28 January instead. Budget is ₹25,000.");
    const changed = page.getByRole("region", { name: "What changed" });
    await expect(changed.getByRole("group", { name: "Deadline: changed" })).toBeVisible();
    await expect(changed.getByRole("group", { name: "Budget: conflict" })).toBeVisible();

    // the brief waits for the conflict, the deadline follows the change
    await page.getByRole("tab", { name: /Brief/ }).click();
    await expect(page.getByRole("row", { name: /Budget/ })).toContainText("Conflict");
    await expect(page.getByRole("row", { name: /Deadline/ })).toContainText("28 January");

    // the first question asks which budget stands
    await page.getByRole("tab", { name: /Questions/ }).click();
    await expect(page.getByText(/Earlier you said “₹20,000”, but later “₹25,000”/)).toBeVisible();

    // choose in Review
    await page.getByRole("tab", { name: /Review/ }).click();
    const conflict = page.getByRole("group", { name: "Budget: conflict" });
    await conflict.getByRole("button", { name: "Use this" }).last().click();
    await page.getByRole("tab", { name: /Brief/ }).click();
    await expect(page.getByRole("row", { name: /Budget/ })).toContainText("₹25,000");

    // reverse the deadline change: keep the original date
    await page.getByRole("tab", { name: /Client reply/ }).click();
    await page.getByRole("group", { name: "Deadline: changed" }).getByRole("button", { name: "Use this instead" }).click();
    await page.getByRole("tab", { name: /Brief/ }).click();
    await expect(page.getByRole("row", { name: /Deadline/ })).toContainText("15 January");
  });

  test("history shows each answer, and undo restores the brief exactly", async ({ page }) => {
    await fresh(page);
    await analyse(page, REQUEST);
    await sendReply(page, "Please move the deadline to 28 January.");
    await expect(page.getByRole("region", { name: "History by decision" })).toContainText("Reply 1:");
    // answered words are highlighted in the reply
    await expect(page.getByRole("region", { name: "Replies so far" }).locator("mark").first()).toBeVisible();

    await page.getByRole("button", { name: "↶ Undo reply" }).click();
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(page.getByRole("region", { name: "Replies so far" })).toHaveCount(0);
    await page.getByRole("tab", { name: /Brief/ }).click();
    await expect(page.getByRole("row", { name: /Deadline/ })).toContainText("15 January");
  });

  test("a reply that drops something replaces it with “Not needed”, and the user can keep it", async ({ page }) => {
    await fresh(page);
    await analyse(page, REQUEST);
    // something agreed on a call, added by the user
    await page.getByRole("button", { name: "+ Add your own item" }).click();
    await page.getByLabel("What was agreed").fill("Home delivery");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await sendReply(page, "We don't need home delivery any more, only pickup.");
    const removed = page.getByRole("region", { name: "What changed" }).getByRole("group", { name: "Features: removed" });
    await expect(removed).toBeVisible();
    await page.getByRole("tab", { name: /Brief/ }).click();
    await expect(page.getByRole("row", { name: /Features/ })).toContainText("Not needed: Home delivery");
    // keep it after all
    await page.getByRole("tab", { name: /Client reply/ }).click();
    await removed.getByRole("button", { name: "Use this instead" }).click();
    await page.getByRole("tab", { name: /Brief/ }).click();
    await expect(page.getByRole("row", { name: /Features/ })).not.toContainText("Not needed");
    await expect(page.getByRole("row", { name: /Features/ })).toContainText("Home delivery");
  });

  test("the same reply can't be added twice", async ({ page }) => {
    await fresh(page);
    await analyse(page, REQUEST);
    await sendReply(page, "Budget is ₹20,000.");
    await page.locator("#reply").fill("Budget is ₹20,000.");
    await page.getByRole("button", { name: "Update the brief" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "already added" })).toBeVisible();
  });
});

test.describe("Improvement 2 · checklists per project type", () => {
  test("an app request uses the app checklist; the user can switch the type", async ({ page }) => {
    await fresh(page);
    await analyse(page, "We need an Android app for our gym. Members should log in with OTP. Budget ₹60,000.");
    await expect(page.getByLabel("Project type:")).toHaveValue("app");
    await expect(page.getByText(/Chosen from the client’s words “Android app”/)).toBeVisible();
    const map = page.getByRole("region", { name: "Decision checklist" });
    await expect(map).toContainText("Platforms");
    await expect(map).toContainText("Admin panel");
    await page.getByRole("tab", { name: /Questions/ }).click();
    await expect(page.locator("body")).not.toContainText("the website");

    await page.getByLabel("Project type:").selectOption("store");
    await page.getByRole("tab", { name: /Review/ }).click();
    await expect(map).toContainText("Shipping and delivery");
    await expect(page.getByText("Changed by you.")).toBeVisible();
  });

  test("business-type questions appear for the kind of business", async ({ page }) => {
    await fresh(page);
    await analyse(page, "We need a website for our beauty salon in Anand. Budget ₹15,000.");
    await page.getByRole("tab", { name: /Questions/ }).click();
    await expect(page.getByText("For salons and beauty").first()).toBeVisible();
  });
});

test.describe("Changes from Round 3 user testing (session 1)", () => {
  test("privacy explained before pasting; Copy brief at the top; question editing and undo easy to find", async ({ page }) => {
    await fresh(page);
    await page.getByText("Is it safe to paste a real client message?").click();
    await expect(page.getByText("Stays in your browser")).toBeVisible();
    await analyse(page, REQUEST);

    await page.getByRole("tab", { name: /Brief/ }).click();
    const copy = await page.getByRole("button", { name: "Copy brief" }).boundingBox();
    const table = await page.getByRole("row", { name: /Deadline/ }).boundingBox();
    expect(copy!.y).toBeLessThan(table!.y);

    await page.getByRole("tab", { name: /Questions/ }).click();
    await expect(page.getByText("You can edit, reorder (↑ ↓) or remove any question")).toBeVisible();

    await sendReply(page, "Sorry, we need to postpone. Let's make it 28 January instead.");
    const changed = page.getByRole("region", { name: "What changed" });
    await expect(changed.getByText("so the newer answer is used")).toBeVisible();
    await changed.getByRole("button", { name: "↶ Undo this reply" }).click();
    await changed.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(page.getByRole("region", { name: "Replies so far" })).toHaveCount(0);
  });
});

test.describe("Changes from Round 3 user testing (session 2)", () => {
  test("examples for Changed/Conflict, own questions, Save as PDF, full data-handling page", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await fresh(page);
    await analyse(page, REQUEST);

    // own question goes first and is part of the copied message
    await page.getByRole("tab", { name: /Questions/ }).click();
    await page.getByRole("button", { name: "+ Add your own question" }).click();
    await page.getByLabel(/Your question/).fill("Which colours and fonts does your brand already use?");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByText("Added by you")).toBeVisible();
    await page.getByRole("button", { name: /questions as a message/ }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("1. Which colours and fonts does your brand already use?");

    // a clearly named PDF option; the printed copy has a title and the open questions
    await page.getByRole("tab", { name: /Brief/ }).click();
    await expect(page.getByRole("button", { name: "Save as PDF" })).toBeVisible();
    await expect(page.getByText("Project brief · draft")).toBeHidden();
    await page.emulateMedia({ media: "print" });
    await expect(page.getByText("Project brief · draft")).toBeVisible();
    await expect(page.getByText("Which colours and fonts does your brand already use?")).toBeVisible();
    await page.emulateMedia({ media: "screen" });

    // examples beside the terms
    await page.getByRole("tab", { name: /Client reply/ }).click();
    const note = page.getByRole("note", { name: "What Changed, Conflict and Removed mean" });
    await expect(note).toContainText("15 February instead");
    await expect(note).toContainText("budget is ₹18,000");

    // detailed data handling
    await page.goto("/privacy");
    await expect(page.getByRole("heading", { name: "How BriefReady handles your data" })).toBeVisible();
    await expect(page.getByText("It can miss things:")).toBeVisible();
  });
});
