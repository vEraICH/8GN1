import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import type { Case } from "./popover-unseen.page";

// `showModal()` closes the popovers that are open, and Safari's engine tells nobody: the panel counts as open and is not
// there. Only a real browser does this, so only a real one can say. The workflow runs Chromium: run it in WebKit too.
const drawn = `/@fs${join(import.meta.dirname, "popover-unseen.page.tsx")}`;

async function draw(page: Page, it: Case) {
  const faults: string[] = [];
  page.on("pageerror", (error) => faults.push(error.message));
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./popover-unseen.page")).draw(one), [drawn, it] as const);
  return faults;
}
const panel = (page: Page, name: string) => page.getByRole("dialog", { name });
const field = (page: Page, name: string) => page.getByRole("textbox", { name });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const told = (page: Page) => page.locator("output");
/** It is on top where it stands: a panel that the browser has closed is not. Not by the eye of the tests alone. */
const seen = (page: Page, name: string) =>
  expect
    .poll(() =>
      page.getByLabel(name, { exact: true }).evaluate((el) => {
        const box = el.getBoundingClientRect();
        return box.width > 0 && el.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
      }),
    )
    .toBe(true);
/** What a browser would still tell has come. */
const quiet = (page: Page) => page.waitForTimeout(150);

for (const start of ["alone", "owner keeps it"] as const) {
  test(`popover unseen: in a dialog, both open from the start, both are seen and nothing is told (${start})`, async ({ page }) => {
    const faults = await draw(page, { start, strict: true });
    await seen(page, "Hex");
    await expect(field(page, "Hex")).toBeFocused();
    await quiet(page);
    await expect(told(page)).toHaveText("");
    await page.keyboard.press("Escape");
    // One thing at a time: the popover. One that its owner keeps open stays.
    await expect(told(page)).toHaveText("popover false");
    await quiet(page);
    await expect(panel(page, "Colours")).toHaveCount(start === "alone" ? 0 : 1);
    await expect(panel(page, "Rename it")).toBeVisible();
    if (start === "alone") {
      await expect(button(page, "Colour")).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(panel(page, "Rename it")).toHaveCount(0);
    } else await seen(page, "Hex");
    expect(faults).toEqual([]);
  });
}

test("popover unseen: a dialog that opens again shows its popover again", async ({ page }) => {
  const faults = await draw(page, { start: "by its button", strict: true });
  for (let time = 0; time < 2; time++) {
    await button(page, "Rename").click();
    await seen(page, "Hex");
    await expect(field(page, "Hex")).toBeFocused();
    // A press on the dialog's words is a press beside the popover.
    await page.getByRole("heading").click();
    await expect(panel(page, "Colours")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(panel(page, "Rename it")).toHaveCount(0);
  }
  await expect(told(page)).toHaveText("popover false, popover false");
  expect(faults).toEqual([]);
});

// Two popovers in one another that are both open from the start: the inner one closes and says so. That is so on a page too.
test("popover unseen: a popover in a popover in a dialog is as on a page", async ({ page }) => {
  const faults = await draw(page, { start: "in a popover" });
  await seen(page, "Hex");
  await expect(told(page)).toHaveText("inner false");
  expect(faults).toEqual([]);
});

const beside = {
  "with a menu": (page: Page) => page.getByRole("menuitem", { name: "Folder" }),
  "with a list": (page: Page) => page.getByRole("option", { name: "France" }),
  "with a tooltip": (page: Page) => page.getByRole("tooltip"),
};
for (const [start, there] of Object.entries(beside) as [keyof typeof beside, (typeof beside)["with a menu"]][]) {
  test(`popover unseen: in a dialog ${start}, open from the start too`, async ({ page }) => {
    const faults = await draw(page, { start, strict: true });
    await expect(there(page)).toBeVisible();
    await quiet(page);
    await expect(there(page)).toBeVisible();
    expect(faults).toEqual([]);
  });
}

test("popover unseen: without the popover feature both are there", async ({ page }) => {
  const faults = await draw(page, { start: "alone", strict: true, old: true });
  await expect(field(page, "Hex")).toBeVisible();
  await quiet(page);
  await expect(panel(page, "Rename it")).toBeVisible();
  await expect(told(page)).toHaveText("");
  expect(faults).toEqual([]);
});

for (const blur of ["alone", "owner keeps it"] as const) {
  test(`popover unseen: a dialog from a field's onBlur, by a press outside, and the popover says what it is (${blur})`, async ({ page }) => {
    const faults = await draw(page, { blur, strict: true });
    await button(page, "More").click();
    await expect(field(page, "Field")).toBeFocused();
    await page.getByText("Empty place").click();
    await expect(field(page, "Answer")).toBeFocused();
    await quiet(page);
    // Closed, and told once. An owner that keeps it open gets it back, over the window. Firefox then closes that one
    // once more by the same press, and says so.
    await expect(told(page)).toHaveText(blur === "alone" ? "popover true, popover false" : /^popover true(, popover false)+$/);
    const trigger = page.locator("button", { hasText: "More" });
    const there = () => page.locator("[popover]").evaluateAll((all) => all.filter((el) => el.matches(":popover-open")).length);
    await expect(trigger).toHaveAttribute("aria-expanded", String(blur !== "alone"));
    expect(await there()).toBe(blur === "alone" ? 0 : 1);
    await page.keyboard.press("Escape");
    await expect(panel(page, "Keep it?")).toHaveCount(0);
    if (blur !== "alone") return;
    // The first press on its button opens it.
    await button(page, "More").click();
    await seen(page, "Field");
    expect(faults).toEqual([]);
  });
}

test("popover unseen: a dialog beside a popover in a popover closes both, and both are told, the inner one first", async ({ page }) => {
  const faults = await draw(page, { pair: true, strict: true });
  await button(page, "More").click();
  await button(page, "Shade").click();
  await field(page, "Number").press("F2");
  await expect(field(page, "Answer")).toBeFocused();
  await expect(told(page)).toHaveText("outer true, inner true, inner false, outer false");
  expect(faults).toEqual([]);
});
