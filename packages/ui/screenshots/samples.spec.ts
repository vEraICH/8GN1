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
const editor = (sample: string) => pluginSamples.find((s) => s.component === "markdown-editor" && s.sample === sample)!;
denseSamples.push(...["rich", "opensInMarkdown"].map((sample) => ({ ...editor(sample), dense: true })));

// States of the Markdown editor that no sample shows by itself: a press in it, or the project of a client without the engine.
const tool = (page: Page, name: string) => page.getByRole("toolbar").getByRole("button", { name });
const editorStates = [
  { ...editor("opensInMarkdown"), state: "preview", act: (page: Page) => tool(page, "Preview").click() },
  { ...editor("narrow"), state: "more", act: (page: Page) => tool(page, "More").click() },
  {
    ...editor("rich"),
    state: "link",
    act: async (page: Page) => {
      await page.locator('[contenteditable="true"] p').first().click({ clickCount: 3 });
      await tool(page, "Link").click();
      await page.getByRole("textbox", { name: "Address" }).waitFor();
    },
  },
  {
    ...editor("rich"),
    state: "no-engine",
    // The engine's files answer as a project that never installed them does: with an error that names the package.
    before: (page: Page) =>
      page.route(/@milkdown/, (route) => route.fulfill({ contentType: "text/javascript", body: 'throw new Error("Cannot find package @milkdown/kit");' })),
    act: (page: Page) => tool(page, "Preview").waitFor(),
  },
];

for (const found of [...samples, ...blockSamples, ...denseSamples, ...pluginSamples, ...editorStates]) {
  const { component, sample, kind } = found;
  const dense = "dense" in found;
  const state = "state" in found ? `-${found.state}` : "";
  const plugin = "plugin" in found ? found.plugin : "";
  const prefix = kind === "block" ? "block " : plugin ? `plugin ${plugin} ` : "";
  for (const theme of THEMES) {
    const draw = async (page: Page, settle: number) => {
      if ("before" in found) await found.before(page);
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
      if ("act" in found) {
        await found.act(page);
        // The pointer is moved off, so that no tool is drawn as pointed at, and what opens has stopped moving.
        await page.mouse.move(0, 0);
        await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
      }
      await expectFonts(page);
    };
    test(`${prefix}${component} / ${sample}${state ? ` / ${state.slice(1)}` : ""}${dense ? " / compact" : ""} / ${theme}`, async ({ page, browser }, info) => {
      test.skip(dense && info.project.use.viewport!.width < 640, "A compact region is comfortable on a phone.");
      await expectSamePicture({ page, browser, info, draw, name: `${prefix.replaceAll(" ", "-")}${component}-${sample}${state}${dense ? "-compact" : ""}-${theme}.png` });
    });
  }
}
