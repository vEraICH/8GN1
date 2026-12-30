import { join } from "node:path";
import { expect, test } from "@playwright/test";

// A long name in a chart's legend is cut, and never makes the chart wider than its place (#497). Only a browser lays
// out a grid, so it is asked. The charts and the places they stand in are in the plug-in.
const source = `/@fs${join(import.meta.dirname, "../../plugin-chart/test/drawn-legend.tsx")}`;
type Drawn = typeof import("../../plugin-chart/test/drawn-legend");

/** The legend's buttons reach this far to the start of the chart, so that their words begin where the title does. */
const HANGS = 6;

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => Promise.all(["400", "500"].map((weight) => document.fonts.load(`${weight} 12px ${getComputedStyle(document.body).fontFamily}`))));
});

for (const chart of ["bar", "line", "pie", "onePie"] as const) {
  for (const direction of ["ltr", "rtl"] as const) {
    test(`plugin chart legend of ${chart}, ${direction}: a long name stays inside the chart's place`, async ({ page }) => {
      const wrong = await page.evaluate(
        async ([from, one, way, hangs]) => {
          const { draw, outside, names } = (await import(from as string)) as Drawn;
          const found: string[] = [];
          for (const name of Object.keys(names) as (keyof typeof names)[])
            for (const place of ["block", "flex", "grid", "shrink", "item", "cell"] as const)
              for (const width of [150, 420]) {
                await draw(one as "bar", name, place, width, way as "ltr");
                const by = outside();
                if (by > (hangs as number)) found.push(`${name}, ${place}, ${width}: ${by} pixels outside`);
                const long = [...document.querySelectorAll("[data-8gn1-chart-legend-entry] .truncate")].find((part) => part.textContent === names[name])!;
                if (long.scrollWidth <= long.clientWidth) found.push(`${name}, ${place}, ${width}: the name is not cut`);
              }
          return found;
        },
        [source, chart, direction, HANGS] as const,
      );
      expect(wrong).toEqual([]);
    });
  }
}
