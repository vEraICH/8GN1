import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import type { Case } from "./popover-focus.page";

// Where the focus goes when a popover closes. The browser closes the panel and gives the focus back by itself, and only
// a real one does both. The other tests have a popover that is made up.
const drawn = `/@fs${join(import.meta.dirname, "popover-focus.page.tsx")}`;
test.skip(({ viewport }) => viewport!.width < 640, "Nothing here depends on the width.");

async function draw(page: Page, it: Case, safari: boolean) {
  await page.goto("/");
  await page.evaluate(
    async ([from, one, asSafari]) => ((await import(from)) as typeof import("./popover-focus.page")).draw(one, asSafari),
    [drawn, it, safari] as const,
  );
  await expect(open(page)).toBeVisible();
}
const open = (page: Page) => page.getByRole("button", { name: "Open" });
const place = (page: Page) => page.getByRole("group", { name: "Place" });
const words = (page: Page) => page.getByRole("textbox", { name: "Words" });
const press = async (page: Page) => {
  await open(page).click();
  await expect(words(page)).toBeFocused();
};
const closes = async (page: Page) => {
  await expect(words(page)).toHaveCount(0);
  // What the browser does with the focus by itself has happened too.
  await page.waitForTimeout(100);
};
const ways = {
  Escape: (page: Page) => page.keyboard.press("Escape"),
  "its Apply button": (page: Page) => page.getByRole("button", { name: "Apply" }).click(),
  "a press on nothing": (page: Page) => page.getByText("Empty place").click(),
};

for (const safari of [false, true]) {
  const in_ = safari ? "as in Safari" : "as the browser is";

  for (const [name, way] of Object.entries(ways)) {
    for (const around of [undefined, "row"] as const) {
      test(`popover focus, ${in_}: in a dialog${around ? " and a row" : ""}, after ${name} its button has it`, async ({ page }) => {
        await draw(page, { dialog: true, place: around }, safari);
        await press(page);
        await way(page);
        await closes(page);
        await expect(open(page)).toBeFocused();
      });
    }

    for (const dialog of [false, true]) {
      // On the page itself a press beside the panel leaves the focus alone, so the owner's section has it anyway.
      test(`popover focus, ${in_}: what its owner does with it stays, after ${name}, ${dialog ? "in a dialog" : "on the page"}`, async ({ page }) => {
        await draw(page, { dialog, place: "section" }, safari);
        await press(page);
        await way(page);
        await closes(page);
        await expect(place(page)).toBeFocused();
      });
    }
  }

  test(`popover focus, ${in_}: it closes when the focus goes to the row around its button`, async ({ page }) => {
    await draw(page, { place: "row" }, safari);
    await press(page);
    // Back from the field to the button, and from the button to the row.
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Shift+Tab");
    await closes(page);
    await expect(place(page)).toBeFocused();
  });

  test(`popover focus, ${in_}: in a dialog a press on the row around its button leaves the focus there`, async ({ page }) => {
    await draw(page, { dialog: true, place: "row" }, safari);
    await press(page);
    await page.getByText("Place words").click();
    await closes(page);
    await expect(place(page)).toBeFocused();
  });
}
