import { expect, type Page, test } from "@playwright/test";
import { expectFonts, expectReady } from "./ready";

// A font that does not come must stop the picture, not change it (#515). Both ways are planted here, from outside.
test.skip(({ viewport }) => viewport!.width < 640, "Fonts are the same at both widths.");

const open = (page: Page) => page.goto("/?component=button&sample=variants&theme=light");

test("fonts: a file that does not come is named, and the sample is not drawn", async ({ page }) => {
  await page.route(/space-grotesk.*\.woff2?/, (route) => route.abort());
  await open(page);
  await expect(expectReady(page)).rejects.toThrow('A font is missing: 500 1em "Space Grotesk" (did not load), 700 1em "Space Grotesk" (did not load).');
  await expect(page.locator("[data-sample-ready]")).toHaveCount(0);
});

test("fonts: a name that gives no face is named, and the sample is not drawn", async ({ page }) => {
  let planted = false;
  await page.route(/\/main\.tsx/, async (route) => {
    const response = await route.fetch();
    const code = await response.text();
    const body = code.replace(/(400 1em [^"]*")Inter Variable/, "$1Inter Variabel");
    planted = body !== code;
    await route.fulfill({ response, body });
  });
  await open(page);
  // The server may write the code with its quotes in another way: then nothing was planted, and this says so.
  await expect.poll(() => planted).toBe(true);
  await expect(expectReady(page)).rejects.toThrow('A font is missing: 400 1em "Inter Variabel" (no such face).');
  await expect(page.locator("[data-sample-ready]")).toHaveCount(0);
});

test("fonts: a file that is asked for only when its letters are written is named too", async ({ page }) => {
  await page.route(/inter-greek-.*\.woff2/, (route) => route.abort());
  await open(page);
  await expectReady(page);
  await page.evaluate(() => document.body.append("Ωμέγα"));
  await expect(expectFonts(page)).rejects.toThrow("A font is missing: Inter Variable 100 900 (did not load).");
});

// The Inter that the package loads has no baht sign. The sign then comes from the machine, and the same picture is drawn
// differently on two of them (#473). Only Chromium tells which font drew a letter.
test("fonts: a number with a baht sign is drawn by the fonts that travel with the page alone", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium tells it.");
  await page.goto("/?block=number-tiles&sample=month&theme=light");
  await expectReady(page);
  await expectFonts(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const { root } = await cdp.send("DOM.getDocument");
  const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: '[data-8gn1-block="number-tiles"] bdi' });
  const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
  expect(fonts.length).toBeGreaterThan(0);
  expect(fonts.filter((font) => !font.isCustomFont).map((font) => font.familyName)).toEqual([]);
});
