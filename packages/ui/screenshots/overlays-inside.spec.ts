import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import type { Case, Inner } from "./overlays-inside.page";

// Each part that opens over the page, opened from inside a Popover and from inside a Dialog (#309). What is open on top
// closes alone, with Escape and with a press beside it, and what is around it stays with what was written in it. Only a
// real browser knows what lies on top: run it in WebKit and Firefox too. The desktop asks with the mouse and the keys;
// the phone asks only what a finger does differently. Older tests hold more of some pairs: one-press.spec.ts (a menu, a
// popover, a list and a calendar in a popover) and popover-dialog.spec.ts (a dialog in a popover).
const drawn = `/@fs${join(import.meta.dirname, "overlays-inside.page.tsx")}`;

async function draw(page: Page, it: Case) {
  const faults: string[] = [];
  page.on("pageerror", (error) => faults.push(error.message));
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./overlays-inside.page")).draw(one), [drawn, it] as const);
  return faults;
}

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const dialog = (page: Page, name: string) => page.getByRole("dialog", { name });
const outer = (page: Page) => dialog(page, "Outer");
const note = (page: Page) => page.getByLabel("Note");
/** Not on its way out: a panel that is closing is still seen for a moment. */
const stays = (page: Page) => expect(outer(page)).toHaveAttribute("data-state", "open");
/** What a browser would still close or tell has come. */
const quiet = (page: Page) => page.waitForTimeout(120);

const PARTS: Record<Inner, { control: (page: Page) => Locator; panel: (page: Page) => Locator }> = {
  menu: { control: (page) => button(page, "Kind"), panel: (page) => page.getByRole("menu") },
  dialog: { control: (page) => button(page, "Details"), panel: (page) => dialog(page, "All details") },
  confirm: { control: (page) => button(page, "Remove"), panel: (page) => dialog(page, "Remove it?") },
  "menu with a question": { control: (page) => button(page, "Row"), panel: (page) => dialog(page, "Remove it?") },
  tooltip: { control: (page) => button(page, "Help"), panel: (page) => page.getByRole("tooltip") },
  card: { control: (page) => page.getByRole("link", { name: "Ines" }), panel: (page) => page.locator("[data-8gn1-hover-card-content]") },
  list: { control: (page) => page.getByRole("combobox", { name: "Country" }), panel: (page) => page.getByRole("listbox") },
  popover: { control: (page) => button(page, "Shade"), panel: (page) => dialog(page, "Shades") },
  date: { control: (page) => page.getByLabel("Due", { exact: true }), panel: (page) => page.getByLabel("Due", { exact: true }) },
};
const modal = (inner: Inner) => inner === "dialog" || inner === "confirm" || inner === "menu with a question";
const hovered = (inner: Inner) => inner === "tooltip" || inner === "card";

async function open(page: Page, inner: Inner, by: "mouse" | "keys" | "finger") {
  const { control, panel } = PARTS[inner];
  if (by === "keys") {
    // From the field before it, as a person goes: a focus that code sets is not always the keyboard's.
    await note(page).focus();
    await page.keyboard.press("Tab");
    await expect(control(page)).toBeFocused();
    if (!hovered(inner)) await page.keyboard.press(inner === "list" ? "ArrowDown" : "Enter");
    if (inner === "menu with a question") await page.keyboard.press("Enter");
  } else {
    if (by === "finger") await control(page).tap();
    else if (hovered(inner)) await control(page).hover();
    else await control(page).click();
    const item = page.getByRole("menuitem", { name: "Remove the row" });
    if (inner === "menu with a question") await (by === "finger" ? item.tap() : item.click());
  }
  await expect(panel(page)).toBeVisible();
  await quiet(page);
}

/** Is it on top at its corners, also where it reaches beyond what is around it? */
const onTop = (panel: Locator) =>
  panel.evaluate((el) => {
    const box = el.getBoundingClientRect();
    return [box.left + 6, box.right - 6].every((x) => [box.top + 6, box.bottom - 6].every((y) => el.contains(document.elementFromPoint(x, y))));
  });

/** A place on the words or the empty room of the outer panel, which the inner one does not cover. */
async function freePlace(page: Page, inner: Inner) {
  const panel = await PARTS[inner].panel(page).elementHandle();
  return outer(page).evaluate((el, over) => {
    const box = el.getBoundingClientRect();
    const not = over!.getBoundingClientRect();
    for (let y = box.bottom - 8; y > box.top; y -= 6)
      for (let x = box.left + 8; x < box.right; x += 12) {
        // Not close by: a finger's press is taken for what is near it.
        if (x > not.left - 24 && x < not.right + 24 && y > not.top - 24 && y < not.bottom + 24) continue;
        const hit = document.elementFromPoint(x, y)!;
        // Under the shade of a window, the place is the shade's.
        if (over!.matches("dialog") || (el.contains(hit) && !hit.closest("button, a, input"))) return { x, y };
      }
    throw new Error("The inner panel covers all of the outer one.");
  }, panel);
}

/** The inner one has gone, and what is around it is as it was. */
async function alone(page: Page, inner: Inner) {
  await quiet(page);
  await expect(PARTS[inner].panel(page)).toHaveCount(0);
  await stays(page);
  await expect(note(page)).toHaveValue("kept");
}

async function start(page: Page, it: Case) {
  const faults = await draw(page, it);
  await button(page, "Open").click();
  await note(page).fill("kept");
  return faults;
}

/** The app closes the outer one while the inner one is open: nothing stays, and the page can be used. */
async function shut(page: Page, it: Case) {
  await page.evaluate(() => (window as unknown as { shut: () => void }).shut());
  await expect(PARTS[it.inner].panel(page)).toHaveCount(0);
  await expect(outer(page)).toHaveCount(0);
  await expect(button(page, "Open")).toBeFocused();
  await button(page, "Open").click();
  await expect(outer(page)).toBeVisible();
}

const PAIRS: [Case["outer"], Inner[]][] = [
  // A dialog in a popover is popover-dialog.spec.ts's.
  ["popover", ["menu", "confirm", "menu with a question", "tooltip", "card", "list", "popover"]],
  // A menu in a dialog is popover-dialog.spec.ts's and dialog-focus.spec.ts's.
  ["dialog", ["dialog", "confirm", "tooltip", "card", "list", "popover"]],
  ["popover in dialog", ["menu", "menu with a question"]],
];

test.describe("overlays inside", () => {
  test.skip(({ viewport }) => viewport!.width < 640, "Once is enough: a finger is asked below.");

  for (const [around, inners] of PAIRS)
    for (const inner of inners) {
      test(`overlays inside: ${inner} in a ${around}`, async ({ page }) => {
        const it: Case = { outer: around, inner };
        const faults = await start(page, it);
        const { control, panel } = PARTS[inner];
        await open(page, inner, "mouse");
        await expect.poll(() => onTop(panel(page))).toBe(true);
        // These are wider than a popover's panel of 224 pixels.
        if (around !== "dialog" && ["menu", "tooltip", "card", "popover"].includes(inner))
          expect((await panel(page).boundingBox())!.width).toBeGreaterThan((await outer(page).boundingBox())!.width);
        await page.keyboard.press("Escape");
        await alone(page, inner);
        if (!hovered(inner)) await expect(control(page)).toBeFocused();

        // The pointer leaves, or a hint would not come again. Then by the keyboard.
        await page.mouse.move(0, 0);
        await open(page, inner, "keys");
        await page.keyboard.press("Escape");
        await alone(page, inner);
        await expect(control(page)).toBeFocused();

        // A press on the outer panel, beside the inner one.
        await open(page, inner, "mouse");
        const at = await freePlace(page, inner);
        await page.mouse.click(at.x, at.y);
        await alone(page, inner);
        // A list's field loses the focus by a press outside it, as any field does.
        if (!hovered(inner) && inner !== "list") await expect(control(page)).toBeFocused();

        // A second press on its button.
        if (inner === "menu" || inner === "popover") {
          await open(page, inner, "mouse");
          await control(page).click();
          await alone(page, inner);
          await expect(control(page)).toBeFocused();
        }

        await open(page, inner, "mouse");
        await shut(page, it);
        if (around === "popover in dialog") await expect(dialog(page, "Around")).toBeVisible();
        expect(faults).toEqual([]);
      });
    }

  test("overlays inside: a calendar in a dialog closes alone", async ({ page }) => {
    await start(page, { outer: "dialog", inner: "date" });
    const field = PARTS.date.control(page);
    const opened = () => field.evaluate((el) => CSS.supports("selector(:open)") && el.matches(":open"));
    await field.click();
    await quiet(page);
    test.skip(!(await opened()), "This browser shows no calendar of its own to a test.");
    await page.keyboard.press("Escape");
    await quiet(page);
    await stays(page);
    await field.click();
    await quiet(page);
    expect(await opened()).toBe(true);
    await page.mouse.click(5, 5);
    await quiet(page);
    await stays(page);
    await expect(note(page)).toHaveValue("kept");
    // The next press beside is the window's.
    await page.mouse.click(5, 5);
    await expect(outer(page)).toHaveCount(0);
  });

  for (const around of ["dialog", "popover"] as const)
    for (const by of ["Escape", "a press beside"] as const)
      test(`overlays inside: a calendar that the keyboard opened in a ${around} closes alone by ${by}`, async ({ page }) => {
        await start(page, { outer: around, inner: "date" });
        const field = PARTS.date.control(page);
        await page.keyboard.press("Tab");
        await expect(field).toBeFocused();
        await page.keyboard.press("Space");
        await quiet(page);
        test.skip(!(await field.evaluate((el) => CSS.supports("selector(:open)") && el.matches(":open"))), "This browser shows no calendar of its own to a test.");
        const close = () => (by === "Escape" ? page.keyboard.press("Escape") : page.mouse.click(5, page.viewportSize()!.height - 5));
        await close();
        await quiet(page);
        await stays(page);
        await expect(note(page)).toHaveValue("kept");
        await close();
        await expect(outer(page)).toHaveCount(0);
      });

  // After Escape, Safari's engine goes on saying that the calendar is open. The press that opens it again counts anew.
  test("overlays inside: a calendar opened again after Escape in a dialog closes alone", async ({ page }) => {
    await start(page, { outer: "dialog", inner: "date" });
    // On its words: there the calendar stays open all the while, and in the middle of the field it closes for a moment.
    const press = () => PARTS.date.control(page).click({ position: { x: 6, y: 10 } });
    await press();
    await quiet(page);
    await page.keyboard.press("Escape");
    await quiet(page);
    await stays(page);
    await press();
    await quiet(page);
    await page.mouse.click(5, 5);
    await quiet(page);
    await stays(page);
    await page.mouse.click(5, 5);
    await expect(outer(page)).toHaveCount(0);
  });

  for (const [how, it] of [
    ["from right to left, a menu in a popover", { outer: "popover", inner: "menu", rtl: true }],
    ["compact, a popover in a dialog", { outer: "dialog", inner: "popover", compact: true }],
  ] as const)
    test(`overlays inside: ${how}`, async ({ page }) => {
      await start(page, it);
      await open(page, it.inner, "mouse");
      await expect.poll(() => onTop(PARTS[it.inner].panel(page))).toBe(true);
      await page.keyboard.press("Escape");
      await alone(page, it.inner);
      await open(page, it.inner, "mouse");
      const at = await freePlace(page, it.inner);
      await page.mouse.click(at.x, at.y);
      await alone(page, it.inner);
    });

  // Safari before 17, for one. Our panels are ordinary boxes there, and one key still closes one thing.
  for (const inner of ["menu", "confirm", "menu with a question", "tooltip", "card", "list", "popover"] as const)
    test(`overlays inside, without the popover feature: one Escape closes the ${inner} alone`, async ({ page }) => {
      const faults = await start(page, { outer: "popover", inner, old: true });
      await open(page, inner, "mouse");
      await page.keyboard.press("Escape");
      await alone(page, inner);
      if (!hovered(inner)) await expect(PARTS[inner].control(page)).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(outer(page)).toHaveCount(0);
      await expect(button(page, "Open")).toBeFocused();
      expect(faults).toEqual([]);
    });
});

test.describe("overlays inside, by a finger", () => {
  test.use({ hasTouch: true });
  test.skip(({ viewport }) => viewport!.width >= 640, "A finger is asked on the phone.");

  for (const [around, inner] of [
    ["popover", "confirm"],
    ["popover", "menu with a question"],
    ["dialog", "menu"],
    ["dialog", "confirm"],
    ["dialog", "list"],
    ["dialog", "popover"],
  ] as const)
    test(`overlays inside, by a finger: ${inner} in a ${around}`, async ({ page }) => {
      await start(page, { outer: around, inner });
      await open(page, inner, "finger");
      const at = await freePlace(page, inner);
      await page.touchscreen.tap(at.x, at.y);
      await alone(page, inner);
      await open(page, inner, "finger");
      if (inner === "menu" || inner === "popover") {
        await PARTS[inner].control(page).tap();
        await alone(page, inner);
      }
    });

  // A finger cannot rest on a thing: a hint does not open, and the press does its own work.
  test("overlays inside, by a finger: no hint comes in a popover", async ({ page }) => {
    await start(page, { outer: "popover", inner: "tooltip" });
    await PARTS.tooltip.control(page).tap();
    await page.waitForTimeout(400);
    await expect(page.getByRole("tooltip")).toHaveCount(0);
    await expect(outer(page)).toBeVisible();
  });
});
