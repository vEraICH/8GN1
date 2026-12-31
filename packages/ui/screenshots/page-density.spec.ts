import { join } from "node:path";
import { expect, test } from "@playwright/test";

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
