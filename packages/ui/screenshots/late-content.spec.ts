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

  for (const then of ["comes", "Escape"])
    test(`late content: a window that is open stays on the screen while its next part loads; then ${then}`, async ({ page }) => {
      const opener = page.getByRole("button", { name: "Window with more" });
      await opener.click();
      const box = page.getByRole("dialog");
      await page.getByLabel("Name", { exact: true }).fill("Half a name");
      await page.waitForTimeout(400); // its opening movement has ended
      const stood = await box.boundingBox();
      await page.getByRole("button", { name: "Show more" }).click();
      await asked(page, "deeper");
      await page.waitForTimeout(200);
      // The page behind is dead all the while, so a person must see why.
      await expect(box).toBeVisible();
      expect(await box.boundingBox()).toEqual(stood);
      if (then === "Escape") {
        await page.keyboard.press("Escape");
        await expect(box).toHaveCount(0);
        await expect(opener).toBeFocused();
        expect(await page.evaluate(() => getComputedStyle(document.body).overflowY)).toBe("visible");
        return;
      }
      await come(page, "deeper");
      await expect(box.getByText("Deeper words")).toBeVisible();
      await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Half a name");
      await page.getByLabel("Name", { exact: true }).fill("A whole name");
    });

  test("late content: a popover that is open stays with what was written while its next part loads", async ({ page }) => {
    await page.getByRole("button", { name: "Panel with more" }).click();
    const field = page.getByLabel("First");
    await field.fill("Mine");
    await page.getByRole("button", { name: "Show more" }).click();
    await asked(page, "more");
    await expect(field).toBeVisible();
    // A press in it is not a press beside, and nothing is taken up that would be lost or done twice.
    const at = (await field.boundingBox())!;
    await page.mouse.click(at.x + 5, at.y + 5);
    await page.keyboard.type("lost");
    await expect(field).toHaveValue("Mine");
    await come(page, "more");
    await expect(page.getByText("More words")).toBeVisible();
    await expect(field).toHaveValue("Mine");
  });

  test("late content: a press on the shade closes a window that waits for its next part", async ({ page }) => {
    await page.getByRole("button", { name: "Window with more" }).click();
    await page.getByRole("button", { name: "Show more" }).click();
    await asked(page, "deeper");
    const box = (await page.getByRole("dialog").boundingBox())!;
    await page.mouse.click(box.x + 20, box.y + 20);
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.mouse.click(5, 790);
    await expect(page.locator("dialog")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Window with more" })).toBeFocused();
  });

  test("late content: the way back of a phone closes a window that waits for its next part", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "The way back is asked of Chromium here.");
    await page.getByRole("button", { name: "Window with more" }).click();
    await page.getByRole("button", { name: "Show more" }).click();
    await asked(page, "deeper");
    await page.evaluate(() => (document.querySelector("dialog") as HTMLDialogElement & { requestClose(): void }).requestClose());
    await expect(page.locator("dialog")).toHaveCount(0);
    expect(await page.evaluate(() => getComputedStyle(document.body).overflowY)).toBe("visible");
    await expect(page.getByRole("button", { name: "Window with more" })).toBeFocused();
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

  // It comes up from just below its place. Gliding is for one that stands there already: a new one would fly in from the
  // corner of the page.
  test("late content: a toast that comes, at once or late, does not glide to its place", async ({ page }) => {
    await page.addInitScript(() => {
      const slid: string[] = ((window as unknown as { slid: string[] }).slid = []);
      new MutationObserver((all) => all.forEach(({ target }) => (target as Element).matches("[data-sliding]") && slid.push(target.textContent!))).observe(document, { subtree: true, attributeFilter: ["data-sliding"] });
    });
    const slid = () => page.evaluate(() => [...new Set((window as unknown as { slid: string[] }).slid)]);
    await draw(page, "toasts");
    await expect(page.locator("[data-8gn1-toast]", { hasText: "Early news" })).toBeVisible();
    expect(await slid()).toEqual([]);
    await page.getByRole("button", { name: "Tell" }).click();
    await asked(page, "said");
    await come(page, "said");
    await expect(page.locator("[data-8gn1-toast]", { hasText: "Late news" })).toBeVisible();
    expect(await slid()).toEqual(["Early news"]);
  });
});
