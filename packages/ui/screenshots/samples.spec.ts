import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

// One screenshot per sample, per theme, per screen size (the sizes are the
// Playwright projects). The list is read from the sample files themselves, so
// a new sample is covered as soon as it is exported.
const THEMES = ["light", "dark", "tower"] as const;
const componentsDir = join(import.meta.dirname, "../src/components");

const samples = readdirSync(componentsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .flatMap((d) => {
    let source: string;
    try {
      source = readFileSync(join(componentsDir, d.name, `${d.name}.samples.tsx`), "utf8");
    } catch {
      return [];
    }
    return [...source.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => ({ component: d.name, sample: m[1]! }));
  });

for (const { component, sample } of samples) {
  for (const theme of THEMES) {
    test(`${component} / ${sample} / ${theme}`, async ({ page }) => {
      await page.goto(`/?component=${component}&sample=${sample}&theme=${theme}`);
      await expect(page.locator("[data-sample-ready]")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await expect(page).toHaveScreenshot(`${component}-${sample}-${theme}.png`, { maxDiffPixels: 0 });
    });
  }
}
