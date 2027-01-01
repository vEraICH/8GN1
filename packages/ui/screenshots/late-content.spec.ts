import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";

// Content that loads late, in every kind of panel (#758). Where the focus goes and what is seen, only a browser says.
const drawn = `/@fs${join(import.meta.dirname, "late-content.page.tsx")}`;

const come = (page: Page, name: string) => page.evaluate((name) => window.come[name]!(), name);
const asked = (page: Page, name: string) => page.waitForFunction((name) => Boolean(window.come?.[name]), name);

test.describe("late content", () => {
  let errors: string[];
  test.beforeEach(async ({ page }, info) => {
    test.skip(info.project.name === "phone", "Pointer and keys.");
    errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    await page.goto("/");
    await page.evaluate(async (from) => ((await import(from)) as typeof import("./late-content.page")).draw(), drawn);
    await expect(page.getByText("The page")).toBeVisible();
  });
  /** Nothing broke, and the page was never put away. */
  test.afterEach(async ({ page }, info) => {
    if (info.project.name === "phone") return;
    await expect(page.getByText("The app is loading")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("late content: a sweep over five triggers shows the tooltip of the last one, when it has come", async ({ page }) => {
    for (const n of [1, 2, 3, 4, 5]) await page.getByRole("button", { name: `Tool ${n}` }).hover();
    await asked(page, "words");
    await expect(page.getByText("The page")).toBeVisible();
    await come(page, "words");
    await expect(page.getByRole("tooltip").filter({ visible: true })).toHaveText("Late words");
  });

  test("late content: a hover card left while it loads does not come, and comes on the way back", async ({ page }) => {
    await page.getByRole("link", { name: "Card" }).hover();
    await asked(page, "words");
    await page.getByText("The page").hover();
    await page.waitForTimeout(500);
    await come(page, "words");
    await page.waitForTimeout(300);
    await expect(page.getByText("Late words")).toHaveCount(0);
    await page.getByRole("link", { name: "Card" }).hover();
    await expect(page.getByText("Late words")).toBeVisible();
  });

  test("late content: a menu opened by the keyboard gives its first item the focus when it comes", async ({ page }) => {
    await page.getByRole("button", { name: "Menu" }).focus();
    await page.keyboard.press("Enter");
    await asked(page, "items");
    await page.keyboard.press("ArrowDown"); // fast: before it is there
    await expect(page.getByRole("button", { name: "Menu" })).toBeFocused();
    await come(page, "items");
    await expect(page.getByRole("menuitem", { name: "Late item" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Menu" })).toBeFocused();
  });

  for (const [what, name] of [
    ["Menu", "items"],
    ["Panel", "form"],
    ["Window", "asked"],
  ] as const)
    test(`late content: ${what} closed by Escape while it loads does not come, and opens again`, async ({ page }) => {
      await page.getByRole("button", { name: what, exact: true }).click();
      await asked(page, name);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("button", { name: what, exact: true })).toBeFocused();
      await expect(page.getByRole("button", { name: what, exact: true })).not.toHaveAttribute("aria-expanded", "true");
      await come(page, name);
      await page.waitForTimeout(300);
      await expect(page.getByText(/Late|Asked/)).toHaveCount(0);
      await page.getByRole("button", { name: what, exact: true }).click();
      await expect(page.getByRole(what === "Menu" ? "menu" : "dialog")).toBeVisible();
    });

  test("late content: a press elsewhere closes a popover that still loads, and the next one opens over it", async ({ page }) => {
    const panel = page.getByRole("button", { name: "Panel", exact: true });
    await panel.click();
    await asked(page, "form");
    await page.getByRole("button", { name: "Menu" }).click();
    await expect(panel).toHaveAttribute("aria-expanded", "false");
    await asked(page, "items");
    await come(page, "form");
    await come(page, "items");
    await expect(page.getByRole("menu")).toBeVisible();
    await expect(page.getByLabel("Late field")).toHaveCount(0);
  });

  test("late content: the popover and the dialog take the focus when they come", async ({ page }) => {
    await page.getByRole("button", { name: "Panel", exact: true }).click();
    await asked(page, "form");
    await come(page, "form");
    await expect(page.getByLabel("Late field")).toBeFocused();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Window", exact: true }).click();
    await asked(page, "asked");
    await come(page, "asked");
    await expect(page.getByLabel("Dialog field")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Window", exact: true })).toBeFocused();
  });

  test("late content: the field keeps the focus and its typed letters while its list loads", async ({ page }) => {
    await asked(page, "choice");
    const field = page.getByRole("combobox", { name: "Fruit" });
    await field.click();
    await field.pressSequentially("cho");
    await expect(page.getByText("The page")).toBeVisible();
    await come(page, "choice");
    await expect(page.getByRole("option", { name: "Late choice" })).toBeVisible();
    await expect(field).toBeFocused();
    await expect(field).toHaveValue("cho");
  });

  for (const [opener, panel, name, words] of [
    ["Panel with more", "With more", "more", "More words"],
    ["Window with more", "With more", "deeper", "Deeper words"],
  ] as const)
    test(`late content: what ${opener} loads while it is open comes, and the focus is where it was`, async ({ page }) => {
      await page.getByRole("button", { name: opener }).click();
      const button = page.getByRole("button", { name: "Show more" });
      await button.focus();
      await page.keyboard.press("Enter");
      await asked(page, name);
      await expect(page.getByText("The page")).toBeVisible();
      await come(page, name);
      await expect(page.getByRole("dialog", { name: panel }).getByText(words)).toBeVisible();
      await expect(button).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(page.getByRole("button", { name: opener })).toBeFocused();
    });
});

test.describe("late content in a toast", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name === "phone", "One width is enough."));

  const draw = async (page: Page, what: "toasts") => {
    await page.goto("/");
    await page.evaluate(async ([from, what]) => ((await import(from as string)) as typeof import("./late-content.page")).draw(what as "toasts"), [drawn, what] as const);
    await expect(page.getByText("The page")).toBeVisible();
  };

  test("late content: a toast comes with its words, and the one before it does not jump or hide", async ({ page }) => {
    await draw(page, "toasts");
    const first = page.locator("[data-8gn1-toast]", { hasText: "Early news" });
    await expect(first).toBeVisible();
    await page.waitForTimeout(600); // its coming in has ended
    const stood = await first.boundingBox();
    await page.getByRole("button", { name: "Tell" }).click();
    await asked(page, "said");
    await page.waitForTimeout(300);
    await expect(page.getByText("The page")).toBeVisible();
    await expect(page.locator("[data-8gn1-toast]").filter({ visible: true })).toHaveCount(1);
    expect(await first.boundingBox()).toEqual(stood);
    await come(page, "said");
    await expect(page.locator("[data-8gn1-toast]", { hasText: "Late news" })).toBeVisible();
    await expect(first).toHaveAttribute("data-behind", "true");
  });

});
