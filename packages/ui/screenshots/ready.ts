import { expect, type Page } from "@playwright/test";

// Before a picture is taken: the sample is there, and it is drawn in our fonts. Else the test fails with a sentence that
// says why, before any picture is compared or written (#515).

export async function expectReady(page: Page) {
  const error = page.locator("[data-sample-error]");
  await expect(page.locator("[data-sample-ready]").or(error)).toBeVisible();
  if (await error.count()) throw new Error(await error.innerText());
  await expectFonts(page);
}

// The harness asks for the Latin letters of each font. Other letters, such as Greek, are a file of their own, which the
// browser only fetches when a sample writes them, also in a panel that is opened later.
export async function expectFonts(page: Page) {
  const failed = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((face) => face.status === "error").map((face) => `${face.family} ${face.weight}`);
  });
  if (failed.length) throw new Error(`A font is missing: ${failed.join(", ")} (did not load).`);
}
