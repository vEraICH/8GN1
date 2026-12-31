import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { keyboard, phoneKeyboard } from "./keyboard";
import type { Case } from "./keyboard-panel.page";

// A panel with a field, while a phone's keyboard is up (#669): it stands in what is seen.
const drawn = `/@fs${join(import.meta.dirname, "keyboard-panel.page.tsx")}`;

const dialog = (page: Page) => page.getByRole("dialog", { name: "Edit", exact: true }).filter({ has: page.getByRole("textbox") }).last();
const field = (page: Page) => page.getByRole("textbox", { name: "Name" });
const places = (page: Page) =>
  page.evaluate(async () => {
    for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
    const panel = document.querySelector("[data-8gn1-popover-content]")!.getBoundingClientRect();
    return { top: panel.top, bottom: panel.bottom, left: panel.left, right: panel.right, seen: window.visualViewport!.height };
  });

async function open(page: Page, it: Case = {}) {
  await phoneKeyboard(page);
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./keyboard-panel.page")).draw(one), [drawn, it] as const);
  if (it.around === "dialog") await page.getByRole("button", { name: "Start" }).click();
  if (it.around === "drawer") await page.getByRole("button", { name: "Open the navigation" }).click();
  await page.getByRole("button", { name: "Open", exact: true }).click();
  await expect(field(page)).toBeFocused();
  // The panel's opening movement has ended.
  await page.locator("[data-8gn1-popover-content]").evaluate((panel) => Promise.all(panel.getAnimations().map((one) => one.finished)));
}

test.beforeEach(({}, info) => test.skip(info.project.name !== "phone", "A phone's keyboard."));

for (const around of ["page", "dialog", "drawer"] as const) {
  test(`keyboard panel: a popover at the bottom of a ${around} stands in what is seen`, async ({ page }) => {
    await open(page, { around });
    await keyboard(page, 420);
    await expect.poll(async () => (({ bottom, seen }) => bottom <= seen)(await places(page))).toBe(true);
    const at = await places(page);
    expect(at.top).toBeGreaterThanOrEqual(0);
    // The field can be pressed where it is.
    await field(page).click({ trial: true });
  });
}

test("keyboard panel: in a panel with more than is seen, the field that is written in is scrolled to", async ({ page }) => {
  await open(page, { tall: true });
  await keyboard(page, 420);
  const at = await places(page);
  expect(at.bottom).toBeLessThanOrEqual(at.seen);
  expect(at.top).toBeGreaterThanOrEqual(0);
  const it = (await field(page).boundingBox())!;
  expect(it.y).toBeGreaterThanOrEqual(at.top);
  expect(it.y + it.height).toBeLessThanOrEqual(at.bottom);
});

test("keyboard panel: in a panel with more than is seen, a person who has scrolled away stays there while the keyboard grows", async ({ page }) => {
  await open(page, { tall: true });
  await keyboard(page, 380);
  const panel = page.locator("[data-8gn1-popover-content]");
  await panel.evaluate((el) => (el.scrollTop = 0));
  await keyboard(page, 430);
  expect(await panel.evaluate((el) => el.scrollTop)).toBe(0);
  // One who sees the field keeps it in sight.
  await field(page).scrollIntoViewIfNeeded();
  await keyboard(page, 480);
  const at = await places(page);
  const it = (await field(page).boundingBox())!;
  expect(it.y + it.height).toBeLessThanOrEqual(at.bottom);
});

test("keyboard panel: it follows a keyboard that grows by 50 pixels, and goes back to its button after", async ({ page }) => {
  await open(page);
  const before = await places(page);
  await keyboard(page, 380);
  const up = await places(page);
  expect(up.bottom).toBeLessThanOrEqual(up.seen);
  await keyboard(page, 430);
  const more = await places(page);
  expect(more.bottom).toBeLessThanOrEqual(more.seen);
  expect(up.top - more.top).toBeCloseTo(50, 0);
  await keyboard(page, 0);
  expect((await places(page)).top).toBeCloseTo(before.top, 0);
});

// A closed panel is still drawn for its closing movement, so these ask what its state says.
const state = (page: Page) => page.locator("[data-8gn1-popover-content][data-state=open]");

test("keyboard panel: a press where it stood a moment ago does not close it", async ({ page }) => {
  await open(page);
  const before = await page.getByRole("button", { name: "Save" }).boundingBox();
  await keyboard(page, 420);
  await page.mouse.click(before!.x + before!.width / 2, before!.y + before!.height / 2);
  await page.waitForTimeout(500);
  await expect(state(page)).toHaveCount(1);
  // That press took the focus, so the panel went back. With the field written in again it moves up once more, and a
  // moment after that a press where it stood closes it, as ever.
  await field(page).focus();
  await expect.poll(async () => (await places(page)).bottom).toBeLessThanOrEqual(424);
  await page.waitForTimeout(1200);
  await page.mouse.click(before!.x + before!.width / 2, before!.y + before!.height / 2);
  await expect(state(page)).toHaveCount(0);
});

test("keyboard panel: nor does it close when the press gives the focus to something that lies there now", async ({ page }) => {
  await open(page);
  const before = (await page.getByRole("button", { name: "Save" }).boundingBox())!;
  await keyboard(page, 420);
  await page.evaluate(({ x, y }) => {
    const other = Object.assign(document.createElement("button"), { textContent: "Other" });
    Object.assign(other.style, { position: "fixed", left: `${x}px`, top: `${y}px`, width: "60px", height: "30px" });
    document.body.append(other);
  }, before);
  await page.mouse.click(before.x + 10, before.y + 10);
  await page.waitForTimeout(500);
  await expect(state(page)).toHaveCount(1);
});

test("keyboard panel: a press between where it stood and where it stands closes it at once", async ({ page }) => {
  await open(page);
  const before = await places(page);
  await keyboard(page, 420);
  const at = await places(page);
  await page.mouse.click((at.left + at.right) / 2, (at.bottom + before.top) / 2);
  await expect(state(page)).toHaveCount(0);
});

test("keyboard panel: a press where it stood before the keyboard went does not close it, and leaving it with the Tab key then does", async ({ page }) => {
  await open(page);
  await keyboard(page, 420);
  const up = await places(page);
  await keyboard(page, 0);
  await page.mouse.click((up.left + up.right) / 2, (up.top + up.bottom) / 2);
  await page.waitForTimeout(300);
  await expect(state(page)).toHaveCount(1);
  await field(page).focus();
  // Past "Save". Safari's Tab key goes from field to field.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(state(page)).toHaveCount(0);
});

test("keyboard panel: at a desk, a panel that is written in still goes out of the window with its button", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Open", exact: true }).evaluate((button) => (button.parentElement!.style.bottom = "-300px"));
  await expect.poll(async () => (await places(page)).top).toBeGreaterThan(844);
});

test("keyboard panel: with no keyboard, as at a desk, a field with the focus moves nothing", async ({ page }) => {
  await open(page);
  const before = await places(page);
  await field(page).fill("words");
  expect(await places(page)).toEqual(before);
  // Less than a keyboard: a scroll bar, or a bar of the browser's own.
  await keyboard(page, 30);
  expect((await places(page)).top).toBe(before.top);
});

test("keyboard panel: zoomed in with two fingers is no keyboard", async ({ page }) => {
  await open(page);
  const before = await places(page);
  await keyboard(page, 420, { scale: 2 });
  expect((await places(page)).top).toBe(before.top);
});

test("keyboard panel: a text that can be edited is a field too, and a checkbox and a list to choose from are none", async ({ page }) => {
  await open(page);
  for (const [control, written] of [
    ['<div contenteditable="true">words</div>', true],
    ['<input type="checkbox">', false],
    ["<textarea></textarea>", true],
    ["<select><option>One</option></select>", false],
  ] as const) {
    await page.locator("[data-8gn1-popover-content]").evaluate((panel, html) => {
      panel.querySelector("#more")?.remove();
      panel.insertAdjacentHTML("beforeend", `<div id="more">${html}</div>`);
      panel.querySelector<HTMLElement>("#more > *")!.focus();
    }, control);
    await keyboard(page, 420);
    const at = await places(page);
    expect(at.bottom <= at.seen, control).toBe(written);
    await keyboard(page, 0);
  }
});

test("keyboard panel: it does not move under a mouse that presses its button while the keyboard is still up", async ({ page }) => {
  await open(page);
  await keyboard(page, 420);
  const save = (await page.getByRole("button", { name: "Save" }).boundingBox())!;
  await page.mouse.move(save.x + save.width / 2, save.y + save.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(150); // the press has taken the focus from the field
  await page.mouse.up();
  await expect(page.locator("body")).toHaveAttribute("data-saved", "yes");
  // The keyboard goes, and the panel is beside its button again.
  await keyboard(page, 0);
  expect((await places(page)).top).toBeGreaterThan(424);
});

test("keyboard panel: without the focus in a field it stays beside its button", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Save" }).focus();
  const before = await places(page);
  await keyboard(page, 420);
  expect((await places(page)).top).toBe(before.top);
});

test("keyboard panel: from right to left, and with text twice as large, it is seen", async ({ page }) => {
  await page.addInitScript(() => document.addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = "200%")));
  await open(page, { dir: "rtl" });
  await keyboard(page, 420);
  const at = await places(page);
  expect(at.bottom).toBeLessThanOrEqual(at.seen);
  expect(at.top).toBeGreaterThanOrEqual(0);
  expect(at.left).toBeGreaterThanOrEqual(0);
  expect(at.right).toBeLessThanOrEqual(390);
});

// A dialog on a phone, and a keyboard that grows by a row of suggestions (#676): the field is brought into sight when the
// keyboard comes, and after that only if it was seen.
const window_ = `/@fs${join(import.meta.dirname, "dialog-body.page.tsx")}`;
/** How far the body is scrolled, and whether the first field in it is seen. */
const reading = (page: Page) =>
  page.evaluate(async () => {
    for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
    const body = document.querySelector("[data-8gn1-dialog-body]")!;
    const field = document.querySelector("[aria-label=Last]")!.getBoundingClientRect();
    const around = body.getBoundingClientRect();
    return { at: Math.round(body.scrollTop), seen: field.top >= around.top - 1 && field.bottom <= around.bottom + 1 };
  });

async function inDialog(page: Page, lines: number) {
  await phoneKeyboard(page);
  await page.goto("/");
  await page.evaluate(async ([from, n]) => ((await import(from as string)) as typeof import("./dialog-body.page")).draw({ lines: n as number, fields: true }), [window_, lines] as const);
  await page.getByRole("button", { name: "Open", exact: true }).click();
  const last = page.getByRole("textbox", { name: "Last" });
  await last.focus();
  await last.scrollIntoViewIfNeeded();
}

test("keyboard panel: in a dialog, the keyboard brings the field into sight when it comes, and when it grows while the field is seen", async ({ page }) => {
  await inDialog(page, 40);
  for (const high of [300, 350, 400]) {
    await keyboard(page, high);
    await expect.poll(async () => (await reading(page)).seen).toBe(true);
  }
});

test("keyboard panel: in a dialog, a person who has scrolled away stays there while the keyboard grows", async ({ page }) => {
  await inDialog(page, 80);
  await keyboard(page, 300);
  await page.locator("[data-8gn1-dialog-body]").evaluate((body) => (body.scrollTop = 200));
  expect(await reading(page)).toEqual({ at: 200, seen: false });
  await keyboard(page, 350);
  expect(await reading(page)).toEqual({ at: 200, seen: false });
  await keyboard(page, 300);
  expect(await reading(page)).toEqual({ at: 200, seen: false });
  // Gone and come again: then it is brought into sight, as at first.
  await keyboard(page, 0);
  await keyboard(page, 300);
  await expect.poll(async () => (await reading(page)).seen).toBe(true);
});

async function plain(page: Page) {
  await phoneKeyboard(page);
  await page.goto("/");
  await page.evaluate(async (from) => ((await import(from)) as typeof import("./keyboard-panel.page")).draw({ around: "plain" }), drawn);
  await page.getByRole("button", { name: "Start" }).click();
}

test("keyboard panel: a dialog with no body scrolls itself to the field when the keyboard grows, while the field is seen", async ({ page }) => {
  await plain(page);
  const last = page.getByRole("textbox", { name: "Last" });
  await last.focus();
  await last.scrollIntoViewIfNeeded();
  const seen = () =>
    page.evaluate(async () => {
      for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
      const field = document.querySelector("[aria-label=Last]")!.getBoundingClientRect();
      const around = document.querySelector("dialog")!.getBoundingClientRect();
      return field.top >= around.top - 1 && field.bottom <= around.bottom + 1;
    });
  for (const high of [300, 350, 420]) {
    await keyboard(page, high);
    await expect.poll(seen).toBe(true);
  }
});
