import { expect, type Page, test } from "@playwright/test";

// What only a browser can see of the shell on a phone: what lies on top, what stays in sight, where the focus is. The
// shell's own tests have no stylesheet. The page is a sample, without its picture.
test.skip(({ viewport }) => viewport!.width >= 640, "A phone only.");

const open = async (page: Page, sample: string) => {
  await page.goto(`/?component=shell&sample=${sample}&theme=light`);
  await expect(page.locator("[data-sample-ready]")).toBeVisible();
  // More than one window tall, so that it can scroll.
  await page.evaluate(() => void document.querySelector("main")!.appendChild(document.createElement("div")).style.setProperty("height", "2000px"));
};
const menuButton = (page: Page) => page.locator("header [aria-haspopup=dialog]");
const nav = (page: Page) => page.locator("dialog nav");
const calm = (page: Page) => page.evaluate(() => Promise.allSettled(document.querySelector("dialog")!.getAnimations({ subtree: true }).map((movement) => movement.finished)));
/** The top of the bar in the window, after the page was scrolled. */
const barAfter = async (page: Page) => {
  await page.evaluate(() => scrollTo(0, 700));
  return page.evaluate(() => Math.round(document.querySelector("header")!.getBoundingClientRect().top));
};

test("shell: the bar stays in sight only where it holds the menu button", async ({ page }) => {
  await open(page, "side");
  expect(await barAfter(page)).toBe(0);
  await expect(menuButton(page)).toBeVisible();
  await open(page, "noNavigation");
  expect(await barAfter(page)).toBe(-700);
  await expect(menuButton(page)).toBeHidden();
});

test("shell: the drawer lies over the page, stands still over it, and gives the focus back", async ({ page }) => {
  await open(page, "side");
  await expect(nav(page)).toBeHidden();
  await menuButton(page).click();
  await calm(page);
  await expect(nav(page)).toBeVisible();
  await page.mouse.move(370, 400);
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  // Beside it: closed, and what lies there was not pressed.
  await page.mouse.click(370, 400);
  await calm(page);
  await expect(nav(page)).toBeHidden();
  await expect(menuButton(page)).toBeFocused();
});

test("shell: the current place is in sight in a long navigation, not behind the account", async ({ page }) => {
  await open(page, "longNavigation");
  await page.evaluate(() => {
    document.querySelector("dialog [aria-current]")!.removeAttribute("aria-current");
    [...document.querySelectorAll("dialog nav a")].find((place) => place.textContent === "Tug crews")!.setAttribute("aria-current", "page");
  });
  await menuButton(page).click();
  await calm(page);
  const seen = await page.evaluate(() => {
    const place = document.querySelector("dialog [aria-current]")!;
    const box = place.getBoundingClientRect();
    return [box.top + 2, box.bottom - 2].map((y) => place.contains(document.elementFromPoint(box.left + 40, y)));
  });
  expect(seen).toEqual([true, true]);
});

test("shell: a double tap on the menu button opens the drawer and presses nothing in it", async ({ page }) => {
  await open(page, "side");
  const box = (await menuButton(page).boundingBox())!;
  await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2, { delay: 20 });
  await calm(page);
  await expect(nav(page)).toBeVisible();
  expect(new URL(page.url()).hash).toBe("");
});

test("shell: turned to a desk and back, the page scrolls and the focus is kept", async ({ page }) => {
  await open(page, "side");
  await menuButton(page).click();
  await page.setViewportSize({ width: 1100, height: 600 });
  await expect(page.getByRole("button", { name: "Fold the navigation" })).toBeFocused();
  await expect(nav(page)).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(menuButton(page)).toBeFocused();
  await expect(nav(page)).toBeHidden();
  expect(await barAfter(page)).toBe(0);
});

test("shell: a section opens in the drawer, and only a place closes the drawer", async ({ page }) => {
  await open(page, "sectionClosed");
  await menuButton(page).click();
  await calm(page);
  const section = page.getByRole("button", { name: "Berths", exact: true });
  const place = page.getByRole("link", { name: "South quay" });
  await expect(place).toBeHidden();
  await section.click();
  await calm(page);
  // Under the section's name, in a row of its own, and as tall as a finger needs.
  const [name, first, second] = (await Promise.all([section, page.getByRole("link", { name: "North quay" }), place].map((one) => one.boundingBox()))) as { x: number; y: number; width: number; height: number }[];
  expect(first!.y).toBeGreaterThanOrEqual(name!.y + name!.height);
  expect(second!.y).toBeGreaterThanOrEqual(first!.y + first!.height);
  for (const row of [name!, first!, second!]) expect(row.height).toBeGreaterThanOrEqual(44);
  await place.click();
  await calm(page);
  await expect(nav(page)).toBeHidden();
  await expect(menuButton(page)).toBeFocused();
});

for (const by of ["a press", "the Enter key"]) {
  test(`shell: made as narrow as a phone while a section's panel is open by ${by}, the focus is kept`, async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 700 });
    await open(page, "sectionsFolded");
    const section = page.getByRole("button", { name: "Berths", exact: true });
    // Chromium takes the focus before or after it tells of the new width, so once says nothing.
    for (let i = 0; i < 4; i++) {
      await (by === "a press" ? section.click() : section.press("Enter"));
      await expect(page.getByRole("group", { name: "Berths" })).toBeVisible();
      await page.setViewportSize({ width: 390, height: 700 });
      await expect(menuButton(page)).toBeFocused();
      await page.setViewportSize({ width: 1100, height: 700 });
      // The page hears of a new width a moment later. A key sent before that opens the section in place, not its panel.
      // The button that folds the navigation says when it has heard.
      await expect(page.getByRole("button", { name: "Open the navigation", exact: true })).toBeVisible();
      await expect(page.locator("[data-8gn1-popover-content]")).toHaveCount(0);
    }
  });
}
