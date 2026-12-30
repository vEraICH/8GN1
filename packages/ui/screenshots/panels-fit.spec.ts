import { join } from "node:path";
import { expect, type Page } from "@playwright/test";
import { test, twiceAsLarge } from "./large-text";
import type { Case } from "./panels-fit.page";

// No panel is larger than the window, also with text at 200 % on a small phone, where the least width of a menu is wider
// than the screen. Only a real browser knows how wide anything is. The sizes are set here, so one of the two widths runs it.
const drawn = `/@fs${join(import.meta.dirname, "panels-fit.page.tsx")}`;
test.skip(({ viewport }) => viewport!.width < 640, "The file sets its own windows.");

/** The one on top. */
const panel = (page: Page) => page.locator("[popover]:popover-open").last();

async function draw(page: Page, it: Case, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./panels-fit.page")).draw(one), [drawn, it] as const);
  if (it.kind === "popover" || it.kind === "menu") await page.getByRole("button", { name: "Go" }).click();
  if (it.kind === "combobox") await page.getByRole("combobox").click();
  await expect(panel(page)).toBeVisible();
}

/** How far the panel reaches out of the window, and how far its words reach out of it sideways. Asked until the opening
 *  movement is over. */
async function inside(page: Page) {
  await expect
    .poll(() =>
      panel(page).evaluate((el) => {
        const box = el.getBoundingClientRect();
        const { clientWidth: w } = document.documentElement;
        return {
          left: Math.max(0, Math.round(-box.left)),
          right: Math.max(0, Math.round(box.right - w)),
          top: Math.max(0, Math.round(-box.top)),
          bottom: Math.max(0, Math.round(box.bottom - innerHeight)),
          sideways: el.scrollWidth - el.clientWidth,
          page: document.documentElement.scrollWidth - w,
        };
      }),
    )
    .toEqual({ left: 0, right: 0, top: 0, bottom: 0, sideways: 0, page: 0 });
}

const kinds = ["popover", "menu", "combobox", "tooltip", "hovercard"] as const;
for (const kind of kinds) {
  for (const width of [320, 390]) {
    test(`panels fit: a ${kind} at ${width} wide with large text`, async ({ large }) => {
      const page = await large.page();
      await draw(page, { kind }, width, 700);
      await twiceAsLarge(page);
      await inside(page);
    });
  }
  test(`panels fit: a ${kind} with one very long word, right to left`, async ({ large }) => {
    const page = await large.page();
    await draw(page, { kind, long: true, rtl: true, corner: "top-right", dense: "comfortable" }, 320, 700);
    await twiceAsLarge(page);
    await inside(page);
  });
  test(`panels fit: a tall ${kind} in a window 220 high`, async ({ page }) => {
    await draw(page, { kind, tall: true }, 390, 220);
    await inside(page);
  });
}

for (const corner of ["top-left", "top-right", "bottom-left", "bottom-right"] as const) {
  test(`panels fit: a popover from a button at the ${corner}`, async ({ large }) => {
    const page = await large.page();
    await draw(page, { kind: "popover", corner, tall: true, side: corner.endsWith("left") ? "left" : "right" }, 320, 440);
    await twiceAsLarge(page);
    await inside(page);
  });
}

test("panels fit: a popover in a dialog, in a low window", async ({ large }) => {
  const page = await large.page();
  await draw(page, { kind: "popover", dialog: true, tall: true }, 320, 300);
  await twiceAsLarge(page);
  await inside(page);
});

test("panels fit: a popover in a popover, with large text", async ({ large }) => {
  const page = await large.page();
  await draw(page, { kind: "popover", nested: true }, 320, 700);
  await twiceAsLarge(page);
  await page.getByRole("button", { name: "More" }).click();
  await expect(page.locator("[popover]:popover-open")).toHaveCount(2);
  await inside(page);
});

test("panels fit: the field that has the focus stays in sight when the window gets low", async ({ page }) => {
  await draw(page, { kind: "popover", tall: true, corner: "top-left" }, 390, 900);
  const last = page.getByRole("textbox", { name: "Field 11" });
  await last.focus();
  await page.setViewportSize({ width: 390, height: 220 });
  await inside(page);
  await expect(last).toBeInViewport({ ratio: 0.9 });
});

test("panels fit: a panel that fits is left as its classes say", async ({ page }) => {
  await draw(page, { kind: "popover" }, 390, 700);
  await inside(page);
  expect(await panel(page).evaluate((el) => [el.style.maxWidth, el.style.maxHeight, el.style.overflow])).toEqual(["", "", ""]);
});

for (const table of ["scrolls", "hangs"] as const) {
  test(`panels fit: the words of a wide table stay whole, in a panel where it ${table}`, async ({ page }) => {
    await draw(page, { kind: "popover", table }, 1280, 800);
    const lines = await panel(page).evaluate((el) => {
      const cell = el.querySelector("td")!;
      const { height } = cell.getBoundingClientRect();
      return [...el.querySelectorAll("td")].map((it) => {
        const words = document.createRange();
        words.selectNodeContents(it);
        return words.getClientRects().length;
      }).concat(height > 60 ? [99] : []);
    });
    expect(lines).toEqual([1, 1, 1, 1, 1, 1, 1]);
  });
}

test("panels fit: a list in a panel that is cut keeps its place while the page moves", async ({ page }) => {
  await draw(page, { kind: "popover", list: true, corner: "top-left" }, 390, 400);
  await inside(page);
  const list = page.locator("[data-list]");
  await list.evaluate((el) => void (el.scrollTop = 200));
  await page.setViewportSize({ width: 390, height: 390 });
  await inside(page);
  expect(await list.evaluate((el) => el.scrollTop)).toBe(200);
});
