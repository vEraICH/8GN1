import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";

// From right to left, a sign stays before its number: "-4" and not "4-", "<1%" and not ">1%", "+2" and not "2+".
// Only a browser lays letters out, so it is asked where each sign is drawn. The page is in the plug-in.
const source = `/@fs${join(import.meta.dirname, "../../plugin-chart/test/drawn-signs.tsx")}`;
type Drawn = typeof import("../../plugin-chart/test/drawn-signs");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => Promise.all(["400", "500"].map((weight) => document.fonts.load(`${weight} 12px ${getComputedStyle(document.body).fontFamily}`))));
});

/** Draws a chart, opens its tooltip from the keyboard, and gives every sign. What is only spoken is left out: a screen
    reader reads the letters in the order they were written, however they would be laid out. */
async function signs(page: Page, chart: Parameters<Drawn["draw"]>[0], unit: boolean, keys: string[]) {
  await page.evaluate(async ([from, one, with_]) => ((await import(from as string)) as Drawn).draw(one as "bar", with_ as boolean), [source, chart, unit] as const);
  if (keys.length) await page.locator("[role=application]").focus();
  for (const key of keys) await page.keyboard.press(key);
  if (keys.length) await expect(page.locator("[role=application] [dir].absolute")).toBeVisible();
  const all = await page.evaluate(async (from) => ((await import(from)) as Drawn).signs(), source);
  return all.filter((one) => one.where !== "said");
}

for (const [chart, keys, places] of [
  ["bar", ["Home"], ["drawing", "table", "tooltip"]],
  ["sideways", ["Home"], ["drawing", "table", "tooltip"]],
  ["line", ["Home"], ["drawing", "table", "tooltip"]],
  ["pie", ["End", "ArrowLeft"], ["list", "table", "tooltip"]],
  ["many", ["End"], ["tooltip"]],
  ["sparkline", [], ["sentence"]],
] as const) {
  test(`plugin chart from right to left, ${chart}: every sign stands before its number`, async ({ page }) => {
    for (const unit of [false, true]) {
      const found = await signs(page, chart, unit, [...keys]);
      expect([...new Set(found.map((one) => one.where))].sort()).toEqual([...places]);
      expect(found.filter((one) => !one.before)).toEqual([]);
    }
  });
}
