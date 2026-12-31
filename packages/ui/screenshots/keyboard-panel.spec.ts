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

test("keyboard panel: a press where it stood a moment ago does not close it", async ({ page }) => {
  await open(page);
  const before = await page.getByRole("button", { name: "Save" }).boundingBox();
  await keyboard(page, 420);
  await page.mouse.click(before!.x + before!.width / 2, before!.y + before!.height / 2);
  await page.waitForTimeout(100);
  await expect(dialog(page)).toBeVisible();
  // A press that was never on it closes it, as ever.
  await page.waitForTimeout(1100);
  await page.mouse.click(380, 20);
  await expect(dialog(page)).toHaveCount(0);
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
