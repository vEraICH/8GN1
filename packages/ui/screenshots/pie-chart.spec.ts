import { join } from "node:path";
import { expect, type Page } from "@playwright/test";
import { test, twiceAsLarge } from "./large-text";

// What only a browser can say of a pie: that the place pressed is the slice that is drawn there, that a finger
// still scrolls the page, that the focus is seen, and that nothing sticks out. The page is in the plug-in.
const source = `/@fs${join(import.meta.dirname, "../../plugin-chart/test/drawn-pie.tsx")}`;
type Drawn = typeof import("../../plugin-chart/test/drawn-pie");

const open = async (page: Page) => {
  await page.goto("/");
  await page.evaluate(() => Promise.all(["400", "500"].map((weight) => document.fonts.load(`${weight} 12px ${getComputedStyle(document.body).fontFamily}`))));
};
test.beforeEach(async ({ page }) => open(page));

const draw = (page: Page, name: "four" | "other" | "long", options?: Parameters<Drawn["pie"]>[1]) =>
  page.evaluate(async ([from, one, how]) => ((await import(from as string)) as Drawn).pie(one as "four", how as object), [source, name, options ?? {}] as const);

const tip = (page: Page) => page.locator("[role=application] [dir].absolute");

/** Points all over the drawing that lie on a slice, each with the name the list gives that slice. */
const places = (page: Page) =>
  page.evaluate(() => {
    const plot = document.querySelector("[role=application]")!;
    const edge = plot.getBoundingClientRect();
    // A slice takes no pointer, so the page is asked what is drawn at a place while it does.
    const asked = document.head.appendChild(document.createElement("style"));
    asked.textContent = "[role=application] svg * { pointer-events: auto !important }";
    const names = [...document.querySelectorAll("[data-8gn1-chart-legend-entry] .truncate")].map((one) => one.textContent!);
    const found: { x: number; y: number; name: string }[] = [];
    for (let x = edge.left + 3; x < edge.right; x += 17)
      for (let y = edge.top + 3; y < edge.bottom; y += 17) {
        // Only where the same slice is all around: on the edge between two, a pixel decides.
        const seen = new Set([[0, 0], [-3, 0], [3, 0], [0, -3], [0, 3]].map(([dx, dy]) => document.elementFromPoint(x + dx!, y + dy!)?.getAttribute("data-slice")));
        const [slice] = seen;
        if (seen.size === 1 && slice != null) found.push({ x, y, name: names[Number(slice)]! });
      }
    asked.remove();
    return found;
  });

/** Points where the pointer opens the tooltip of another slice than the one drawn there. The pointer's move is drawn a
    moment after it, so each is asked from a closed tooltip, and waited for. */
async function wrongPlaces(page: Page, all: { x: number; y: number; name: string }[]) {
  const corner = (await page.locator("[role=application]").boundingBox())!;
  const wrong: string[] = [];
  for (const { x, y, name } of all.filter((_, i) => i % 5 === 0)) {
    await page.mouse.move(corner.x + 2, corner.y + 2);
    await expect(tip(page)).toHaveCount(0);
    await page.mouse.move(x, y);
    const said = await tip(page).locator("span").first().textContent({ timeout: 5_000 }).catch(() => "nothing");
    if (said !== name) wrong.push(`${name} at ${x}, ${y}: ${said}`);
  }
  return wrong;
}

for (const direction of ["ltr", "rtl"] as const)
  for (const donut of [false, true])
    test(`plugin pie chart: the pointer is on the slice that is drawn there, ${direction}${donut ? ", a ring" : ""}`, async ({ page }) => {
      await draw(page, "other", { direction, donut });
      const all = await places(page);
      expect(new Set(all.map((one) => one.name)).size).toBeGreaterThan(4);
      expect(await wrongPlaces(page, all)).toEqual([]);
    });

test("plugin pie chart: the pointer is on the slice that is drawn there, on a zoomed page", async ({ page }) => {
  await page.evaluate(() => (document.documentElement.style.zoom = "0.75"));
  await draw(page, "four");
  const all = await places(page);
  expect(all.length).toBeGreaterThan(20);
  expect(await wrongPlaces(page, all)).toEqual([]);
});

test("plugin pie chart: from the list into the circle and out again, and the focus is seen", async ({ page }) => {
  await draw(page, "four");
  const focused = () => page.evaluate(() => document.activeElement!.textContent || document.activeElement!.getAttribute("role"));
  for (let i = 0; i < 4; i++) await page.keyboard.press("Tab");
  expect(await focused()).toContain("Vehicles");
  await page.keyboard.press("Tab");
  const plot = page.locator("[role=application]");
  await expect(plot).toBeFocused();
  await expect(plot).toHaveCSS("outline-style", "solid");
  await expect(tip(page)).toContainText("Containers");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("[role=application] path[data-now]")).toHaveAttribute("data-slice", "1");
  await expect(page.locator("[role=application] path[data-now]")).toHaveCSS("stroke-width", "2px");
  await page.keyboard.press("Tab");
  expect(await focused()).toBe("After");
  await expect(tip(page)).toHaveCount(0);
});

test("plugin pie chart: what is said stands beside the slice it is about", async ({ page }) => {
  for (const [width, name] of [[358, "four"], [358, "other"], [700, "other"]] as const)
    for (const direction of ["ltr", "rtl"] as const) {
      await page.setViewportSize({ width: Math.max(390, width), height: 700 });
      await draw(page, name, { width, direction });
      const all = await places(page);
      await page.locator("[role=application]").focus();
      for (const slice of new Set(all.map((one) => one.name))) {
        await page.keyboard.press("Home");
        while ((await tip(page).locator("span").first().textContent()) !== slice) await page.keyboard.press(direction === "ltr" ? "ArrowRight" : "ArrowLeft");
        const { x, y, width: wide, height } = (await tip(page).boundingBox())!;
        const under = all.filter((one) => one.name === slice && one.x > x && one.x < x + wide && one.y > y && one.y < y + height);
        // On a phone there is no room beside the circle, so a slice at its foot may lose a corner. It was a third and more.
        expect(under.length / all.filter((one) => one.name === slice).length, `${slice}, ${width}, ${direction}`).toBeLessThanOrEqual(width === 358 ? 0.2 : 0);
      }
    }
});

test("plugin pie chart: a press on another slice opens that one, and the focus is on the circle", async ({ page }) => {
  await draw(page, "four");
  const { x, y, width, height } = (await page.locator("[role=application]").boundingBox())!;
  for (const [dx, dy, name] of [[40, 0, "Containers"], [-60, 30, "Grain"], [-60, -40, "Timber"]] as const) {
    await page.mouse.move(x + width / 2 + dx, y + height / 2 + dy);
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForTimeout(50);
    await expect(tip(page)).toContainText(name);
    await expect(page.locator("[role=application]")).toBeFocused();
  }
});

test("plugin pie chart: with forced colours the slice that is pointed at has another edge than the others", async ({ page }) => {
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ forcedColors: "active", colorScheme });
    await draw(page, "four");
    await page.locator("[role=application]").focus();
    const edges = await page.locator("[role=application] path").evaluateAll((all) => all.map((one) => getComputedStyle(one).stroke));
    expect(edges[0]).not.toBe(edges[1]);
  }
});

test("plugin pie chart: a tap opens, a tap elsewhere closes, and a finger still scrolls the page", async ({ browser, baseURL }) => {
  test.skip(browser.browserType().name() !== "chromium", "a finger that moves is made by a tool of Chromium");
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto("/");
  await draw(page, "four", { width: 390, tall: 1500 });
  const box = (await page.locator("[role=application]").boundingBox())!;
  const [x, y] = [box.x + box.width / 2 + 40, box.y + box.height / 2];
  await page.touchscreen.tap(x, y);
  await expect(tip(page)).toBeVisible();
  await page.touchscreen.tap(x - 100, y + 30);
  await expect(tip(page)).toContainText("Grain");
  await page.touchscreen.tap(10, 10);
  await expect(tip(page)).toHaveCount(0);
  const session = await context.newCDPSession(page);
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  for (let i = 1; i <= 10; i++) await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y - i * 20 }] });
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  await expect(tip(page)).toHaveCount(0);
  await context.close();
});

test("plugin pie chart: nothing sticks out, narrow, with large text, long names and thirteen digits", async ({ page, large }) => {
  const big = await large.page();
  await open(big);
  await twiceAsLarge(big);
  // 16 is written on the root: a little over ordinary. 32 is the person's own setting, on a page of theirs.
  await page.evaluate(() => (document.documentElement.style.fontSize = "16px"));
  for (const [width, text] of [[320, 16], [320, 32], [640, 16]] as const)
    for (const name of ["long", "other"] as const) {
      const at = text === 32 ? big : page;
      await draw(at, name, { width });
      await at.locator("[role=application]").focus();
      await at.keyboard.press("End");
      const wrong = await at.evaluate((huge) => {
        const out: string[] = [];
        // The list reaches this far before the chart, so that its colours stand under the title.
        const hangs = 0.4375 * Number.parseFloat(getComputedStyle(document.documentElement).fontSize) + 1;
        const figure = document.querySelector("figure")!;
        const edge = figure.getBoundingClientRect();
        if (!huge && figure.scrollWidth > figure.clientWidth) out.push("something is wider than the chart");
        for (const one of figure.querySelectorAll(huge ? "[data-8gn1-chart-legend-entry], [data-8gn1-chart-legend-entry] span" : "[data-8gn1-chart-legend-entry], [data-8gn1-chart-legend-entry] span, [role=application] [dir].absolute")) {
          const box = one.getBoundingClientRect();
          if (box.left < edge.left - hangs || box.right > edge.right + 1) out.push(`${one.textContent} leaves the chart`);
        }
        // A number is never broken, so thirteen digits in text of double size are wider than a narrow tooltip.
        const tip = document.querySelector("[role=application] [dir].absolute")!;
        if (!huge && tip.scrollWidth > tip.clientWidth) out.push("a word leaves the tooltip");
        return out;
      }, name === "long" && text === 32);
      expect(wrong, `${name}, ${width}, ${text}`).toEqual([]);
    }
});
