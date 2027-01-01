import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import type { Asked } from "./tabs.page";

const drawn = `/@fs${join(import.meta.dirname, "tabs.page.tsx")}`;

async function draw(page: Page, asked: Asked = {}) {
  await page.goto("/");
  await page.evaluate(async ([from, ask]) => ((await import(from as string)) as typeof import("./tabs.page")).draw(ask as Asked), [drawn, asked] as const);
  await page.getByRole("button", { name: "After" }).waitFor();
}
const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const change = (page: Page, next: object) => page.evaluate((n) => (window as unknown as { change: (next: object) => void }).change(n), next);
const said = (page: Page) => page.locator("output");

// #643: a tab that is disabled cannot take the focus, and as the one stop of the row it left the Tab key none.
const unusable: [string, Asked, string][] = [
  ["the selected tab is disabled", { off: ["Two"], props: { value: "Two" } }, "One"],
  ["no tab has the value", { props: { value: "nothing" } }, "One"],
  ["nothing is selected", { props: {} }, "One"],
  ["nothing is selected and the first is disabled", { off: ["One"], props: {} }, "Two"],
];
for (const [name, asked, stop] of unusable) {
  test(`tabs: the Tab key reaches ${stop} when ${name}, forward and backward, and selects nothing`, async ({ page }) => {
    await draw(page, asked);
    await button(page, "Before").focus();
    await page.keyboard.press("Tab");
    await expect(tab(page, stop)).toBeFocused();
    await expect(tab(page, stop)).toHaveAttribute("aria-selected", "false");
    await button(page, "After").focus();
    await page.keyboard.press("Shift+Tab");
    // A selected panel stands between the row and the button: here none is shown, or it is a stop of its own.
    if (!(await tab(page, stop).evaluate((e) => e === document.activeElement))) await page.keyboard.press("Shift+Tab");
    await expect(tab(page, stop)).toBeFocused();
    await expect(said(page)).toHaveText("");
  });
}

for (const key of ["Enter", "Space"]) {
  test(`tabs: ${key} selects the tab that the Tab key reached`, async ({ page }) => {
    await draw(page, { props: {} });
    await button(page, "Before").focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press(key);
    await expect(said(page)).toHaveText("One");
  });
}

test("tabs: an arrow key selects the tab it moves to, and a press the tab it presses", async ({ page }) => {
  await draw(page, { props: {} });
  await button(page, "Before").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowRight");
  await expect(tab(page, "Two")).toBeFocused();
  await expect(tab(page, "Two")).toHaveAttribute("aria-selected", "true");
  await tab(page, "Three").click();
  await expect(said(page)).toHaveText("Two,Three");
});

test("tabs: a click with nothing before it selects, and the app's own focus() selects nothing", async ({ page }) => {
  await draw(page, { props: {} });
  await tab(page, "Three").evaluate((e: HTMLElement) => e.focus());
  await expect(said(page)).toHaveText("");
  await tab(page, "Two").dispatchEvent("click");
  await expect(said(page)).toHaveText("Two");
});

test("tabs, manual: the arrow keys move and select nothing", async ({ page }) => {
  await draw(page, { off: ["One"], props: { activationMode: "manual" } });
  await button(page, "Before").focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowRight");
  await expect(tab(page, "Three")).toBeFocused();
  await expect(said(page)).toHaveText("");
});

test("tabs: from the row Tab goes to the panel, Shift+Tab back to the selected tab, and on out", async ({ page }) => {
  await draw(page, { props: { defaultValue: "Two" } });
  await button(page, "Before").focus();
  await page.keyboard.press("Tab");
  await expect(tab(page, "Two")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("tabpanel")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(tab(page, "Two")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(button(page, "Before")).toBeFocused();
  await expect(said(page)).toHaveText("");
});

test("tabs: the stop follows a tab that is disabled, enabled, removed and added while the page is open", async ({ page }) => {
  await draw(page, { props: { value: "Two" } });
  const reaches = async (name: string) => {
    await button(page, "Before").focus();
    await page.keyboard.press("Tab");
    await expect(tab(page, name)).toBeFocused();
  };
  await reaches("Two");
  // The one that has the focus is disabled.
  await change(page, { off: ["Two"] });
  await reaches("One");
  await change(page, { off: [] });
  await reaches("Two");
  await change(page, { names: ["One", "Three"] });
  await reaches("One");
  await change(page, { names: ["One", "Three", "Two"] });
  await reaches("Two");
  await expect(said(page)).toHaveText("");
});

test("tabs: after the focused tab is disabled, the Tab key still leaves the row and comes back", async ({ page }) => {
  await draw(page, { props: { defaultValue: "Two" } });
  await tab(page, "Two").focus();
  await change(page, { off: ["Two"] });
  await expect(tab(page, "Two")).toBeDisabled();
  await page.keyboard.press("Shift+Tab");
  if (!(await tab(page, "One").evaluate((e) => e === document.activeElement))) await page.keyboard.press("Shift+Tab");
  await expect(tab(page, "One")).toBeFocused();
});

test("tabs: in a fieldset that is disabled, and in a row with every tab disabled, the Tab key goes on", async ({ page }) => {
  await draw(page, { props: {} });
  for (const next of [{ fieldset: true }, { fieldset: false, off: ["One", "Two", "Three"] }]) {
    await change(page, next);
    await expect(tab(page, "One")).toBeDisabled();
    await expect.poll(() => page.locator('[role="tab"][tabindex="0"]').count()).toBe(0);
    await button(page, "Before").focus();
    await page.keyboard.press("Tab");
    await expect(button(page, "After")).toBeFocused();
  }
  await change(page, { off: [] });
  await button(page, "Before").focus();
  await page.keyboard.press("Tab");
  await expect(tab(page, "One")).toBeFocused();
});

test("tabs: the stop follows a change that React did not draw the row for", async ({ page }) => {
  await draw(page, { props: { value: "Two" } });
  for (const [change, stop] of [["tab.disabled = true", "One"], ["tab.disabled = false", "Two"], ["set.disabled = true", ""], ["set.disabled = false", "Two"]]) {
    await page.evaluate((what) => new Function("tab", "set", what)(document.querySelectorAll('[role="tab"]')[1], document.querySelector("fieldset")), change);
    await expect.poll(() => page.locator('[role="tab"][tabindex="0"]').allTextContents()).toEqual(stop ? [stop] : []);
  }
});

test("tabs, right to left: the Tab key reaches the first usable tab, and the left arrow moves on", async ({ page }) => {
  await draw(page, { rtl: true, off: ["One"], props: {} });
  await button(page, "Before").focus();
  await page.keyboard.press("Tab");
  await expect(tab(page, "Two")).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(tab(page, "Three")).toBeFocused();
  await expect(said(page)).toHaveText("Three");
});
