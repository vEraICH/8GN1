import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { test as large, twiceAsLarge } from "./large-text";
import { expectReady } from "./ready";

// A page starts comfortable, at every width (#675). jsdom has no heights, so this is asked of a browser.
const drawn = `/@fs${join(import.meta.dirname, "page-density.page.tsx")}`;

test("page density: a page without Density is comfortable, and a compact region is compact only at a desk", async ({ page, viewport }) => {
  await page.goto("/");
  await page.evaluate(async (from) => ((await import(from)) as typeof import("./page-density.page")).draw(), drawn);
  await expect(page.locator("[data-control]")).toHaveCount(8);
  const heights = await page.locator("[data-control]").evaluateAll((all) =>
    Object.fromEntries(all.map((one) => [one.getAttribute("data-control")!, one.getBoundingClientRect().height])),
  );
  const phone = viewport!.width < 640;
  const wanted = { page: { md: 35, lg: 43.75 }, compact: phone ? { md: 35, lg: 43.75 } : { md: 30, lg: 37.5 } };
  for (const where of ["page", "compact"] as const)
    for (const size of ["md", "lg"] as const)
      for (const what of ["field", "button"]) {
        // Half a tenth: an engine keeps a height in sixtieths or sixty-fourths of a pixel.
        expect(Math.abs(heights[`${where} ${size} ${what}`]! - wanted[where][size]), `${where} ${size} ${what} is ${heights[`${where} ${size} ${what}`]}`).toBeLessThan(0.05);
      }
});

// A comfortable step is a sixth more room, and with a person's text twice as large that room came out of the words: the
// page scrolled sideways under the pagination, and the drawer cut the names of places.
large("page density: with text twice as large on a phone, the pagination fits and the drawer's names are whole", async ({ large: person, viewport }) => {
  large.skip(viewport!.width >= 640, "A phone's width.");
  const page = await person.page();

  await page.goto("/?component=pagination&sample=basic&theme=light");
  await expectReady(page);
  await twiceAsLarge(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

  await page.goto("/?component=shell&sample=drawer&theme=light");
  await expectReady(page);
  await twiceAsLarge(page);
  await page.locator("[data-sample-trigger]").first().click();
  const drawer = page.locator("[data-8gn1-shell-drawer]");
  await expect(drawer.getByText("Arrivals")).toBeVisible();
  for (const name of [drawer.getByText("Arrivals"), drawer.getByText("Harbour").first()]) {
    expect(await name.evaluate((el) => el.scrollWidth - el.clientWidth), await name.innerText()).toBeLessThanOrEqual(0);
  }
});
