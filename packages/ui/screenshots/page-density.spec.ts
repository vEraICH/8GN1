import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { test as large, twiceAsLarge } from "./large-text";
import { expectReady } from "./ready";

// A page starts comfortable, at every width (#675). jsdom has no heights, so this is asked of a browser.
const drawn = `/@fs${join(import.meta.dirname, "page-density.page.tsx")}`;

test("page density: a page without Density is comfortable, and a compact region is compact only at a desk", async ({ page, viewport }) => {
  await page.goto("/");
  await page.evaluate(async (from) => ((await import(from)) as typeof import("./page-density.page")).draw(), drawn);
  await expect(page.locator("[data-control]")).toHaveCount(8);
  const heights = await page.locator("[data-control]").evaluateAll((all) =>
    Object.fromEntries(all.map((one) => [one.getAttribute("data-control")!, one.getBoundingClientRect().height])),
  );
  const phone = viewport!.width < 640;
  const wanted = { page: { md: 35, lg: 43.75 }, compact: phone ? { md: 35, lg: 43.75 } : { md: 30, lg: 37.5 } };
  for (const where of ["page", "compact"] as const)
    for (const size of ["md", "lg"] as const)
      for (const what of ["field", "button"]) {
        // Half a tenth: an engine keeps a height in sixtieths or sixty-fourths of a pixel.
        expect(Math.abs(heights[`${where} ${size} ${what}`]! - wanted[where][size]), `${where} ${size} ${what} is ${heights[`${where} ${size} ${what}`]}`).toBeLessThan(0.05);
      }
});

// A comfortable step is a sixth more room, and with a person's text twice as large that room came out of the words: the
// page scrolled sideways under the pagination, and the drawer cut the names of places.
large("page density: with text twice as large on a phone, the pagination fits and the drawer's names are whole", async ({ large: person, viewport }) => {
  large.skip(viewport!.width >= 640, "A phone's width.");
  const page = await person.page();

  await page.goto("/?component=pagination&sample=basic&theme=light");
  await expectReady(page);
  await twiceAsLarge(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

  await page.goto("/?component=shell&sample=drawer&theme=light");
  await expectReady(page);
  await twiceAsLarge(page);
  await page.locator("[data-sample-trigger]").first().click();
  const drawer = page.locator("[data-8gn1-shell-drawer]");
  await expect(drawer.getByText("Arrivals")).toBeVisible();
  for (const name of [drawer.getByText("Arrivals"), drawer.getByText("Harbour").first()]) {
    expect(await name.evaluate((el) => el.scrollWidth - el.clientWidth), await name.innerText()).toBeLessThanOrEqual(0);
  }
});

/** For each row: how far the letters of its label reach past the place where its value begins, and how many lines they take. */
const past = (page: Page) =>
  page.locator("[data-rows] [data-8gn1-field]").evaluateAll((all) =>
    all.map((row) => {
      const words = document.createRange();
      words.selectNodeContents(row.children[0]!);
      const [label, value] = [words.getBoundingClientRect(), row.children[1]!.getBoundingClientRect()];
      return { row: `${row.parentElement!.getAttribute("data-rows")}, ${row.children[0]!.textContent}`, past: Math.max(0, Math.round(label.right - value.left)), lines: new Set([...words.getClientRects()].map((line) => Math.round(line.top))).size };
    }),
  );
const drawFields = async (page: Page) => {
  await page.goto("/");
  await page.evaluate(async (from) => ((await import(from)) as typeof import("./page-density.page")).drawFields(), drawn);
  await expect(page.locator("[data-rows] [data-8gn1-field]")).toHaveCount(6);
};

test("page density: a field's label is whole on its line and not under its value, also in a row as wide as what is in it", async ({ page }) => {
  await drawFields(page);
  for (const one of await past(page)) expect(one).toEqual({ row: one.row, past: 0, lines: 1 });
});

large("page density: with text twice as large on a phone, no letter of a field's label lies under its value", async ({ large: person, viewport }) => {
  large.skip(viewport!.width >= 640, "A phone's width.");
  const page = await person.page();
  await drawFields(page);
  await twiceAsLarge(page);
  for (const one of await past(page)) expect({ row: one.row, past: one.past }).toEqual({ row: one.row, past: 0 });
});

// A client may put the theme only into a shadow root. `:root` is not matched there.
test("page density: a theme that is only in a shadow root has its step", async ({ page, viewport }) => {
  await page.goto("/?component=button&sample=sizes&theme=light");
  await expectReady(page);
  const css = await page.evaluate(() => [...document.styleSheets].map((sheet) => [...sheet.cssRules].map((rule) => rule.cssText).join("\n")).join("\n"));
  await page.goto("about:blank");
  const steps = await page.evaluate((text) => {
    const root = document.body.appendChild(document.createElement("div")).attachShadow({ mode: "open" });
    root.innerHTML = `<style>${text}</style><i></i><b data-density="compact"></b>`;
    // In rem, so that it does not depend on the size of the page's text.
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    return ["i", "b"].map((name) => {
      const one = root.querySelector<HTMLElement>(name)!;
      one.style.cssText = "display: block; width: calc(var(--spacing) * 100)";
      return Math.round((one.getBoundingClientRect().width / rem) * 100) / 100;
    });
  }, css);
  expect(steps).toEqual([29.17, viewport!.width < 640 ? 29.17 : 25]);
});
