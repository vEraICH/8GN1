import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";

// What only a browser can say of a sparkline: that a line of text does not grow for it, that it stands on the
// line, that it is seen, and that a server's page does not jump. The page is in the plug-in.
const source = `/@fs${join(import.meta.dirname, "../../plugin-chart/test/drawn-sparkline.tsx")}`;
type Drawn = typeof import("../../plugin-chart/test/drawn-sparkline");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => Promise.all(["400", "500"].map((weight) => document.fonts.load(`${weight} 12px ${getComputedStyle(document.body).fontFamily}`))));
});

const show = (page: Page, name: "weeks" | "rising" | "alone" | "one" | "zero", options = {}) =>
  page.evaluate(async ([from, one, how]) => ((await import(from as string)) as Drawn).show(one as "one", how as object), [source, name, options] as const);

/** The coloured places of what is drawn: how many, and how high they stand in the left and in the right third. */
async function seen(page: Page) {
  const shot = (await page.locator("[data-8gn1-chart]").screenshot({ animations: "disabled" })).toString("base64");
  return page.evaluate(async (png) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const pen = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }).getContext("2d")!;
    pen.drawImage(image, 0, 0);
    const { data } = pen.getImageData(0, 0, image.width, image.height);
    const found: [number, number][] = [];
    for (let i = 0; i < data.length; i += 4) if ([0, 1, 2].some((c) => Math.abs(data[i + c]! - data[c]!) > 24)) found.push([(i / 4) % image.width, Math.floor(i / 4 / image.width)]);
    const height = (from: number, to: number) => {
      const here = found.filter(([x]) => x >= image.width * from && x < image.width * to);
      return here.reduce((sum, [, y]) => sum + y, 0) / here.length;
    };
    return { places: found.length, left: height(0, 1 / 3), right: height(2 / 3, 1) };
  }, shot);
}

test("plugin sparkline: a line of text does not grow for it, and its lowest number stands on the line", async ({ page }) => {
  const found = await page.evaluate(async (from) => ((await import(from)) as Drawn).inText(), source);
  expect(found).toHaveLength(16);
  for (const { where, grows, off } of found) {
    expect(grows, `${where}: the paragraph grows`).toBeLessThan(0.5);
    expect(Math.abs(off), `${where}: the lowest number is ${off}px from the line`).toBeLessThan(0.8);
  }
});

test("plugin sparkline: the same with text at twice its size", async ({ page }) => {
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  const found = await page.evaluate(async (from) => ((await import(from)) as Drawn).inText(), source);
  for (const { where, grows } of found) expect(grows, `${where}: the paragraph grows`).toBeLessThan(0.5);
});

test("plugin sparkline: it fits a narrow place, a row that shrinks, and the width it is given", async ({ page }) => {
  expect(await page.evaluate(async (from) => ((await import(from)) as Drawn).narrow(), source)).toEqual([]);
});

test("plugin sparkline: first drawn in a closed tab, it is there when the tab opens", async ({ page }) => {
  const { before, after, line } = await page.evaluate(async (from) => ((await import(from)) as Drawn).inTab(), source);
  expect(before).toBe(0);
  expect(after).toBeGreaterThan(70);
  expect(line).toBeGreaterThan(70);
});

test("plugin sparkline: a server's page reads it inside its paragraph, and nothing moves when the code comes", async ({ page }) => {
  const { before, after, errors } = await page.evaluate(async (from) => ((await import(from)) as Drawn).fromServer(), source);
  // One paragraph, with both in it: nothing has ended it.
  expect(before.startsWith("1,2,")).toBe(true);
  expect(after).toBe(before);
  expect(errors).toEqual([]);
});

test("plugin sparkline: 200 rows of a table are as tall as plain ones", async ({ page }, info) => {
  const { plain, sparkline } = await page.evaluate(async (from) => ((await import(from)) as Drawn).manyRows(), source);
  info.annotations.push({ type: "time", description: JSON.stringify({ plain, sparkline }) });
  expect(sparkline.row).toBe(plain.row);
});

for (const [name, media] of [["on screen", {}], ["in forced colours", { forcedColors: "active" }], ["in forced colours, dark", { forcedColors: "active", colorScheme: "dark" }], ["in print", { media: "print" }]] as const)
  test(`plugin sparkline: a number alone, between gaps or by itself, and a line of zeros are seen ${name}`, async ({ page }) => {
    await page.emulateMedia(media);
    for (const one of ["alone", "one", "zero", "weeks"] as const) {
      await show(page, one);
      expect((await seen(page)).places, one).toBeGreaterThan(one === "alone" || one === "one" ? 6 : 50);
      // The person's own colour, that of the words around it, and not the theme's.
      if ("forcedColors" in media) await expect(page.locator("[data-8gn1-chart] path"), one).toHaveCSS("stroke", await page.evaluate(() => {
        const words = Object.assign(document.body.appendChild(document.createElement("i")), { style: "color: CanvasText" });
        return getComputedStyle(words).color;
      }));
    }
  });

test("plugin sparkline: time runs from the right from right to left, also when the page turns", async ({ page }) => {
  await show(page, "rising");
  const before = await seen(page);
  expect(before.right).toBeLessThan(before.left);
  await page.evaluate(async (from) => ((await import(from)) as Drawn).turn(), source);
  const after = await seen(page);
  expect(after.left).toBeLessThan(after.right);
});

test("plugin sparkline: time runs from the left in a part from left to right of a page from right to left", async ({ page }) => {
  await show(page, "rising");
  await page.evaluate(async (from) => ((await import(from)) as Drawn).turnAround(), source);
  const { left, right } = await seen(page);
  expect(right).toBeLessThan(left);
});

test("plugin sparkline: a sentence is copied without the numbers of the table", async ({ page }) => {
  const words = await page.evaluate(async (from) => ((await import(from)) as Drawn).copied(), source);
  expect(words.replace(/\s+/g, " ")).toBe("Landed this week");
});

test("plugin sparkline: the line of the loading state does not move for a person who asks for less movement", async ({ page }) => {
  await show(page, "weeks", { loading: true });
  const path = page.locator("[data-8gn1-chart] path");
  // Its colour is the quiet one of a thing that waits, so it is asked how wide it is, and not looked for.
  expect((await path.boundingBox())!.width).toBeGreaterThan(70);
  await expect(path).not.toHaveCSS("animation-name", "none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await path.evaluate((one) => one.getAnimations().filter((a) => a.playState === "running" && Number(a.effect!.getTiming().duration) > 100).length)).toBe(0);
});

test("plugin sparkline: a screen reader has a table with its name and each number", async ({ page }) => {
  await show(page, "weeks");
  await expect(page.getByRole("table", { name: "Landed" }).getByRole("cell")).toHaveText(["412", "365", "498", "540", "477", "603", "588", "644"].map((n) => `${n} `));
  await expect(page.getByRole("img")).toHaveCount(0);
});
