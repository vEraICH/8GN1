import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import type { Case } from "./editor-link.page";
import { keyboard, phoneKeyboard } from "./keyboard";

// The list that "/" opens stands where it is seen (#668, #621): beside the line that is written, in a page, a dialog and
// a part that scrolls, at a desk and with a phone's keyboard up.
const drawn = `/@fs${join(import.meta.dirname, "editor-link.page.tsx")}`;

const list = (page: Page) => page.getByRole("listbox", { name: "Insert a block" });
const tool = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
/** A text that is longer than its box in Markdown mode, and longer than a phone's window in Rich. */
const LONG = Array.from({ length: 12 }, (_, i) => `line ${i + 1}`).join("\n\n");

type Mode = "rich" | "markdown";
type In = "page" | "dialog" | "part";
const around = (where: In) => ({ dialog: where === "dialog", part: where === "part" });

/** Types "/" on a new line under the last one. */
async function slash(page: Page, mode: Mode, it: Case) {
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./editor-link.page")).draw(one), [drawn, it] as const);
  if (it.dialog || it.popover) await tool(page, "Open").click();
  await expect(tool(page, "Bold")).toBeEnabled();
  if (mode === "markdown") {
    await tool(page, "Markdown (MD)").click();
    const box = page.locator("textarea");
    await box.click();
    await box.evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(el.value.length, el.value.length));
  } else {
    await page.locator(".ProseMirror").evaluate(async (text) => {
      (text as HTMLElement).focus();
      getSelection()!.selectAllChildren(text.lastElementChild!);
      getSelection()!.collapseToEnd();
      await new Promise((done) => setTimeout(done, 50)); // the engine hears of it after this turn
    });
  }
  if (it.value) await page.keyboard.press("Enter");
  if (it.value && mode === "markdown") await page.keyboard.press("Enter");
  await page.keyboard.type("/");
  await expect(list(page)).toBeVisible();
}

/** The line of the "/", the list, how much of the window is seen, and whether all the list shows. */
const places = (page: Page) =>
  page.evaluate(async () => {
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
    const list = document.querySelector<HTMLElement>("[role=listbox]")!;
    const box = document.querySelector("textarea");
    let line: DOMRect;
    if (box) {
      // The "/" is the last letter, so its line ends where the text ends. A box of no height tells how long the text is.
      const style = getComputedStyle(box);
      const was = [box.style.cssText, box.scrollTop] as const;
      Object.assign(box.style, { height: "0", minHeight: "0", overflow: "hidden" });
      const long = box.scrollHeight;
      [box.style.cssText, box.scrollTop] = was;
      const bottom = box.getBoundingClientRect().top + box.clientTop + long - parseFloat(style.paddingBottom) - box.scrollTop;
      line = new DOMRect(0, bottom - parseFloat(style.lineHeight), 0, parseFloat(style.lineHeight));
    } else line = [...document.querySelectorAll(".ProseMirror p")].find((p) => p.textContent === "/")!.getBoundingClientRect();
    const at = list.getBoundingClientRect();
    // Every point of it that is asked is its own: nothing cuts it and nothing lies on it.
    const own = [at.top + 3, (at.top + at.bottom) / 2, at.bottom - 3].every((y) => [at.left + 24, at.right - 24].every((x) => list.contains(document.elementFromPoint(x, y))));
    return { line: { top: line.top, bottom: line.bottom }, list: { top: at.top, bottom: at.bottom, left: at.left, right: at.right }, seen: window.visualViewport!.height, wide: window.innerWidth, whole: list.clientHeight >= list.scrollHeight - 1, own };
  });

async function seenBesideItsLine(page: Page, { whole = true } = {}) {
  await expect.poll(async () => (({ own, ...rest }) => own || JSON.stringify(rest))(await places(page)), { message: "nothing cuts the list or lies on it" }).toBe(true);
  const at = await places(page);
  expect(at.list.top, "not off the top").toBeGreaterThanOrEqual(0);
  expect(at.list.bottom, "not behind the keyboard or the window's edge").toBeLessThanOrEqual(at.seen + 0.5);
  expect(at.list.left).toBeGreaterThanOrEqual(0);
  expect(at.list.right).toBeLessThanOrEqual(at.wide);
  // A line box is a little higher than the letters that the list stands clear of.
  expect(at.list.top >= at.line.bottom - 3 || at.list.bottom <= at.line.top + 3, `beside the line: ${JSON.stringify(at)}`).toBe(true);
  if (whole) expect(at.whole, "all entries at once").toBe(true);
  return at;
}

test.beforeEach(({}, info) => test.skip(info.project.name === "phone", "These set their own widths."));

for (const mode of ["rich", "markdown"] as const) {
  for (const where of ["page", "dialog", "part"] as const) {
    for (const width of [390, 1280]) {
      test(`editor slash place: ${mode}, the last line of a long text in a ${where}, ${width} wide`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await slash(page, mode, { value: LONG, ...around(where) });
        await seenBesideItsLine(page);
      });
    }

    test(`editor slash place: ${mode}, in a ${where}, in a window 400 high`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 400 });
      await slash(page, mode, { value: LONG, ...around(where) });
      await seenBesideItsLine(page, { whole: false });
    });
  }

  for (const where of ["page", "dialog"] as const) {
    test(`editor slash place: ${mode}, in a ${where}, with a phone's keyboard that has moved the page`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 750 });
      await phoneKeyboard(page);
      await slash(page, mode, { value: "", ...around(where) });
      await keyboard(page, 315, { slid: where === "page" ? 114 : 162 });
      await seenBesideItsLine(page, { whole: where === "page" });
    });
  }

  test(`editor slash place: ${mode}, a keyboard comes, grows by 50 pixels and goes`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 750 });
    await phoneKeyboard(page);
    await slash(page, mode, { value: LONG, dialog: true });
    for (const high of [300, 350, 0]) {
      await keyboard(page, high);
      // The dialog moves its body for the keyboard. The person's line may stay behind: the list goes with it.
      if (mode === "markdown") await page.locator("textarea").evaluate((box) => box.scrollIntoView({ block: "end" }));
      else await page.locator(".ProseMirror p").last().evaluate((p) => p.scrollIntoView({ block: "center" }));
      await seenBesideItsLine(page, { whole: false });
    }
  });
}

test("editor slash place: a person who zooms in with two fingers has no keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 750 });
  await phoneKeyboard(page);
  await slash(page, "rich", { value: "" });
  const before = await seenBesideItsLine(page);
  await keyboard(page, 500, { scale: 2 });
  expect((await places(page)).list).toEqual(before.list);
});

test("editor slash place: the person scrolls the line away, and the list goes with it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await slash(page, "rich", { value: LONG });
  const before = await seenBesideItsLine(page);
  await page.evaluate(() => window.scrollBy(0, 80));
  await expect.poll(async () => Math.round((await places(page)).line.top - before.line.top)).toBe(-80);
  const at = await places(page);
  expect(at.list.top - at.line.top).toBeCloseTo(before.list.top - before.line.top, 0);
});

for (const mode of ["rich", "markdown"] as const) {
  test(`editor slash place: ${mode}, from right to left, it begins at the slash and goes left`, async ({ page }) => {
    await slash(page, mode, { value: "", dir: "rtl" });
    const at = await seenBesideItsLine(page);
    const box = (await page.locator(mode === "rich" ? ".ProseMirror" : "textarea").boundingBox())!;
    // The "/" is the first letter of the line, so its right edge is where the lines of the box begin.
    const room = await page.locator(mode === "rich" ? ".ProseMirror" : "textarea").evaluate((el) => parseFloat(getComputedStyle(el).paddingRight));
    expect(Math.abs(box.x + box.width - room - at.list.right)).toBeLessThan(2);
  });

  test(`editor slash place: ${mode}, with text twice as large`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.addInitScript(() => document.addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = "200%")));
    await slash(page, mode, { value: "" });
    await seenBesideItsLine(page, { whole: false });
  });
}

test("editor slash place: in the Markdown mode the list begins where the slash is, also after wrapped lines", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await slash(page, "markdown", { value: "a long line that wraps ".repeat(6).trim() });
  const at = await seenBesideItsLine(page);
  expect(at.list.top - at.line.bottom).toBeGreaterThan(0);
  expect(at.list.top - at.line.bottom).toBeLessThan(10);
});

// Asked by its state: one that closes is still drawn for a moment.
for (const where of ["dialog", "popover"] as const) {
  test(`editor slash place: markdown, in a ${where}, one Escape closes the list and the next the ${where}`, async ({ page }) => {
    await slash(page, "markdown", { value: "", [where]: true });
    await page.keyboard.press("Escape");
    await expect(list(page)).toHaveCount(0);
    await expect(page.getByRole("dialog", { name: "Edit" })).toHaveAttribute("data-state", "open");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Edit" })).toHaveCount(0);
  });

  test(`editor slash place: markdown, in a ${where}, a press on an entry chooses it and the ${where} stays`, async ({ page }) => {
    await slash(page, "markdown", { value: "", [where]: true });
    await list(page).getByRole("option", { name: /^Quote/ }).click();
    await expect(page.locator("textarea")).toHaveValue("> quote");
    await expect(page.getByRole("dialog", { name: "Edit" })).toHaveAttribute("data-state", "open");
  });
}

test("editor slash place: markdown, in a dialog, a press on the shade closes the list alone", async ({ page }) => {
  await slash(page, "markdown", { value: "", dialog: true });
  await page.mouse.click(5, 5);
  await expect(list(page)).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "Edit" })).toHaveAttribute("data-state", "open");
});

test("editor slash place: a list that has gone is no longer placed", async ({ page }) => {
  await page.addInitScript(() => {
    const ask = window.requestAnimationFrame;
    window.requestAnimationFrame = (then) => ((document.documentElement.dataset.asked = `${Number(document.documentElement.dataset.asked ?? 0) + 1}`), ask(then));
  });
  const asked = async () => {
    await page.waitForTimeout(200);
    return page.evaluate(() => Number(document.documentElement.dataset.asked));
  };
  await slash(page, "markdown", { value: "" });
  const first = await asked();
  expect(await asked()).toBeGreaterThan(first);
  await page.keyboard.press("Escape");
  await expect(list(page)).toHaveCount(0);
  const after = await asked();
  expect(await asked()).toBe(after);
});

test("editor slash place: in the Markdown mode, the list follows a word that wraps to the next line as it is typed", async ({ page, browserName }) => {
  test.skip(browserName === "firefox", "Firefox breaks a line after the slash, so the slash stays where it was.");
  await page.setViewportSize({ width: 390, height: 800 });
  await slash(page, "markdown", { value: "" });
  const box = page.locator("textarea");
  // How many letters of its monospace type a line of the box holds.
  const columns = await box.evaluate((el) => {
    const style = getComputedStyle(el);
    const draw = document.createElement("canvas").getContext("2d")!;
    draw.font = `${style.fontSize} ${style.fontFamily}`;
    return Math.floor((el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)) / draw.measureText("a").width);
  });
  // A "/" after spaces, at the end of the first line's room: its word goes to the next line when letters follow.
  await box.fill(" ".repeat(columns - 2));
  await box.press("End");
  await page.keyboard.type("/");
  await expect(list(page)).toBeVisible();
  const before = (await list(page).boundingBox())!.y;
  await page.keyboard.type("quo");
  await expect.poll(async () => (await list(page).boundingBox())!.y - before).toBeGreaterThan(10);
});
