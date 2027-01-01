import { join } from "node:path";
import { expect, type Page } from "@playwright/test";
import { test, twiceAsLarge } from "./large-text";

// The line above a card's buttons (#173), and the samples that came with it (#173, #174). Only a browser knows where a
// line stands and what is pressed.
const drawn = `/@fs${join(import.meta.dirname, "card-footer.page.tsx")}`;
test.skip(({ viewport }) => viewport!.width < 640, "The file sets its own windows.");

async function draw(page: Page, { density = "compact" as "compact" | "comfortable", width = 1280, theme = "light" } = {}) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`/?theme=${theme}`);
  await page.evaluate(async ([from, one]) => ((await import(from!)) as typeof import("./card-footer.page")).draw(one as "compact"), [drawn, density]);
  await expect(page.locator("[data-case]")).toHaveCount(9);
  await page.evaluate(() => document.fonts.ready);
}

const measure = (page: Page, name: string) =>
  page.locator(`[data-case="${name}"]`).evaluate((card) => {
    const footer = card.querySelector("[data-8gn1-card-footer]")!;
    const outer = card.getBoundingClientRect();
    const own = footer.getBoundingClientRect();
    const style = getComputedStyle(footer);
    const parts = [...footer.children].map((el) => el.getBoundingClientRect());
    const line = Number.parseFloat(style.borderTopWidth);
    return {
      line,
      colour: style.borderTopColor,
      // From one side of the card to the other, inside its border.
      short: Math.round((outer.width - 2 - own.width) * 100) / 100,
      above: parts.length ? Math.min(...parts.map((box) => box.top)) - own.top - line : 0,
      below: parts.length ? outer.bottom - 1 - Math.max(...parts.map((box) => box.bottom)) : 0,
      padding: Number.parseFloat(style.paddingLeft),
      before: footer.previousElementSibling && footer.previousElementSibling.getBoundingClientRect().bottom - own.top,
    };
  });

for (const density of ["compact", "comfortable"] as const) {
  for (const theme of ["light", "dark"]) {
    test(`a card's footer has a line from edge to edge and even room, ${density}, ${theme}`, async ({ page }) => {
      await draw(page, { density, theme });
      for (const name of ["content", "header", "form"]) {
        const it = await measure(page, name);
        expect({ name, line: it.line, short: it.short }).toEqual({ name, line: 1, short: 0 });
        expect(it.above, name).toBeCloseTo(it.below, 1);
        expect(it.above, name).toBeCloseTo(it.padding, 1);
      }
      expect((await measure(page, "words")).line).toBe(1);
      // A footer that is the card's only part has the card's own border above it, and no second line.
      expect((await measure(page, "only")).line).toBe(0);
    });
  }
}

test("a card's footer with forced colours has its line", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await draw(page);
  const it = await measure(page, "content");
  expect(it.line).toBe(1);
  expect(it.colour).not.toBe(await page.locator("body").evaluate((el) => getComputedStyle(el).backgroundColor));
  expect(it.colour).not.toMatch(/^rgba\(.*, 0\)$/);
});

test("a table or a list that touches the edges and the footer's line are one line", async ({ page }) => {
  await draw(page);
  // The footer is drawn over the last pixel of what stands before it.
  for (const name of ["table", "list"]) expect((await measure(page, name)).before, name).toBeCloseTo(1, 1);
});

test("a client's own classes take the line away and set the room", async ({ page }) => {
  await draw(page);
  const own = await measure(page, "own");
  expect(own.line).toBe(0);
  // Firefox gives fractions a rounding of its own: 0.00003 of a pixel is nothing.
  expect(own.above).toBeCloseTo(0, 1);
  expect(own.before).toBeCloseTo(0, 1);
  expect((await measure(page, "padded")).padding).toBeCloseTo(6 * 4, -1);
  expect((await measure(page, "padded")).above).toBeCloseTo((await measure(page, "padded")).padding, 1);
});

test("with large text on a phone a footer wraps under its line, with even room", async ({ large }) => {
  const page = await large.page();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.evaluate(async (from) => ((await import(from)) as typeof import("./card-footer.page")).draw("compact"), drawn);
  await expect(page.locator("[data-case]")).toHaveCount(9);
  await twiceAsLarge(page);
  const rows = await page.locator('[data-case="content"] button').evaluateAll((all) => new Set(all.map((el) => el.getBoundingClientRect().top)).size);
  expect(rows).toBe(2);
  const it = await measure(page, "content");
  expect({ line: it.line, short: it.short }).toEqual({ line: 1, short: 0 });
  expect(it.above).toBeCloseTo(it.below, 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

test("the numbers with icons are heard with what they count", async ({ page }) => {
  await page.goto("/?component=card&sample=full");
  await expect(page.locator("[data-8gn1-card-description]")).toMatchAriaSnapshot(`- paragraph: 14 tasks 3 people`);
});

const button = (page: Page) => page.getByRole("button", { name: /details$/ });
const icon = (page: Page) => page.locator("[data-8gn1-button] svg");

test("the collapse sample opens and closes by mouse, Enter and Space, and the focus stays", async ({ page }) => {
  await page.goto("/?component=collapse&sample=closed");
  await expect(button(page)).toHaveAccessibleName("Show details");
  await expect(button(page)).toHaveAttribute("aria-expanded", "false");
  await expect(icon(page)).toHaveCSS("rotate", "none");
  const press = [() => button(page).click(), () => page.keyboard.press("Enter"), () => page.keyboard.press("Space")];
  for (const [i, one] of press.entries()) {
    await one();
    const open = i % 2 === 0;
    await expect(button(page)).toHaveAccessibleName(open ? "Hide details" : "Show details");
    await expect(button(page)).toHaveAttribute("aria-expanded", String(open));
    // It names the section only while the section is in the page. The section comes one render after the button has
    // changed, so this waits for it.
    await expect.poll(() => button(page).evaluate((el) => (el.hasAttribute("aria-controls") ? !!document.getElementById(el.getAttribute("aria-controls")!) : "none"))).toBe(open ? true : "none");
    await expect(icon(page)).toHaveCSS("rotate", open ? "180deg" : "none");
    await expect(button(page)).toBeFocused();
    await expect(page.getByText("Owner: Robin")).toBeVisible({ visible: open });
  }
});

test("the collapse sample's icon turns over time, and at once with reduced motion", async ({ page }) => {
  const time = () => icon(page).evaluate((el) => getComputedStyle(el).transitionProperty);
  await page.goto("/?component=collapse&sample=closed");
  await button(page).waitFor();
  expect(await time()).toContain("rotate");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await time()).toBe("none");
});

test("the collapse sample's button is 44 pixels to press on a phone, also right to left", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?component=collapse&sample=closed");
  await page.evaluate(() => (document.documentElement.dir = "rtl"));
  const box = (await button(page).boundingBox())!;
  expect(box.width).toBeLessThan(44);
  // A press 21 pixels from its middle, outside what is drawn, is still its own.
  await page.mouse.click(box.x + box.width / 2 + 21, box.y + box.height / 2 + 21);
  await expect(button(page)).toHaveAttribute("aria-expanded", "true");
  const title = (await page.getByRole("heading").boundingBox())!;
  expect(box.x + box.width).toBeLessThan(title.x);
});
