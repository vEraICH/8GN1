import { expect, type Page, test } from "@playwright/test";
import { expectReady } from "./ready";

// The block "a screen's settings", as its example builds it: the keys, the press and the finger, and where the focus
// is afterwards. Only a browser can say: Safari, for one, does not give the focus to a button that is pressed.
async function draw(page: Page) {
  await page.goto("/?block=screen-settings&sample=closed");
  await expectReady(page);
}
const gear = (page: Page) => page.getByRole("button", { name: "Board settings" });
const columns = (page: Page) => page.getByRole("menuitem", { name: "Choose columns" });
const dialog = (page: Page) => page.getByRole("dialog", { name: "Choose columns" });

test("screen settings: by keys, and the focus comes back to the gear", async ({ page }) => {
  await draw(page);
  await gear(page).focus();
  await page.keyboard.press("Enter");
  const first = page.getByRole("menuitemcheckbox", { name: "Planning details" });
  await expect(first).toBeFocused();
  await page.keyboard.press("Space");
  await expect(first).not.toBeChecked();
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(gear(page)).toBeFocused();
  // Up opens it at the last entry: what opens something larger.
  await page.keyboard.press("ArrowUp");
  await expect(columns(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toBeVisible();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(page.getByRole("switch", { name: "Waiting" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  await expect(gear(page)).toBeFocused();
});

test("screen settings: by presses, what is larger opens beside the menu and gives the focus back", async ({ page }) => {
  await draw(page);
  await gear(page).click();
  await columns(page).click();
  await expect(dialog(page)).toBeVisible();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await dialog(page).getByRole("button", { name: "Done" }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(gear(page)).toBeFocused();
  // The page is alive again.
  await gear(page).click();
  await expect(page.getByRole("menu")).toBeVisible();
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });

  test("screen settings: a tap opens, turns a setting and goes on to the dialog", async ({ page }) => {
    await draw(page);
    await gear(page).tap();
    const finished = page.getByRole("menuitemcheckbox", { name: "Finished work" });
    await finished.tap();
    await expect(finished).toBeChecked();
    await expect(page.getByRole("menu")).toBeVisible();
    await columns(page).tap();
    await expect(dialog(page)).toBeVisible();
    await dialog(page).getByRole("button", { name: "Done" }).tap();
    await expect(dialog(page)).toHaveCount(0);
  });
});

test("screen settings: on a narrow and on a low window every entry can be reached", async ({ page }) => {
  for (const size of [{ width: 320, height: 568 }, { width: 568, height: 320 }]) {
    await page.setViewportSize(size);
    await draw(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width);
    await gear(page).focus();
    await page.keyboard.press("ArrowUp");
    await expect(columns(page)).toBeInViewport({ ratio: 1 });
    const box = (await page.getByRole("menu").boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(size.width);
    expect(box.y + box.height).toBeLessThanOrEqual(size.height);
  }
});
