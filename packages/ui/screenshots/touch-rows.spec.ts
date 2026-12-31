import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { expectFonts } from "./ready";

// On a phone, where a press lands in rows of buttons (#642), and around the large controls (#652).
const drawn = `/@fs${join(import.meta.dirname, "touch-rows.page.tsx")}`;
test.skip(({ viewport }) => viewport!.width >= 640, "A touch area is a phone's.");
test.use({ hasTouch: true });

async function draw(page: Page, name: "drawTable" | "drawLarge", ...asked: unknown[]) {
  await page.goto("/");
  await page.evaluate(
    async ([from, name, asked]) => (((await import(from as string)) as typeof import("./touch-rows.page"))[name as "drawTable"] as (...all: unknown[]) => void)(...(asked as unknown[])),
    [drawn, name, asked] as const,
  );
  await expect(page.getByRole("button").first()).toBeVisible();
  await expectFonts(page);
}

/** The points of the drawn buttons of the middle row that press something else. The corners, which are round and not
 *  drawn, are left out: the sides are tried between them, and the top and the bottom along the middle. */
const strays = (page: Page) =>
  page.locator('[data-row="2"]').evaluateAll((buttons) =>
    buttons.flatMap((button) => {
      const { left, top, width, height } = button.getBoundingClientRect();
      const across = [1, width / 4, width / 2, (width * 3) / 4, width - 1];
      const points = across.flatMap((x) => Array.from({ length: Math.floor(height) - 7 }, (_, i) => [x, 4 + i] as const));
      for (const y of [0.5, 1.5, height - 1.5, height - 0.5]) for (const x of [width / 4, width / 2, (width * 3) / 4]) points.push([x, y]);
      return points.filter(([x, y]) => !button.contains(document.elementFromPoint(left + x, top + y))).map(([x, y]) => `${button.textContent} ${Math.round(x)},${Math.round(y)}`);
    }),
  );

for (const density of ["comfortable", "compact"] as const)
  for (const size of ["sm", "md"] as const)
    for (const many of [false, true]) {
      test(`a Table as it comes, ${density}, ${size}, ${many ? "three buttons" : "one button"} in a cell: every point of a button is its own`, async ({ page }) => {
        await draw(page, "drawTable", size, many, density);
        expect(await strays(page)).toEqual([]);
        // What the two instruction files say of rows holds here.
        expect((await page.getByRole("row").nth(1).boundingBox())!.height).toBeGreaterThanOrEqual(40);
      });
    }

/** What a press reaches this far above the drawn thing, and this far below it: its text, or its name. */
async function around(page: Page, name: string, beyond: number) {
  const box = (await page.getByRole("button", { name, exact: true }).boundingBox())!;
  return page.evaluate(
    ([x, ys]) => (ys as number[]).map((y) => {
      const hit = document.elementFromPoint(x as number, y)?.closest("button");
      return hit ? (hit.getAttribute("aria-label") ?? hit.textContent) : "nothing";
    }),
    [box.x + box.width / 2, [box.y - beyond, box.y + box.height + beyond]] as const,
  );
}

// An app's own step that is tighter than a phone's: the large button is 37.5 pixels, and 3 pixels beyond it lie inside 44.
test("the large controls are pressed over 44 pixels, above and below what is drawn", async ({ page }) => {
  await draw(page, "drawLarge", "0.25rem");
  for (const name of ["Save", "Add", "List", "Board"]) {
    const { height } = (await page.getByRole("button", { name, exact: true }).boundingBox())!;
    expect(height, name).toBeLessThan(40);
    expect(await around(page, name, 2.5), name).toEqual([name, name]);
  }
  const add = (await page.getByRole("button", { name: "Add" }).boundingBox())!;
  for (const x of [add.x - 2.5, add.x + add.width + 2.5]) expect(await page.evaluate(([px, py]) => document.elementFromPoint(px!, py!)?.closest("button")?.getAttribute("aria-label"), [x, add.y + add.height / 2])).toBe("Add");
});

// Two that stand close share the room around them, and each keeps what is drawn (#484), now also when large.
for (const [how, dir, text] of [["as it comes", "ltr", ""], ["right to left", "rtl", ""], ["text twice as large", "ltr", "30px"]] as const) {
  test(`two large buttons side by side, ${how}: every point of a button is its own`, async ({ page }) => {
    await draw(page, "drawLarge");
    await page.evaluate(([dir, text]) => Object.assign(document.documentElement, { dir }).style.setProperty("font-size", text!), [dir, text]);
    for (const name of ["Back", "Next"]) {
      const box = (await page.getByRole("button", { name, exact: true }).boundingBox())!;
      for (const x of [box.x + 1, box.x + box.width / 2, box.x + box.width - 1]) {
        expect(await page.evaluate(([px, py]) => document.elementFromPoint(px!, py!)?.closest("button")?.getAttribute("aria-label"), [x, box.y + box.height / 2]), name).toBe(name);
      }
    }
  });
}

test("a large button keeps a place of the app's own", async ({ page }) => {
  await draw(page, "drawLarge");
  await expect(page.getByRole("button", { name: "New", exact: true })).toHaveCSS("position", "fixed");
});
