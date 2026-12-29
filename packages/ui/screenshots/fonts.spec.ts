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
