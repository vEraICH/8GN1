import { expect, type Page, test } from "@playwright/test";
import { expectFonts, expectReady } from "./ready";
import { expectSamePicture } from "./same-picture";
import { blockSamples, openSample, pluginSamples, samples } from "./sample-list";

// One screenshot per sample, per theme, per screen size (the sizes are the
// Playwright projects). The list is read from the sample files themselves, so
// a new sample is covered as soon as it is exported.
const THEMES = ["light", "dark"] as const;
// A state that is drawn in a compact region too. The page itself is comfortable (see theme.css), so both steps are
// looked at. Not on the phone: there a compact region is comfortable, and the picture would be the same one twice.
const denseSamples = blockSamples
  .filter((s) => (s.component === "screen-settings" && s.sample === "open") || (s.component === "number-tiles" && s.sample === "month"))
  .map((s) => ({ ...s, dense: true }));

for (const found of [...samples, ...blockSamples, ...denseSamples, ...pluginSamples]) {
  const { component, sample, kind } = found;
  const dense = "dense" in found;
  const plugin = "plugin" in found ? found.plugin : "";
  const prefix = kind === "block" ? "block " : plugin ? `plugin ${plugin} ` : "";
  for (const theme of THEMES) {
    const draw = async (page: Page, settle: number) => {
      await page.goto(`/?${plugin ? `plugin=${plugin}&component` : kind}=${component}&sample=${sample}&theme=${theme}${dense ? "&density=compact" : ""}`);
      await expectReady(page);
      // A part that loads after the page (the rich Markdown editor) says so in a status line. Wait for it to go.
      await expect(page.locator('[role="status"]', { hasText: "Loading" })).toHaveCount(0);
      if (settle) await page.waitForTimeout(settle);
      // Scrolling before the page has been drawn twice left a few pixels off in about 1 of 20 drawings of one sample.
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done)))));
      // Draw the whole page again from nothing. A page that was drawn in two steps (first "Loading", then
      // the real thing) can keep a few corner pixels from the first step, off by one colour step, and which
      // ones varies from load to load. Scrolling far away and back throws every drawn tile away.
      await page.evaluate(() => {
        document.documentElement.style.minHeight = "3000px";
        window.scrollTo(0, 2000);
      });
      await page.waitForTimeout(100);
      await page.evaluate(() => {
        window.scrollTo(0, 0);
        document.documentElement.style.minHeight = "";
      });
      await openSample(page);
      await expectFonts(page);
    };
    test(`${prefix}${component} / ${sample}${dense ? " / compact" : ""} / ${theme}`, async ({ page, browser }, info) => {
      test.skip(dense && info.project.use.viewport!.width < 640, "A compact region is comfortable on a phone.");
      await expectSamePicture({ page, browser, info, draw, name: `${prefix.replaceAll(" ", "-")}${component}-${sample}${dense ? "-compact" : ""}-${theme}.png` });
    });
  }
}
