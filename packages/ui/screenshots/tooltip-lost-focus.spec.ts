import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";

// A tooltip whose button loses the focus in the same moment it gets it is not shown, and keeps no Escape (#748). Whether a
// focus is the keyboard's, and when it is drawn, only a browser says.
const drawn = `/@fs${join(import.meta.dirname, "tooltip-lost-focus.page.tsx")}`;

async function draw(page: Page, inDialog: boolean) {
  await page.goto("/");
  await page.evaluate(async ([from, inDialog]) => ((await import(from as string)) as typeof import("./tooltip-lost-focus.page")).draw(inDialog as boolean), [drawn, inDialog] as const);
  if (inDialog) await page.getByRole("button", { name: "Open" }).click();
  await page.getByRole("textbox", { name: "Words" }).click();
}

test.describe("tooltip, lost focus", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name === "phone", "Keys."));

  test("tooltip: a focus that comes and goes in one step leaves none, and the next Escape is the dialog's", async ({ page }) => {
    await draw(page, true);
    await page.keyboard.press("F2");
    await page.waitForTimeout(600); // longer than the delay and the movement
    await expect(page.getByRole("tooltip").filter({ visible: true })).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Edit" })).toBeHidden();
  });

  test("tooltip: by the keyboard it still comes, and goes with the focus", async ({ page, browserName }) => {
    const tab = browserName === "webkit" ? "Alt+Tab" : "Tab"; // Safari's Tab passes buttons by; with Option it does not.
    await draw(page, false);
    await page.keyboard.press(`Shift+${tab}`);
    await expect(page.getByRole("tooltip", { name: "About the tool" })).toBeVisible();
    await page.keyboard.press(tab);
    await expect(page.getByRole("tooltip")).toBeHidden();
  });
});
