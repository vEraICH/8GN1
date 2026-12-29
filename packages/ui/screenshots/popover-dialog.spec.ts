import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import type { Case } from "./popover-dialog.page";

// A dialog that is written inside a popover. The browser puts a modal dialog above everything and closes every popover
// that does not hold it, so only a real one can say whether the popover stays.
const drawn = `/@fs${join(import.meta.dirname, "popover-dialog.page.tsx")}`;

async function draw(page: Page, it: Case) {
  const faults: string[] = [];
  page.on("pageerror", (error) => faults.push(error.message));
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./popover-dialog.page")).draw(one), [drawn, it] as const);
  return faults;
}
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const more = (page: Page) => page.getByRole("dialog", { name: "More" });
const rename = (page: Page) => page.getByRole("dialog", { name: "Rename it" });
const name = (page: Page) => page.getByRole("textbox", { name: "Name" });
const press = async (page: Page) => {
  await button(page, "More").click();
  await button(page, "Rename").click();
  await expect(name(page)).toBeFocused();
  // What the browser closes by itself has had its time.
  await page.waitForTimeout(100);
  await expect(more(page)).toBeVisible();
};
const escape = (page: Page) => page.keyboard.press("Escape");
/** The dialog has gone, and the popover is as it was, with the focus on the dialog's button. */
const back = async (page: Page) => {
  await expect(rename(page)).toHaveCount(0);
  await page.waitForTimeout(100);
  await expect(more(page)).toBeVisible();
  await expect(button(page, "Rename")).toBeFocused();
};
const ways = {
  Escape: escape,
  "its Cancel button": (page: Page) => button(page, "Cancel").click(),
  "a press on the shade": (page: Page) => page.mouse.click(5, 5),
};

for (const around of [undefined, "dialog", "form"] as const) {
  for (const [called, way] of Object.entries(ways)) {
    test(`popover dialog${around ? `, in a ${around}` : ""}: it stays, and ${called} closes it alone`, async ({ page }) => {
      const faults = await draw(page, { around, strict: true });
      await press(page);
      await rename(page).getByRole("heading").click();
      await expect(more(page)).toBeVisible();
      await way(page);
      await back(page);
      // It can be asked for again.
      await button(page, "Rename").click();
      await expect(name(page)).toBeFocused();
      await escape(page);
      await back(page);
      // The next Escape closes the popover.
      await escape(page);
      await expect(more(page)).toHaveCount(0);
      await expect(button(page, "More")).toBeFocused();
      if (around === "dialog") await expect(page.getByRole("dialog", { name: "Around" })).toBeVisible();
      if (around === "form") await expect(page.locator("output")).toHaveText("0");
      expect(faults).toEqual([]);
    });
  }
}

const inside = {
  "a popover": { opens: "Colour", there: (page: Page) => page.getByRole("dialog", { name: "Colours" }) },
  "a menu": { opens: "Kind", there: (page: Page) => page.getByRole("menu") },
  "a second dialog": { opens: "Delete", there: (page: Page) => page.getByRole("dialog", { name: "Delete it?" }) },
};
for (const [called, it] of Object.entries(inside)) {
  test(`popover dialog: ${called} in it opens and closes, one thing at a time`, async ({ page }) => {
    await draw(page, {});
    await press(page);
    await button(page, it.opens).click();
    await expect(it.there(page)).toBeVisible();
    await escape(page);
    await expect(it.there(page)).toHaveCount(0);
    await expect(rename(page)).toBeVisible();
    await expect(button(page, it.opens)).toBeFocused();
    await escape(page);
    await back(page);
  });
}

test("popover dialog: open from the start, it is seen over its open popover", async ({ page }) => {
  const faults = await draw(page, { atOnce: true, strict: true });
  await expect(name(page)).toBeFocused();
  await expect(more(page)).toBeVisible();
  await escape(page);
  await expect(rename(page)).toHaveCount(0);
  await expect(more(page)).toBeVisible();
  expect(faults).toEqual([]);
});

for (const takenAway of ["at once", "later"] as const) {
  test(`popover dialog: when its button goes ${takenAway}, the popover's button gets the focus`, async ({ page }) => {
    await draw(page, { takenAway });
    await button(page, "More").click();
    await button(page, "Rename").click();
    await expect(name(page)).toBeFocused();
    await expect(button(page, "Rename")).toHaveCount(0);
    await escape(page);
    await expect(rename(page)).toHaveCount(0);
    await expect(button(page, "More")).toBeFocused();
    await expect(more(page)).toBeVisible();
  });
}

// `PopoverClose` in the dialog closes the popover, and the dialog is a part of what is in it.
test("popover dialog: when the popover is closed, the dialog goes with it and the page is free again", async ({ page }) => {
  await draw(page, { strict: true });
  await press(page);
  await button(page, "Done with both").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(button(page, "More")).toBeFocused();
  expect(await page.evaluate(() => document.body.style.overflow + document.documentElement.style.overflow)).toBe("");
  await press(page);
});

test("popover dialog: in the shell's folded panel it stays, and closes alone", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const faults = await draw(page, { around: "shell", strict: true });
  const panel = page.getByRole("group", { name: "More" });
  await button(page, "More").click();
  await button(page, "Rename").click();
  await expect(name(page)).toBeFocused();
  await escape(page);
  await expect(rename(page)).toHaveCount(0);
  await expect(panel).toBeVisible();
  await expect(button(page, "Rename")).toBeFocused();
  await escape(page);
  await expect(panel).toHaveCount(0);
  await expect(button(page, "More")).toBeFocused();
  expect(faults).toEqual([]);
});

test("popover dialog: in a form, nothing in it sends that form, and Enter in a field presses no button", async ({ page }) => {
  const faults = await draw(page, { fields: true });
  const log = page.locator("output");
  await button(page, "More").click();
  await button(page, "Delete").click();
  await button(page, "Cancel").click();
  await button(page, "Delete").click();
  await button(page, "Yes").click();
  await expect(log).toHaveText("yes");
  await escape(page);
  await button(page, "Edit").click();
  // As in a dialog on the page, where the fields belong to no form: Enter does nothing.
  for (const field of ["Title", "Note"]) {
    await page.getByRole("textbox", { name: field }).fill("Harbour");
    await page.keyboard.press("Enter");
  }
  await expect(log).toHaveText("yes");
  await page.getByRole("textbox", { name: "Colour" }).fill("red");
  await page.keyboard.press("Enter");
  await expect(log).toHaveText("yes own");
  await button(page, "Remove").click();
  await expect(log).toHaveText("yes own removed");
  // The panel's way of setting text is not the dialog's.
  const set = await page.getByRole("dialog", { name: "Edit it" }).evaluate((el) => {
    const is = getComputedStyle(el);
    return [is.whiteSpace, is.fontStyle, is.textTransform, is.cursor];
  });
  expect(set).toEqual(["normal", "normal", "none", "auto"]);
  expect(faults).toEqual([]);
});
