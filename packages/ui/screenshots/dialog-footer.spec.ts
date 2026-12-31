import { join } from "node:path";
import { expect, type Page } from "@playwright/test";
import { test, twiceAsLarge } from "./large-text";
import type { Case } from "./dialog-footer.page";

// The buttons of a dialog wrap where they do not fit in one row, and none leaves the window. Only a browser knows the sizes.
const drawn = `/@fs${join(import.meta.dirname, "dialog-footer.page.tsx")}`;
test.skip(({ viewport }) => viewport!.width < 640, "The file sets its own windows.");

async function draw(page: Page, it: Case) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./dialog-footer.page")).draw(one), [drawn, it] as const);
  const window = page.locator("dialog[open]");
  await expect(window).toBeVisible();
  await window.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
}

/** The buttons of the footer as they are written: where each stands, how many lines its words take, and what is wrong. */
const footer = (page: Page) =>
  page.locator("[data-8gn1-dialog-footer]").evaluate((el) => {
    const room = el.closest("dialog")!.getBoundingClientRect();
    const rtl = getComputedStyle(el).direction === "rtl";
    const padding = Number.parseFloat(getComputedStyle(el).paddingLeft);
    const at = [...el.querySelectorAll("button")].map((button) => {
      const box = button.getBoundingClientRect();
      const words = document.createRange();
      words.selectNodeContents(button);
      return {
        words: button.textContent!,
        top: box.top,
        bottom: box.bottom,
        /** How far from the end of the footer's row. */
        fromEnd: Math.round((rtl ? box.left - el.getBoundingClientRect().left : el.getBoundingClientRect().right - box.right) - padding) + 0, // -0 where a row of fractions rounds to nothing
        height: box.height,
        width: box.width,
        lines: new Set([...words.getClientRects()].map((line) => Math.round(line.top))).size,
        outside: box.left < Math.max(0, room.left) - 0.5 || box.right > Math.min(innerWidth, room.right) + 0.5,
        /** A word past the button's own edge. The area of touch reaches past it, so a scroll size does not say. */
        cut: [...words.getClientRects()].some((line) => line.left < box.left - 0.5 || line.right > box.right + 0.5 || line.top < box.top - 0.5 || line.bottom > box.bottom + 0.5),
      };
    });
    // A new row begins where a button lies wholly under the one before it: two buttons of one row may differ in height.
    const rows = at.filter((one, i) => i === 0 || one.top >= at[i - 1]!.bottom).length;
    return { at, row: el.clientWidth - 2 * padding, rows, sideways: el.closest("dialog")!.scrollWidth - el.closest("dialog")!.clientWidth };
  });

async function sound(page: Page) {
  const { at, sideways } = await footer(page);
  expect(sideways).toBe(0);
  for (const one of at) expect({ words: one.words, outside: one.outside, cut: one.cut }).toEqual({ words: one.words, outside: false, cut: false });
  // In the order they are written: a later one is on the same row, further on, or on a row below. The last of a row ends it.
  at.forEach((one, i) => {
    const next = at[i + 1];
    if (next && next.top < one.bottom) expect(next.fromEnd, next.words).toBeLessThan(one.fromEnd);
    else {
      expect(one.fromEnd, one.words).toBe(0);
      if (next) expect(next.top, next.words).toBeGreaterThanOrEqual(one.bottom);
    }
  });
  return at;
}

const LONG = "Delete the project and everything that is in it";
for (const [what, it] of [
  ["two buttons", {}],
  ["three buttons", { buttons: ["Cancel", "Save a draft", "Publish now"] }],
  ["long words", { cancel: "Keep it", confirm: LONG }], // a short one that still fits on one line, to see it keep its width
  ["one word wider than the window", { confirm: "Donaudampfschifffahrtsgesellschaftskapitän" }],
  ["a busy one", { busy: true, confirm: "Deleting the project…" }],
  ["right to left", { rtl: true }],
  ["right to left, three buttons with long words", { rtl: true, buttons: ["Cancel", "Save a draft for later", LONG] }],
] satisfies [string, Case][]) {
  test(`dialog footer: ${what}, at 390 wide with large text`, async ({ large }) => {
    const page = await large.page();
    await draw(page, it);
    await twiceAsLarge(page);
    const at = await sound(page);
    expect((await footer(page)).rows).toBeGreaterThan(1);
    // Words are on more lines than one only where the button is as wide as its row.
    const { row } = await footer(page);
    // Each keeps its own width: the short one that leads is not drawn out to its row.
    expect(at[0]!.width).toBeLessThan(row - 1);
    for (const one of at) if (one.lines > 1) expect(Math.abs(one.width - row), one.words).toBeLessThan(1);
  });
}

test("dialog footer: Tab goes through the buttons the way the eye does", async ({ large }) => {
  const page = await large.page();
  const buttons = ["Cancel", "Save a draft", "Publish now"];
  await draw(page, { buttons });
  const window = page.locator("dialog[open]");
  await window.getByRole("button", { name: "Cancel" }).focus();
  const seen: string[] = [];
  for (let i = 0; i < 3; i++) {
    seen.push(await page.evaluate(() => document.activeElement!.textContent!));
    await page.keyboard.press("Tab");
  }
  expect(seen).toEqual(buttons);
});

test("dialog footer: at the usual text size one row where they fit, and each button as high as its size", async ({ page }) => {
  await draw(page, { buttons: ["Cancel", "Publish now"] });
  const at = await sound(page);
  expect((await footer(page)).rows).toBe(1);
  expect(at.map((one) => one.height)).toEqual([35, 35]); // control-md on a phone: 8 steps of 4.375.
  // Three of these do not fit in one row of a phone, and wrap.
  await draw(page, { buttons: ["Cancel", "Save a draft", "Publish now"] });
  await sound(page);
  expect((await footer(page)).rows).toBe(2);
});

test("dialog footer: a button of each size keeps its height, and they stand in line at the top", async ({ page }) => {
  await draw(page, { sizes: true });
  const at = await sound(page);
  expect(at.map((one) => Math.round(one.height * 10) / 10)).toEqual([21.9, 26.3, 35, 43.8]); // Firefox keeps sixtieths.
  expect(new Set(at.map((one) => one.top)).size).toBe(1);
});

// What a client writes on the footer and on its buttons counts as it does elsewhere.
test("dialog footer: with flex-col each button is as wide as the column", async ({ page }) => {
  await draw(page, { className: "flex-col", buttons: ["Cancel", "Save"] });
  const { at, row } = await footer(page);
  for (const one of at) expect(one.width, one.words).toBeCloseTo(row, 0);
});

test("dialog footer: a client's own least width, least height, height and largest width on a button hold", async ({ page }) => {
  const save = async (buttonClass: string) => {
    await draw(page, { buttonClass, buttons: ["Cancel", "Save the whole plan"] });
    return (await footer(page)).at;
  };
  // Steps of 4.375: 24 is 105 pixels, 12 is 52.5.
  expect((await save("min-w-24"))[0]!.width).toBeCloseTo(105, 1);
  expect((await save("min-h-12")).map((one) => one.height)).toEqual([52.5, 52.5]);
  expect((await save("h-12")).map((one) => one.height)).toEqual([52.5, 52.5]);
  expect((await save("max-w-24"))[1]!.width).toBeCloseTo(105, 1);
});
