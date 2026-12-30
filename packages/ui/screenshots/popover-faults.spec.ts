import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import type { Case } from "./popover-faults.page";

// Small faults beside the focus of a popover (#482). The browser closes the panel by a press and by Escape, and gives the
// focus back by itself, and only a real one does both. Nothing here depends on the width, so one of the two runs it.
const drawn = `/@fs${join(import.meta.dirname, "popover-faults.page.tsx")}`;
test.skip(({ viewport }) => viewport!.width < 640, "Once is enough.");

async function draw(page: Page, it: Case) {
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./popover-faults.page")).draw(one), [drawn, it] as const);
  await expect(open(page)).toBeVisible();
}
const open = (page: Page) => page.locator("[data-8gn1-popover-trigger]");
const panel = (page: Page) => page.getByRole("dialog", { name: "Filters" });
const words = (page: Page) => page.getByRole("textbox", { name: "Words" });
/** What the browser does by itself after a press or a key has happened. */
const settle = (page: Page) => page.waitForTimeout(100);

for (const dialog of [false, true]) {
  const where = dialog ? "in a dialog" : "on the page";

  test(`popover faults: a press on nothing tells an owner that keeps it open once, ${where}`, async ({ page }) => {
    await draw(page, { kind: "keeps", dialog });
    await open(page).click();
    await expect(words(page)).toBeFocused();
    await page.getByText("Empty place").click();
    await settle(page);
    expect(await page.evaluate(() => window.told)).toEqual([false]);
    await expect(panel(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await settle(page);
    expect(await page.evaluate(() => window.told)).toEqual([false, false]);
  });

  test(`popover faults: after Escape the button has the focus, when the field that had it has gone, ${where}`, async ({ page }) => {
    await draw(page, { kind: "changes", dialog });
    await open(page).click();
    await expect(words(page)).toBeFocused();
    await page.evaluate(() => window.takeField());
    await expect(words(page)).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(panel(page)).toHaveCount(0);
    await expect(open(page)).toBeFocused();
  });
}

test("popover faults: a disabled button leaves the focus to the dialog around it", async ({ page }) => {
  await draw(page, { kind: "changes", dialog: true });
  await open(page).click();
  await expect(words(page)).toBeFocused();
  await page.evaluate(() => window.disable());
  await expect(open(page)).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await settle(page);
  await expect(page.getByRole("dialog", { name: "Around" })).toBeFocused();
});

test("popover faults: a press on the words of a label puts the focus in the panel", async ({ page }) => {
  await draw(page, { kind: "label" });
  await page.getByText("Label words").click({ position: { x: 5, y: 5 } });
  await settle(page);
  await expect(words(page)).toBeFocused();
});

test("popover faults: a tooltip around all of it leaves the first Escape to the panel", async ({ page }) => {
  await draw(page, { kind: "hint" });
  await open(page).click();
  await expect(words(page)).toBeFocused();
  await settle(page);
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
});
