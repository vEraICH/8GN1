import { expect, type Page, test } from "@playwright/test";
import { expectSamePicture } from "./same-picture";

// What only a browser can say of a section in the shell's navigation: where its panel stands and how tall it may be, what
// a screen reader finds, and that the stylesheet and the code agree. The other tests have no layout.
test.skip(({ viewport }) => viewport!.width < 640, "A phone does not fold the navigation.");

async function open(page: Page, sample: string, theme = "light") {
  await page.goto(`/?component=shell&sample=${sample}&theme=${theme}`);
  await expect(page.locator("[data-sample-ready]")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
const icon = (page: Page) => page.getByRole("button", { name: "Berths", exact: true });
const panel = (page: Page) => page.locator("[data-8gn1-shell-nav-section] [data-8gn1-popover-content]");

for (const theme of ["light", "dark"]) {
  test(`shell / the panel of a folded section / ${theme}`, async ({ page, browser }, info) => {
    const draw = async (one: Page, settle: number) => {
      await open(one, "sectionsFolded", theme);
      if (settle) await one.waitForTimeout(settle);
      await icon(one).click();
      await expect(panel(one)).toBeVisible();
      await one.evaluate(() => Promise.all(document.getAnimations().map((movement) => movement.finished.catch(() => undefined))));
    };
    await expectSamePicture({ page, browser, info, draw, name: `shell-sectionPanel-${theme}.png` });
  });
}

test("shell section: folded to its icon it keeps its name, and its places are found once", async ({ page }) => {
  await open(page, "sectionsFolded");
  await expect(icon(page)).toHaveCount(1);
  await expect(page.getByRole("link", { name: "South quay" })).toHaveCount(0);
  await icon(page).click();
  await expect(page.getByRole("group", { name: "Berths" }).getByRole("link")).toHaveText(["North quay", "South quay", "Fuel dock"]);
  await expect(page.getByRole("link", { name: "South quay" })).toHaveCount(1);
});

test("shell section: the panel stands beside the navigation, and in a low window it scrolls", async ({ page }) => {
  await open(page, "sectionsFolded");
  await icon(page).click();
  const nav = (await page.locator("[data-8gn1-shell-nav]").boundingBox())!;
  const beside = (await panel(page).boundingBox())!;
  expect(beside.x).toBeGreaterThanOrEqual(nav.x + nav.width);
  expect(beside.x).toBeLessThan(nav.x + nav.width + 10);
  expect(Math.abs(beside.y - (await icon(page).boundingBox())!.y)).toBeLessThan(1);
  await page.keyboard.press("Escape");

  await page.setViewportSize({ width: 1280, height: 150 });
  await icon(page).click();
  const low = (await panel(page).boundingBox())!;
  expect(low.y).toBeGreaterThanOrEqual(0);
  expect(low.y + low.height).toBeLessThanOrEqual(150);
  expect(low.height).toBeLessThanOrEqual(120);
  await page.getByRole("link", { name: "Fuel dock" }).focus();
  await expect(page.getByRole("link", { name: "Fuel dock" })).toBeInViewport({ ratio: 0.9 });
});

test("shell section: a page from a server looks the same before its code has run", async ({ page }) => {
  for (const sample of ["sections", "sectionsFolded"]) {
    await open(page, sample);
    const after = await page.screenshot({ animations: "disabled" });
    // What the server writes when nobody has said whether it is open.
    await page.evaluate(() => document.querySelectorAll("[data-8gn1-shell-nav-section]").forEach((section) => section.setAttribute("data-open", "auto")));
    expect(after.equals(await page.screenshot({ animations: "disabled" })), sample).toBe(true);
  }
});
