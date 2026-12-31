import { join } from "node:path";
import { expect, type Page } from "@playwright/test";
import { test, twiceAsLarge } from "./large-text";
import type { Case, Footer } from "./large-phone.page";

// What holds on a phone's width with text twice as large (#616): a card's footer, a date in its field, the block
// "choose and confirm", and a page that is open while the text size changes. Only a browser knows the sizes.
const drawn = `/@fs${join(import.meta.dirname, "large-phone.page.tsx")}`;
test.skip(({ viewport }) => viewport!.width < 640, "The file sets its own windows.");

async function draw(page: Page, it: Case, width = 390) {
  await page.setViewportSize({ width, height: 844 });
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./large-phone.page")).draw(one), [drawn, it] as const);
  await page.evaluate(() => document.fonts.ready);
}
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** The buttons of the card's footer as they are written: where each stands, how many lines its words take. */
const footer = (page: Page) =>
  page.locator("[data-8gn1-card-footer]").evaluate((el) => {
    const card = el.closest("[data-8gn1-card]")!.getBoundingClientRect();
    const own = el.getBoundingClientRect();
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
        middle: Math.round((box.top + box.bottom) / 2),
        /** How far from the start of the footer's row. */
        fromStart: Math.round((rtl ? own.right - box.right : box.left - own.left) - padding) + 0, // -0 where a row of fractions rounds to nothing
        height: box.height,
        width: box.width,
        lines: new Set([...words.getClientRects()].map((line) => Math.round(line.top))).size,
        outside: box.left < card.left - 0.5 || box.right > Math.min(innerWidth, card.right) + 0.5,
        cut: [...words.getClientRects()].some((line) => line.left < box.left - 0.5 || line.right > box.right + 0.5 || line.top < box.top - 0.5 || line.bottom > box.bottom + 0.5),
      };
    });
    const rows = at.filter((one, i) => i === 0 || one.top >= at[i - 1]!.bottom).length;
    return { at, rows, row: el.clientWidth - 2 * padding };
  });

const LONG = "Delete the project and everything that is in it";
for (const [what, it] of [
  ["two buttons", { buttons: ["Save changes", "Cancel"] }],
  ["three buttons", { buttons: ["Publish now", "Save a draft", "Cancel"] }],
  ["long words", { buttons: [LONG, "Keep it as it is"] }],
  ["one word wider than the card", { buttons: ["Donaudampfschifffahrtsgesellschaftskapitän", "Cancel"] }],
  ["right to left", { rtl: true, buttons: ["Publish now", "Save a draft", LONG] }],
] satisfies [string, Footer][]) {
  test(`large text on a phone: a card's footer, ${what}`, async ({ large }) => {
    const page = await large.page();
    await draw(page, { footer: it });
    await twiceAsLarge(page);
    const { at, rows, row } = await footer(page);
    expect(await sideways(page)).toBe(0);
    expect(rows).toBeGreaterThan(1);
    at.forEach((one, i) => {
      expect({ words: one.words, outside: one.outside, cut: one.cut }).toEqual({ words: one.words, outside: false, cut: false });
      // Words are on more lines than one only where the button is as wide as its row.
      if (one.lines > 1) expect(Math.abs(one.width - row), one.words).toBeLessThan(1);
      // In the order they are written: further along on the same row, or first of a row below.
      const before = at[i - 1];
      if (before && one.top < before.bottom) expect(one.fromStart, one.words).toBeGreaterThan(before.fromStart);
      else {
        expect(one.fromStart, one.words).toBe(0);
        if (before) expect(one.top, one.words).toBeGreaterThanOrEqual(before.bottom);
      }
    });
    // Each keeps its own width.
    expect(Math.min(...at.map((one) => one.width))).toBeLessThan(row - 1);
  });
}

test("large text on a phone: at the usual size a card's footer is one row, each button as high as its size", async ({ page }) => {
  await draw(page, { footer: { sizes: true } });
  const { at, rows } = await footer(page);
  expect(rows).toBe(1);
  expect(tenths(at.map((one) => one.height))).toEqual(HEIGHTS);
  expect(new Set(at.map((one) => one.middle)).size).toBe(1);
});

test("large text on a phone: a client's own classes on a card's footer and its buttons hold", async ({ page }) => {
  const save = async (it: Footer) => {
    await draw(page, { footer: { buttons: ["Cancel", "Save the whole plan"], ...it } });
    return footer(page);
  };
  const column = await save({ className: "flex-col items-stretch" });
  for (const one of column.at) expect(one.width, one.words).toBeCloseTo(column.row, 0);
  // Steps of 4.375: 24 is 105 pixels, 12 is 52.5.
  expect((await save({ buttonClass: "min-w-24" })).at[0]!.width).toBeCloseTo(105, 1);
  expect((await save({ buttonClass: "min-h-12" })).at.map((one) => one.height)).toEqual([52.5, 52.5]);
  expect((await save({ buttonClass: "h-12" })).at.map((one) => one.height)).toEqual([52.5, 52.5]);
  expect((await save({ buttonClass: "max-w-24" })).at[1]!.width).toBeCloseTo(105, 1);
});

/** Each framed date field: the lines of its words, whether they leave it, and its size. In a row they come first, by size. */
const dates = (page: Page, where = "[data-row]") =>
  page.locator(`${where} [data-8gn1-date-field]:has(svg)`).evaluateAll((all) =>
    all.map((el) => {
      const box = el.getBoundingClientRect();
      const words = document.createRange();
      words.selectNodeContents(el.firstChild!);
      const lines = [...words.getClientRects()];
      const over = Number.parseFloat(getComputedStyle(el).fontSize) / 8;
      return {
        lines: new Set(lines.map((line) => Math.round(line.top))).size,
        // A line's own box is taller than its letters, and in the smallest size taller than the field: an eighth of their size may stand over the edge.
        outside: lines.some((line) => line.left < box.left - 0.5 || line.right > box.right + 0.5 || line.top < box.top - over || line.bottom > box.bottom + over),
        height: box.height,
        width: box.width,
      };
    }),
  );
// To a tenth: Firefox keeps a height in sixtieths of a pixel.
const tenths = (heights: number[]) => heights.map((one) => Math.round(one * 10) / 10);
const HEIGHTS = tenths([21.875, 26.25, 35, 43.75]);

// A field that asked for the room of its whole line held its date on it, and pushed the page sideways (#658).
test("large text on a phone: a date stays in its field, which grows, and the page keeps its width", async ({ large }) => {
  const page = await large.page();
  await draw(page, { dates: "Fri 12 Mar" });
  await twiceAsLarge(page);
  const row = await dates(page);
  for (const [i, one] of row.entries()) {
    // A comfortable field has more room at its sides, so here the short date takes a third line.
    expect({ i, lines: one.lines, outside: one.outside }).toEqual({ i, lines: 3, outside: false });
    expect(one.height).toBeGreaterThan(2 * HEIGHTS[i]!);
  }
  for (const one of await dates(page, "[data-pair]")) expect(one.outside).toBe(false);
  // The table scrolls in its frame, so there the date has its line and the field its height.
  expect(await dates(page, "td")).toEqual([expect.objectContaining({ lines: 1, outside: false, height: 70 })]);
  expect(await sideways(page)).toBe(0);
});

test("large text on a phone: a very long date beside an input stays in its field and leaves the input room", async ({ large }) => {
  const page = await large.page();
  await draw(page, { dates: "Thursday 12 September 2027" });
  await twiceAsLarge(page);
  for (const [i, one] of (await dates(page)).entries()) expect({ i, outside: one.outside }).toEqual({ i, outside: false });
  for (const input of await page.locator("[data-row] [data-8gn1-input]").all()) expect((await input.boundingBox())!.width).toBeGreaterThan(70); // the longest word and the field's own room take most of the row
  // Not the whole page: two such dates in one row are wider than the window by their longest words alone.
  const right = await page.locator("[data-row] > *").evaluateAll((all) => Math.max(...all.map((el) => el.getBoundingClientRect().right)));
  expect(right).toBeLessThanOrEqual(374.5);
});

test("large text on a phone: at the usual size a date that fits changes no height, and two long ones keep the page's width", async ({ page }) => {
  await draw(page, { dates: "Fri 12 Mar" });
  expect(tenths((await dates(page)).map((one) => one.height))).toEqual(HEIGHTS);
  expect((await dates(page)).map((one) => one.lines)).toEqual([1, 1, 1, 1]);
  // Nor does something taller in its row.
  await page.locator("[data-row]").evaluateAll((all) => all.forEach((row) => (row.appendChild(document.createElement("div")).style.height = "100px")));
  expect(tenths((await dates(page)).map((one) => one.height))).toEqual(HEIGHTS);
  await draw(page, { dates: "Thursday 12 September 2027" });
  for (const one of [...(await dates(page)), ...(await dates(page, "[data-pair]"))]) expect(one).toEqual(expect.objectContaining({ outside: false }));
  expect((await dates(page, "td")).map((one) => [one.lines, one.height])).toEqual([[1, 35]]);
  expect(await sideways(page)).toBe(0);
});

test("large text on a phone: a client's own width and height on a date field hold", async ({ page }) => {
  // Steps of 4.375: 24 is 105 pixels, 12 is 52.5.
  await draw(page, { dates: "Fri 12 Mar", className: "w-24 shrink-0" });
  for (const one of await dates(page)) expect(one.width).toBeCloseTo(105, 1);
  for (const height of ["h-12", "min-h-12"]) {
    await draw(page, { dates: "Fri 12 Mar", className: height });
    expect((await dates(page)).map((one) => one.height), height).toEqual([52.5, 52.5, 52.5, 52.5]);
  }
});

for (const block of ["nothingChosen", "chosen"] as const) {
  test(`large text on a phone: choose and confirm, ${block}, stays in the window`, async ({ large }) => {
    const page = await large.page();
    await draw(page, { block });
    await twiceAsLarge(page);
    expect(await sideways(page)).toBe(0);
    const card = (await page.locator("[data-8gn1-block]").boundingBox())!;
    expect(card.x + card.width).toBeLessThanOrEqual(374.5);
    const button = (await page.getByRole("button").boundingBox())!;
    expect(button.x + button.width).toBeLessThanOrEqual(card.x + card.width);
    // The recommendation goes under its choice's words. Beside them it left those one word wide.
    const mark = page.locator("[data-8gn1-badge]");
    const badge = (await mark.boundingBox())!;
    // The first text beside the badge is the choice's words. One rect for each line of them.
    const words = await mark.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el.parentElement!.firstChild!);
      return [...range.getClientRects()].map((line) => line.top);
    });
    expect(badge.x + badge.width).toBeLessThanOrEqual(card.x + card.width - 16);
    expect(words.length).toBeLessThanOrEqual(2);
  });
}

test("large text on a phone: at the usual size choose and confirm is as wide as before, and no wider than a narrow window", async ({ page }) => {
  await draw(page, { block: "chosen" });
  expect((await page.locator("[data-8gn1-block]").boundingBox())!.width).toBe(350); // 80 steps
  await draw(page, { block: "chosen" }, 320);
  expect((await page.locator("[data-8gn1-block]").boundingBox())!.width).toBe(288);
  expect(await sideways(page)).toBe(0);
});

test("large text on a phone: a text size changed under an open page is noticed when the person comes back", async ({ large, browserName }) => {
  test.skip(browserName !== "chromium", "Firefox reads the setting at its start; WebKit cannot set it, so its questions about the width do not move.");
  const page = await large.page();
  // A page of a person who has not yet changed the size: the setting back to the usual one before anything is drawn.
  const session = await page.context().newCDPSession(page);
  await session.send("Page.enable");
  await session.send("Page.setFontSizes", { fontSizes: { standard: 16 } });
  await draw(page, { media: true }, 700);
  await expect(page.getByRole("status")).toHaveText("wide");
  for (const back of ["focus", "visibilitychange"]) {
    await session.send("Page.setFontSizes", { fontSizes: { standard: 32 } });
    await twiceAsLarge(page);
    await page.evaluate((type) => (type === "focus" ? window : document).dispatchEvent(new Event(type)), back);
    await expect(page.getByRole("status")).toHaveText("narrow");
    await session.send("Page.setFontSizes", { fontSizes: { standard: 16 } });
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(page.getByRole("status")).toHaveText("wide");
  }
});
