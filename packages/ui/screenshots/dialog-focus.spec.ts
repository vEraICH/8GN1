import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import type { Case } from "./dialog-focus.page";

// Where the focus is in an open dialog after the control that had it has gone, is hidden or is switched off (#454), and
// after a press on nothing beside a menu (#449). Only a browser does with the focus what a browser does.
const drawn = `/@fs${join(import.meta.dirname, "dialog-focus.page.tsx")}`;
test.skip(() => test.info().project.name !== "desktop", "The width matters only for the drawer, which sets its own.");

async function draw(page: Page, it: Case = {}) {
  const faults: string[] = [];
  page.on("pageerror", (error) => faults.push(error.message));
  page.on("console", (message) => message.type() === "error" && faults.push(message.text()));
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./dialog-focus.page")).draw(one), [drawn, it] as const);
  const where = it.where ?? "dialog";
  if (where === "drawer") await button(page, "Open the navigation").click();
  else if (where !== "popover") await button(page, "Open").click();
  if (where === "inner") await button(page, "Inner").click();
  if (where === "popover" || where === "popover-in-dialog") await button(page, "Panel").click();
  await settled(page);
  return faults;
}
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
/** What has the focus: its name, or what kind of box it is. */
const at = (page: Page) =>
  page.evaluate(() => {
    const it = document.activeElement!;
    if (it === document.body) return "the page";
    if (it.matches("[data-8gn1-dialog-content]")) return `dialog ${document.getElementById(it.getAttribute("aria-labelledby")!)!.textContent}`;
    if (it.matches("[data-8gn1-popover-content]")) return "the panel";
    if (it.parentElement?.matches("[data-8gn1-shell-drawer]")) return "the drawer";
    if (it.matches("input")) return it.getAttribute("aria-label") ?? it.getAttribute("role") ?? "a field";
    return it.getAttribute("aria-label") ?? it.textContent!.trim();
  });
/** Longer than anything of ours waits. */
const settled = (page: Page) => page.waitForTimeout(250);
/** By the keyboard: the focus on it, and Enter. */
const enter = async (page: Page, name: string) => {
  await button(page, name).focus();
  await page.keyboard.press("Enter");
  await settled(page);
};
const BOX = { dialog: "dialog Open window", inner: "dialog Inner window", "popover-in-dialog": "the panel", popover: "the panel" } as const;

for (const where of ["dialog", "inner", "popover-in-dialog", "popover"] as const) {
  test(`lost focus, ${where}: a row deleted by the keyboard leaves it on the window, and Tab goes to what followed`, async ({ page }) => {
    const faults = await draw(page, { where });
    await enter(page, "Delete row 2");
    await expect(button(page, "Delete row 2")).toHaveCount(0);
    expect(await at(page)).toBe(BOX[where]);
    await page.keyboard.press("Tab");
    expect(await at(page)).toBe("Delete row 3");
    await enter(page, "Delete row 3");
    expect(await at(page)).toBe(BOX[where]);
    await page.keyboard.press("Shift+Tab");
    expect(await at(page)).toBe("Delete row 1");
    expect(faults).toEqual([]);
  });
}

for (const [name, control] of [
  ["disabled", "Save it"],
  ["hidden", "Hide me"],
  ["hidden by a class", "Hide me by class"],
  ["not visible", "Unsee me"],
  ["in a fieldset that is disabled", "Lock the set"],
  ["made inert", "Make inert"],
] as const) {
  test(`lost focus: a button that is ${name} while it has it leaves it on the dialog`, async ({ page }) => {
    const faults = await draw(page);
    await enter(page, control);
    expect(await at(page)).toBe("dialog Open window");
    expect(faults).toEqual([]);
  });
}

test("lost focus: a button that saves, disabled and then enabled again, keeps the place for Tab", async ({ page }) => {
  await draw(page);
  await enter(page, "Save it");
  await page.evaluate(() => window.dispatchEvent(new Event("again")));
  await expect(button(page, "Save it")).toBeEnabled();
  await settled(page);
  expect(await at(page)).toBe("dialog Open window");
  await page.keyboard.press("Tab");
  expect(await at(page)).toBe("Hide me");
});

test("lost focus: a field that is disabled while it has it leaves it on the dialog", async ({ page }) => {
  await draw(page);
  await page.getByRole("textbox", { name: "Field to switch off" }).focus();
  await page.keyboard.press("Enter");
  await settled(page);
  expect(await at(page)).toBe("dialog Open window");
});

for (const late of [undefined, 50] as const) {
  test(`lost focus: the app's own focus on the next step wins${late ? ", also a moment later" : ""}, and nothing else is focused between`, async ({ page }) => {
    await draw(page, { late: late === undefined ? undefined : 0 });
    await button(page, "Next step").focus();
    await page.evaluate(() => {
      const all: string[] = [];
      Object.assign(window, { all });
      document.addEventListener("focusin", (event) => all.push((event.target as Element).getAttribute("aria-label") ?? (event.target as Element).tagName), true);
    });
    await page.keyboard.press("Enter");
    await settled(page);
    expect(await page.evaluate(() => (window as unknown as { all: string[] }).all)).toEqual(["First of step two"]);
  });
}

test("lost focus: a row that asked before it went leaves it on the dialog under the question", async ({ page }) => {
  await draw(page);
  await enter(page, "Remove 1");
  await button(page, "Yes").click();
  // The question must have gone first, which takes longer than `settled` on a busy machine.
  await expect.poll(() => at(page)).toBe("dialog Open window");
  await page.keyboard.press("Tab");
  expect(await at(page)).toBe("Remove 2");
});

test("lost focus: one Escape after it closes one thing", async ({ page }) => {
  await draw(page, { where: "popover-in-dialog" });
  await enter(page, "Delete row 2");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "In the panel" })).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "Open window" })).toBeVisible();
  expect(await at(page)).toBe("Panel");
});

test("lost focus: it goes back to the opener after closing, also after something went", async ({ page }) => {
  await draw(page);
  await enter(page, "Delete row 2");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await settled(page);
  expect(await at(page)).toBe("Open");
});

test("lost focus: with two rows before it, Shift+Tab goes to the one right before", async ({ page }) => {
  await draw(page);
  await enter(page, "Delete row 3");
  await page.keyboard.press("Shift+Tab");
  expect(await at(page)).toBe("Delete row 2");
});

test("lost focus: a field that the page cannot measure keeps it while something else changes", async ({ page }) => {
  await draw(page);
  const change = () => page.evaluate(() => window.dispatchEvent(new Event("tick")));
  const field = page.getByRole("textbox", { name: "Own field" });
  await field.focus();
  await page.keyboard.type("ab");
  await change();
  await settled(page);
  await page.keyboard.type("cd");
  await expect(field).toHaveValue("abcd");
  await page.evaluate(() => document.querySelector<HTMLElement>("canvas button")!.focus());
  await change();
  await settled(page);
  expect(await at(page)).toBe("In the canvas");
});

test("lost focus: a blur that the app asks for is left alone", async ({ page }) => {
  await draw(page);
  await button(page, "After all").focus();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await settled(page);
  expect(await at(page)).toBe("the page");
});

for (const where of ["dialog", "popover-in-dialog", "popover"] as const) {
  test(`menu beside, ${where}: a press on nothing gives the focus back to the menu's button`, async ({ page }) => {
    await draw(page, { where });
    await button(page, "Actions").click();
    await expect(page.getByRole("menu")).toBeVisible();
    await page.getByText("Empty place").click();
    await expect(page.getByRole("menu")).toHaveCount(0);
    await settled(page);
    expect(await at(page)).toBe("Actions");
  });
}

test("menu beside: a press on a control gives that control the focus", async ({ page }) => {
  await draw(page);
  await button(page, "Actions").click();
  await button(page, "After all").click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await settled(page);
  expect(await at(page)).toBe("After all");
});

test("menu beside: a press on a card that can take the focus leaves it there", async ({ page }) => {
  await draw(page);
  await button(page, "Actions").click();
  await page.getByText("Words of the card").click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await settled(page);
  expect(await at(page)).toBe("A card");
});


test("menu beside: a press on the shade closes the menu, gives its button the focus and leaves the dialog", async ({ page }) => {
  await draw(page);
  await button(page, "Actions").click();
  await page.mouse.click(8, 8);
  await expect(page.getByRole("menu")).toHaveCount(0);
  await settled(page);
  await expect(page.getByRole("dialog", { name: "Open window" })).toBeVisible();
  expect(await at(page)).toBe("Actions");
});


test("lost focus: a row deleted by the mouse leaves it on the dialog, and Tab goes to what followed", async ({ page }) => {
  await draw(page);
  await button(page, "Delete row 2").click();
  await settled(page);
  expect(await at(page)).toBe("dialog Open window");
  await page.keyboard.press("Tab");
  expect(await at(page)).toBe("Delete row 3");
});

test("lost focus: after a press on nothing, Tab goes on from there and not from the control that went", async ({ page }) => {
  await draw(page);
  await enter(page, "Delete row 3");
  await page.getByText("Empty place").click();
  await page.keyboard.press("Tab");
  expect(await at(page)).toBe("Delete row 1");
});

test("lost focus: a question whose request is out keeps the focus, on the question", async ({ page }) => {
  await draw(page);
  await enter(page, "Send it");
  await enter(page, "Send now");
  expect(await at(page)).toBe("dialog Send it?");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Send it?" })).toBeVisible();
});

test("lost focus: of radios with one name, Tab goes to the chosen one", async ({ page }) => {
  await draw(page);
  await enter(page, "Take the choice away");
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement!.parentElement!.textContent!.trim())).toBe("Low");
});

test("menu beside, in a body that scrolls: a press on its words is a press on nothing", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 420 });
  await draw(page, { body: true });
  await expect(page.locator("[data-8gn1-dialog-body]")).toHaveAttribute("tabindex", "0");
  await button(page, "Actions").click();
  // The menu may lie over the words at the top: a press on the card's side of the body.
  await page.getByText("Words of the card").scrollIntoViewIfNeeded();
  await page.locator("[data-8gn1-dialog-body]").click({ position: { x: 400, y: 6 } });
  await expect(page.getByRole("menu")).toHaveCount(0);
  await settled(page);
  expect(await at(page)).toBe("Actions");
  // A popover's button the same, by the same rule.
  await button(page, "Filters").click();
  await page.locator("[data-8gn1-dialog-body]").click({ position: { x: 400, y: 6 } });
  await expect(page.getByRole("dialog", { name: "Filters" })).toHaveCount(0);
  await settled(page);
  expect(await at(page)).toBe("Filters");
});

test("menu beside: a press that is dragged away leaves the menu, and Escape then gives its button the focus", async ({ page }) => {
  await draw(page);
  await button(page, "Actions").click();
  const words = (await page.getByText("Empty place").boundingBox())!;
  await page.mouse.move(words.x + 300, words.y + words.height / 2);
  await page.mouse.down();
  await page.mouse.move(words.x + 300, words.y - 30, { steps: 3 });
  await page.mouse.up();
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await settled(page);
  await expect(page.getByRole("dialog", { name: "Open window" })).toBeVisible();
  expect(await at(page)).toBe("Actions");
});

test("menu beside: words that a person selects stay selected", async ({ page }) => {
  await draw(page);
  await button(page, "Actions").click();
  const words = (await page.getByText("Empty place").boundingBox())!;
  await page.mouse.move(words.x + 1, words.y + words.height / 2);
  await page.mouse.down();
  await page.mouse.move(words.x + 70, words.y + words.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await settled(page);
  expect(await page.evaluate(() => getSelection()!.toString())).toContain("Empty");
  expect(await at(page)).not.toBe("Actions");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 700 } });
  test("lost focus: in the drawer of the shell, a row that went leaves it on the drawer, and Tab goes to what followed", async ({ page }) => {
    const faults = await draw(page, { where: "drawer" });
    await enter(page, "Delete row 2");
    expect(await at(page)).toBe("the drawer");
    await page.keyboard.press("Tab");
    expect(await at(page)).toBe("Delete row 3");
    await page.keyboard.press("Escape");
    await settled(page);
    expect(await at(page)).toBe("Open the navigation");
    expect(faults).toEqual([]);
  });

  test("menu beside, drawer: a press on nothing gives the focus back to the menu's button", async ({ page }) => {
    await draw(page, { where: "drawer" });
    await button(page, "Actions").click();
    await page.getByRole("group", { name: "Harbour" }).click({ position: { x: 250, y: 4 } });
    await expect(page.getByRole("menu")).toHaveCount(0);
    await settled(page);
    expect(await at(page)).toBe("Actions");
  });
});
