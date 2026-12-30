import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import type { Case, DialogCase } from "./parts-that-scroll.page";

// The rule for parts that scroll (docs/conventions/parts-that-scroll.md), and where a dialog puts the focus when its
// first field is not in sight. Only a browser knows the sizes.
const drawn = `/@fs${join(import.meta.dirname, "parts-that-scroll.page.tsx")}`;

async function draw(page: Page, it: Case) {
  const faults: string[] = [];
  page.on("pageerror", (error) => faults.push(error.message));
  page.on("console", (message) => message.type() === "error" && faults.push(message.text()));
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./parts-that-scroll.page")).draw(one), [drawn, it] as const);
  return faults;
}
async function open(page: Page, it: DialogCase) {
  const faults = await draw(page, { dialog: it });
  await page.getByRole("button", { name: "Open", exact: true }).click();
  await expect(win(page)).toBeVisible();
  await win(page).evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  return faults;
}
const win = (page: Page) => page.getByRole("dialog", { name: "Berth plan" });
const body = (page: Page) => page.locator("[data-8gn1-dialog-body]");
const note = (page: Page) => page.getByRole("textbox", { name: "Note" });
const scrolledDown = (of: Locator) => of.evaluate((el) => el.scrollTop);
const scrolledAlong = (of: Locator) => of.evaluate((el) => Math.abs(el.scrollLeft));
/** The arrow key moves it sideways. WebKit does nothing at the first press after the focus, so it is pressed again. */
const arrow = (page: Page, key: "ArrowLeft" | "ArrowRight", of: Locator) =>
  expect.poll(async () => {
    await page.keyboard.press(key);
    return scrolledAlong(of);
  }).toBeGreaterThan(10);
/** Whether the whole of it is inside the box. */
const inside = (it: Locator, box: Locator) =>
  Promise.all([it.boundingBox(), box.boundingBox()]).then(([a, b]) => a!.y >= b!.y - 1 && a!.y + a!.height <= b!.y + b!.height + 1);
const ring = (of: Locator) => of.evaluate((el) => (getComputedStyle(el).outlineStyle === "none" ? null : `${getComputedStyle(el).outlineWidth} ${getComputedStyle(el).outlineOffset}`));
const nothing = async (of: Locator) => {
  await expect(of).not.toHaveAttribute("tabindex");
  await expect(of).not.toHaveAttribute("role");
  await expect(of).not.toHaveAttribute("aria-label");
  await expect(of).not.toHaveAttribute("aria-labelledby");
};

for (const size of ["sm", "md", "lg"] as const) {
  test(`parts that scroll, a ${size} dialog with its field below: the focus is on the body, named, and the keys scroll`, async ({ page }) => {
    const faults = await open(page, { size });
    await expect(body(page)).toBeFocused();
    await expect(page.getByRole("group", { name: "Berth plan" })).toBeFocused();
    expect(await scrolledDown(body(page))).toBe(0);
    await page.keyboard.press("PageDown");
    await expect.poll(() => scrolledDown(body(page))).toBeGreaterThan(20);
    await page.keyboard.press("Tab");
    await expect(note(page)).toBeFocused();
    await expect.poll(() => inside(note(page), body(page))).toBe(true);
    expect(faults).toEqual([]);
  });

  test(`parts that scroll, a ${size} dialog with its field in sight: the field has the focus, as before`, async ({ page }) => {
    const faults = await open(page, { size, field: "first" });
    await expect(note(page)).toBeFocused();
    expect(await scrolledDown(body(page))).toBe(0);
    // The body scrolls all the same, and is a stop with a name.
    await expect(body(page)).toHaveAttribute("tabindex", "0");
    await expect(body(page)).toHaveAttribute("role", "group");
    expect(faults).toEqual([]);
  });
}

test("parts that scroll, a short dialog: the body is none of the three, and the field has the focus", async ({ page }) => {
  await open(page, { lines: 1 });
  await expect(note(page)).toBeFocused();
  await nothing(body(page));
});

test("parts that scroll, a dialog with text and no control at all: PageDown scrolls at once", async ({ page }) => {
  await open(page, { field: "none", footer: false });
  await expect(body(page)).toBeFocused();
  await page.keyboard.press("PageDown");
  await expect.poll(() => scrolledDown(body(page))).toBeGreaterThan(20);
});

test("parts that scroll, a lg dialog with only text: the body has the focus, not the close button in the corner", async ({ page }) => {
  await open(page, { size: "lg", field: "none", footer: false });
  await expect(body(page)).toBeFocused();
  await page.keyboard.press("PageDown");
  await expect.poll(() => scrolledDown(body(page))).toBeGreaterThan(20);
});

test("parts that scroll, a short lg dialog with only text: the close button has the focus, as before", async ({ page }) => {
  await open(page, { size: "lg", field: "none", footer: false, lines: 1 });
  await expect(page.getByRole("button", { name: "Close" })).toBeFocused();
});

test("parts that scroll, a dialog with text and buttons under it: the first button has the focus, as before", async ({ page }) => {
  await open(page, { field: "none" });
  await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
});

test("parts that scroll, a field that is switched off or not drawn does not count as the first one in sight", async ({ page }) => {
  await open(page, { dead: true });
  await expect(body(page)).toBeFocused();
});

test("parts that scroll, such fields do not send the focus away from a field that is in sight", async ({ page }) => {
  await open(page, { dead: true, field: "first" });
  await expect(note(page)).toBeFocused();
});

test("parts that scroll, a scroll stop in sight above a field that is not: it is no control, and the body has the focus", async ({ page }) => {
  await open(page, { stop: true });
  await expect(body(page)).toBeFocused();
});

test("parts that scroll, a field with autoFocus keeps the focus, in sight or not", async ({ page }) => {
  await open(page, { autoFocus: true });
  await expect(note(page)).toBeFocused();
});

test("parts that scroll, a part of the caller's own with the field below: the window has the focus", async ({ page }) => {
  await open(page, { size: "lg", own: true });
  await expect(win(page)).toBeFocused();
  await expect(note(page)).not.toBeFocused();
});

// In sight is at least half of the control, or of the box when the control is the larger, down and sideways.
for (const [words, at, seen] of [
  ["28 of its 40 pixels in sight", { down: 172 }, true],
  ["12 of its 40 pixels in sight", { down: 188 }, false],
  ["out of sight sideways", { along: 1500 }, false],
] as const) {
  test(`parts that scroll, a field with ${words}: ${seen ? "it" : "the window"} has the focus`, async ({ page }) => {
    await open(page, { at });
    await expect(seen ? note(page) : win(page)).toBeFocused();
  });
}

test("parts that scroll, a text box taller than the window, at the top: it has the focus", async ({ page }) => {
  await open(page, { field: "first", tall: true });
  await expect(note(page)).toBeFocused();
});

test("parts that scroll, a body with a name of its own keeps it", async ({ page }) => {
  await open(page, { bodyLabel: "The plan in full" });
  await expect(page.getByRole("group", { name: "The plan in full" })).toBeFocused();
  await expect(body(page)).not.toHaveAttribute("aria-labelledby");
});

test("parts that scroll, a dialog without a body, its field below: the window has the focus, and the keys scroll it", async ({ page }) => {
  await open(page, { bare: true });
  await expect(win(page)).toBeFocused();
  await page.keyboard.press("PageDown");
  await expect.poll(() => scrolledDown(win(page))).toBeGreaterThan(20);
});

test("parts that scroll, where the window scrolls instead of the body: the window has the focus", async ({ page }) => {
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 230 });
  await open(page, {});
  await expect(win(page)).toBeFocused();
  await nothing(body(page));
  await page.keyboard.press("PageDown");
  await expect.poll(() => scrolledDown(win(page))).toBeGreaterThan(20);
});

test("parts that scroll, a body that takes the focus draws its ring inside its edge", async ({ page }) => {
  await open(page, {});
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(body(page)).toBeFocused();
  expect(await ring(body(page))).toBe("2px -2px");
});

test("parts that scroll, a dialog that is resized: the stop goes when nothing is left to scroll, and comes back", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await open(page, { lines: 6, field: "first" });
  await expect(body(page)).toHaveAttribute("tabindex", "0");
  await page.setViewportSize({ width: 390, height: 1400 });
  await expect(body(page)).not.toHaveAttribute("role");
  await nothing(body(page));
  await page.setViewportSize({ width: 390, height: 500 });
  await expect(page.getByRole("group", { name: "Berth plan" })).toHaveAttribute("tabindex", "0");
});

const frames = (page: Page) => page.locator("[data-8gn1-table-frame]");

for (const name of ["caption", "aria-label", "aria-labelledby", "title", "both"] as const) {
  test(`parts that scroll, a table named by ${name} that is wider than its space: a stop, a group with that name`, async ({ page }) => {
    const faults = await draw(page, { tables: [{ name }] });
    const group = page.getByRole("group", { name: "Work of week 1" });
    await expect(group).toHaveAttribute("tabindex", "0");
    await page.getByRole("button", { name: "Before" }).focus();
    await page.keyboard.press("Tab");
    await expect(frames(page)).toBeFocused();
    expect(await ring(frames(page))).toBe("2px -2px");
    await arrow(page, "ArrowRight", frames(page));
    expect(faults).toEqual([]);
  });
}

for (const later of ["drawn anew", "an id of its own"] as const) {
  test(`parts that scroll, a table whose caption is later ${later}: the frame keeps its name`, async ({ page }) => {
    await draw(page, { tables: [{ name: "caption", later }] });
    const group = page.getByRole("group", { name: "Work of week 1" });
    await expect(group).toHaveAttribute("tabindex", "0");
    const caption = await page.locator("caption").elementHandle();
    const id = await caption!.evaluate((el) => el.id);
    await page.evaluate(() => window.dispatchEvent(new Event("later")));
    await expect.poll(() => caption!.evaluate((el, was) => el.isConnected && el.id === was, id)).toBe(false);
    await expect(group).toHaveAttribute("tabindex", "0");
  });
}

test("parts that scroll, a table that gets another aria-label: the frame follows", async ({ page }) => {
  await draw(page, { tables: [{ name: "aria-label" }] });
  await expect(page.getByRole("group", { name: "Work of week 1" })).toHaveCount(1);
  await page.locator("table").evaluate((el) => el.setAttribute("aria-label", "Work of March"));
  await expect(page.getByRole("group", { name: "Work of March" })).toHaveCount(1);
});

test("parts that scroll, a table that fits: none of the three", async ({ page }) => {
  await draw(page, { tables: [{ width: 900, name: "caption" }] });
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(frames(page)).toBeVisible();
  await nothing(frames(page));
});

test("parts that scroll, a table without a name: a stop and a group all the same", async ({ page }) => {
  await draw(page, { tables: [{}] });
  await expect(frames(page)).toHaveAttribute("tabindex", "0");
  await expect(frames(page)).toHaveAttribute("role", "group");
  await expect(frames(page)).toHaveAttribute("data-8gn1-scroll-stop", "");
  await expect(frames(page)).not.toHaveAttribute("aria-label");
  await expect(frames(page)).not.toHaveAttribute("aria-labelledby");
});

test("parts that scroll, two tables in one page: each has its own name", async ({ page }) => {
  await draw(page, { tables: [{ name: "caption" }, { name: "caption" }] });
  await expect(page.getByRole("group", { name: "Work of week 1" })).toHaveAttribute("tabindex", "0");
  await expect(page.getByRole("group", { name: "Work of week 2" })).toHaveAttribute("tabindex", "0");
});

test("parts that scroll, a table from right to left: the arrow key to the left scrolls it", async ({ page }) => {
  await draw(page, { tables: [{ name: "caption", rtl: true }] });
  await expect(frames(page)).toHaveAttribute("tabindex", "0");
  await frames(page).focus();
  await arrow(page, "ArrowLeft", frames(page));
});

test("parts that scroll, a table whose box grows: the stop goes, and comes when the box is narrow again", async ({ page }) => {
  await draw(page, { tables: [{ name: "caption" }] });
  const box = page.locator("[data-box]");
  await expect(frames(page)).toHaveAttribute("tabindex", "0");
  await box.evaluate((el) => (el.style.width = "1000px"));
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(frames(page)).not.toHaveAttribute("tabindex");
  await nothing(frames(page));
  await box.evaluate((el) => (el.style.width = "260px"));
  await expect(frames(page)).toHaveAttribute("tabindex", "0");
});

test("parts that scroll, a table that fits until the text is twice as large", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await draw(page, { tables: [{ width: 640, name: "caption" }] });
  await expect(frames(page)).toBeVisible();
  await nothing(frames(page));
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  await expect(frames(page)).toHaveAttribute("tabindex", "0");
});

test("parts that scroll, a table's frame that has the focus stays a stop until the focus goes", async ({ page }) => {
  await draw(page, { tables: [{ name: "caption" }] });
  await frames(page).focus();
  await page.locator("[data-box]").evaluate((el) => (el.style.width = "1000px"));
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(frames(page)).toBeFocused();
  await expect(frames(page)).toHaveAttribute("tabindex", "0");
  await page.getByRole("button", { name: "Before" }).focus();
  await expect(frames(page)).not.toHaveAttribute("tabindex");
});

const code = (page: Page) => page.locator("[data-8gn1-markdown] pre");
const wide = (page: Page) => page.locator("[data-8gn1-markdown] table").locator("..");

for (const rtl of [false, true]) {
  test(`parts that scroll, Markdown${rtl ? " from right to left" : ""}: a code block and a table that are wider are stops with names`, async ({ page }) => {
    const faults = await draw(page, { markdown: { width: 240, rtl } });
    await expect(page.getByRole("group", { name: "Code" })).toHaveAttribute("tabindex", "0");
    await expect(page.getByRole("group", { name: "Table" })).toHaveAttribute("tabindex", "0");
    await expect(page.locator("[data-8gn1-scroll-stop]")).toHaveCount(2);
    await page.getByRole("button", { name: "Before" }).focus();
    await page.keyboard.press("Tab");
    await expect(code(page)).toBeFocused();
    expect(await ring(code(page))).toBe("2px -2px");
    await arrow(page, rtl ? "ArrowLeft" : "ArrowRight", code(page));
    await page.keyboard.press("Tab");
    await expect(wide(page)).toBeFocused();
    expect(await ring(wide(page))).toBe("2px -2px");
    expect(faults).toEqual([]);
  });
}

test("parts that scroll, Markdown: a code block that has the focus stays a stop until the focus goes", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await draw(page, { markdown: { width: 240 } });
  await code(page).focus();
  await page.locator("[data-box]").evaluate((el) => (el.style.width = "1200px"));
  await expect(wide(page)).not.toHaveAttribute("tabindex");
  await expect(code(page)).toBeFocused();
  await expect(code(page)).toHaveAttribute("tabindex", "0");
  await page.getByRole("button", { name: "Before" }).focus();
  await nothing(code(page));
});

test("parts that scroll, Markdown: the names are the caller's when given, and nothing is a stop where all fits", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await draw(page, { markdown: { width: 240, codeLabel: "รหัส", tableLabel: "ตาราง" } });
  await expect(page.getByRole("group", { name: "รหัส" })).toHaveCount(1);
  await expect(page.getByRole("group", { name: "ตาราง" })).toHaveCount(1);
  await page.locator("[data-box]").evaluate((el) => (el.style.width = "1200px"));
  await expect(code(page)).not.toHaveAttribute("tabindex");
  await nothing(code(page));
  await nothing(wide(page));
});
