import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { expectFonts, expectReady } from "./ready";
import type { Case } from "./table-rows.page";

// Rows that are read (#709, #710): a link in a table's cell is quiet, and a table that goes on to one side has a shade
// there. jsdom has no styles and no sizes.
const drawn = `/@fs${join(import.meta.dirname, "table-rows.page.tsx")}`;

async function draw(page: Page, it: Case) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./table-rows.page")).draw(one), [drawn, it] as const);
  await expect(page.locator("table").first()).toBeVisible();
  await expectFonts(page);
}

const link = (page: Page, name: string) => page.getByRole("link", { name, exact: true });
const line = (of: Locator) => of.evaluate((el) => getComputedStyle(el).textDecorationLine);
const QUIET = ["Head link", "inner cell", "Harbour Trust", "Your own link", "A name that goes onto two lines", "Open", "A quiet row"];
const UNDERLINED = ["Kept in a cell", "a sentence", "the caption", "written link", "in its table", "A row without it"];
/** Away from every link. */
const away = (page: Page) => page.mouse.move(0, 0);

test("table rows, at rest: a link in a cell or with `quiet` has no underline, a link in a sentence keeps it", async ({ page }) => {
  await draw(page, { links: true });
  for (const name of QUIET) expect(await line(link(page, name)), name).toBe("none");
  for (const name of UNDERLINED) expect(await line(link(page, name)), name).toBe("underline");
});

test("table rows, pointed at: underlined, and not after the pointer has left", async ({ page }) => {
  await draw(page, { links: true });
  for (const name of QUIET) {
    await link(page, name).hover();
    expect(await line(link(page, name)), name).toBe("underline");
    await away(page);
    expect(await line(link(page, name)), name).toBe("none");
  }
});

test("table rows, focused by a key and by a press: underlined while it has the focus", async ({ page }) => {
  await draw(page, { links: true });
  await page.keyboard.press("Shift");
  for (const name of QUIET) {
    await link(page, name).focus();
    expect(await line(link(page, name)), name).toBe("underline");
    await link(page, name).blur();
    expect(await line(link(page, name)), name).toBe("none");
  }
  // A press: the pointer leaves, and the focus stays where the browser gives a pressed link one.
  await link(page, "Harbour Trust").click();
  await away(page);
  const focused = await link(page, "Harbour Trust").evaluate((el) => el === document.activeElement);
  expect(await line(link(page, "Harbour Trust"))).toBe(focused ? "underline" : "none");
});

test("table rows, forced colours: every link is underlined at rest", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari has no forced colours.");
  await page.emulateMedia({ forcedColors: "active" });
  await draw(page, { links: true });
  for (const name of [...QUIET, ...UNDERLINED]) expect(await line(link(page, name)), name).toBe("underline");
});

test("table rows, a popover and a dialog opened from a cell: a link in their sentence keeps its underline", async ({ page }) => {
  await draw(page, { links: true });
  await page.getByRole("button", { name: "Popover" }).click();
  expect(await line(link(page, "in the popover"))).toBe("underline");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Dialog" }).click();
  expect(await line(link(page, "in the dialog"))).toBe("underline");
});

const frame = (page: Page) => page.locator("[data-8gn1-table-frame]").first();
/** The sides that say more columns are there, as the screen's own sides. */
const more = (of: Locator) => of.evaluate((el) => ["left", "right"].filter((side) => el.hasAttribute(`data-more-${side}`)).join(" "));
const scroll = (of: Locator, to: number) => of.evaluate((el, to) => (el.scrollLeft = to), to);
/** A strip of a row at one side, inside the frame's line, as it is drawn. */
async function strip(page: Page, of: Locator, side: "left" | "right") {
  const box = (await of.boundingBox())!;
  const row = (await of.locator("tbody tr").first().boundingBox())!;
  return page.screenshot({ clip: { x: side === "left" ? box.x + 2 : box.x + box.width - 10, y: row.y + 2, width: 8, height: row.height - 6 } });
}
/** Is something drawn at that side that goes when the frame is told there is nothing more? */
async function shaded(page: Page, of: Locator, side: "left" | "right") {
  const as = await strip(page, of, side);
  const had = await of.evaluate((el, side) => el.hasAttribute(`data-more-${side}`), side);
  await of.evaluate((el, side) => el.removeAttribute(`data-more-${side}`), side);
  const without = await strip(page, of, side);
  if (had) await of.evaluate((el, side) => el.setAttribute(`data-more-${side}`, ""), side);
  return !as.equals(without);
}

for (const rtl of [false, true]) {
  const [start, end] = rtl ? (["right", "left"] as const) : (["left", "right"] as const);
  test(`table rows, the shade${rtl ? " from right to left" : ""}: only on a side with more to see`, async ({ page }) => {
    await draw(page, { wide: { rtl } });
    const at = frame(page);
    await expect.poll(() => more(at)).toBe(end);
    expect(await shaded(page, at, end)).toBe(true);
    expect(await shaded(page, at, start)).toBe(false);
    await scroll(at, rtl ? -200 : 200);
    await expect.poll(() => more(at)).toBe("left right");
    expect(await shaded(page, at, start)).toBe(true);
    await scroll(at, rtl ? -800 : 800);
    await expect.poll(() => more(at)).toBe(start);
    expect(await shaded(page, at, end)).toBe(false);
  });
}

test("table rows, the shade: none when the table fits or is one pixel wider, one from two pixels", async ({ page }) => {
  await draw(page, { wide: { width: 802 } });
  const at = frame(page);
  const table = page.locator("table");
  const inner = await at.evaluate((el) => el.clientWidth);
  // Each "none" comes after a shade, so that it is not the answer from before the table was looked at again.
  for (const [over, sides] of [[2, "right"], [0, ""], [2, "right"], [1, ""], [2, "right"]] as const) {
    await table.evaluate((el, width) => (el.style.width = `${width}px`), inner + over);
    await expect.poll(() => more(at), `${over} wider`).toBe(sides);
  }
});

test("table rows, the shade: one pixel scrolled past, or left to scroll, is not a side with more", async ({ page }) => {
  await draw(page, { wide: { width: 802 } });
  const at = frame(page);
  const inner = await at.evaluate((el) => el.clientWidth);
  await page.locator("table").evaluate((el, width) => (el.style.width = `${width}px`), inner + 10);
  await expect.poll(() => more(at)).toBe("right");
  for (const [to, sides] of [[5, "left right"], [1, "right"], [5, "left right"], [9, "left"], [5, "left right"], [2, "left right"], [8, "left right"]] as const) {
    await scroll(at, to);
    await expect.poll(() => more(at), `scrolled ${to} of 10`).toBe(sides);
  }
});

// The tint under the pointer is see-through, so what is drawn depends on what the table lies on: the page, a card or a
// dialog. The colours are read from the screen.
for (const theme of ["light", "dark"] as const) {
  test(`table rows, ${theme}: muted words in a row under the pointer read at 4.5 to 1 or better`, async ({ page }) => {
    for (const inside of [undefined, "card", "dialog"] as const) {
      await draw(page, { wide: { inside, width: 300 } });
      await page.evaluate((theme) => document.documentElement.setAttribute("data-theme", theme), theme);
      // Quiet words in a cell, beside the head's, which are quiet by themselves.
      await page.locator("tbody td").first().evaluate((el) => el.classList.replace("role-default", "role-subtle"));
      for (const cell of ["tbody td", "thead th"]) {
        const at = page.locator(cell).first();
        await at.hover();
        const box = (await at.boundingBox())!;
        const drawnColour = await page.screenshot({ clip: { x: box.x + 2, y: box.y + 2, width: 1, height: 1 } });
        const ratio = await at.evaluate(async (el, png) => {
          const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
          const canvas = new OffscreenCanvas(1, 1).getContext("2d")!;
          canvas.drawImage(image, 0, 0);
          const ground = canvas.getImageData(0, 0, 1, 1).data;
          canvas.fillStyle = getComputedStyle(el).color;
          canvas.fillRect(0, 0, 1, 1);
          const words = canvas.getImageData(0, 0, 1, 1).data;
          const light = (c: Uint8ClampedArray) =>
            [...c.slice(0, 3)].map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i]!, 0);
          const [a, b] = [light(ground), light(words)];
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        }, drawnColour.toString("base64"));
        expect(ratio, `${cell} ${inside ?? "on the page"}`).toBeGreaterThanOrEqual(4.5);
      }
      await page.goto("/");
    }
  });
}

test("table rows, the shade: it goes when the box grows, and comes when the box is narrow again", async ({ page }) => {
  await draw(page, { wide: {} });
  const at = frame(page);
  const box = page.locator("[data-box]");
  await expect.poll(() => more(at)).toBe("right");
  await box.evaluate((el) => (el.style.width = "900px"));
  await expect.poll(() => more(at)).toBe("");
  await box.evaluate((el) => (el.style.width = "300px"));
  await expect.poll(() => more(at)).toBe("right");
});

test("table rows, the shade: at 390, 640 and 1280 pixels, and with text twice as large", async ({ page }) => {
  for (const [screen, sides] of [[390, "right"], [640, "right"], [1280, ""]] as const) {
    await page.setViewportSize({ width: screen, height: 700 });
    await draw(page, { wide: { width: screen - 40 } });
    await expect.poll(() => more(frame(page)), `${screen}`).toBe(sides);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${screen}: the page`).toBeLessThanOrEqual(0);
  }
  // A table that takes its width from its words: it fits until they are larger.
  await page.evaluate(() => {
    const table = document.querySelector("table")!;
    table.style.width = "100%";
    table.style.tableLayout = "auto";
  });
  await expect.poll(() => more(frame(page))).toBe("");
  await page.addStyleTag({ content: "html { font-size: 300% }" });
  await expect.poll(() => more(frame(page))).toBe("right");
});

for (const inside of ["card", "dialog", "popover"] as const) {
  test(`table rows, the shade in a ${inside}`, async ({ page }) => {
    await draw(page, { wide: { inside } });
    await expect.poll(() => more(frame(page))).toBe("right");
    expect(await shaded(page, frame(page), "right")).toBe(true);
  });
}

test("table rows, the shade: a table inside does not take it over", async ({ page }) => {
  await draw(page, { wide: { nested: true } });
  const inner = page.locator("[data-8gn1-table-frame]").nth(1);
  await expect.poll(() => more(frame(page))).toBe("right");
  expect(await more(inner)).toBe("");
  expect(await inner.evaluate((el) => getComputedStyle(el).backgroundImage)).toBe("none");
});

// What a cell inherits is worked out again for every cell: in a table of 1000 rows that was 22 ms at the first step of a scroll.
test("table rows, the shade: it changes nothing that a cell inherits", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium lists what an element inherits.");
  await draw(page, { wide: {} });
  await expect.poll(() => more(frame(page))).toBe("right");
  const of = () =>
    page.locator("tbody td").first().evaluate((el) => {
      const all = (el as unknown as { computedStyleMap(): Iterable<[string, unknown[]]> }).computedStyleMap();
      return [...all].map(([name, value]) => `${name}: ${value.join(" ")}`);
    });
  const cut = await of();
  await frame(page).evaluate((el) => el.removeAttribute("data-more-right"));
  expect(cut.some((one) => one.startsWith("--"))).toBe(true);
  expect(await of()).toEqual(cut);
});

test("table rows, the shade: a table that a finger pulls past its start has none there", async ({ page }) => {
  // Safari does this, and counts on past the start while it springs back. No engine here does, so the number is given.
  for (const rtl of [false, true]) {
    await draw(page, { wide: { rtl } });
    const at = frame(page);
    await expect.poll(() => more(at)).toBe(rtl ? "left" : "right");
    await at.evaluate((el, past) => {
      Object.defineProperty(el, "scrollLeft", { get: () => past });
      el.dispatchEvent(new Event("scroll"));
    }, rtl ? 40 : -40);
    await page.waitForTimeout(100);
    expect(await more(at), rtl ? "from right to left" : "from left to right").toBe(rtl ? "left" : "right");
  }
});

for (const density of ["compact", "comfortable"] as const) {
  test(`table rows, ${density}: the word beside a dot stands on the line of the words in the other cells`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/?component=table&sample=rows");
    await expectReady(page);
    await page.locator("[data-density]").evaluate((el, density) => el.setAttribute("data-density", density), density);
    const tops = await page.locator("tbody tr").evaluateAll((rows) =>
      rows.map((row) =>
        [...row.querySelectorAll("td")].map((cell) => {
          const words = document.createRange();
          words.selectNodeContents(cell);
          return [...words.getClientRects()].at(-1)!.top - row.getBoundingClientRect().top;
        }),
      ),
    );
    expect(tops).toHaveLength(4);
    for (const [name, status, amount] of tops) {
      expect(Math.abs(status! - name!)).toBeLessThan(0.1);
      expect(Math.abs(status! - amount!)).toBeLessThan(0.1);
    }
  });
}

test("table rows, the shade: a press at the edge reaches the cell, the frame holds its table alone, and the ring is drawn", async ({ page }) => {
  await draw(page, { wide: {} });
  const at = frame(page);
  await expect.poll(() => more(at)).toBe("right");
  const hit = await at.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const row = el.querySelector("tbody tr")!.getBoundingClientRect();
    return document.elementFromPoint(box.right - 4, row.top + row.height / 2)!.tagName;
  });
  expect(hit).toBe("TD");
  expect(await at.evaluate((el) => el.childElementCount)).toBe(1);
  await page.keyboard.press("Tab");
  await expect(at).toBeFocused();
  await expect(at).toHaveCSS("outline-style", "solid");
});

test("table rows, the shade with forced colours: a dashed line on the side with more, and on no other", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari has no forced colours.");
  await page.emulateMedia({ forcedColors: "active" });
  await draw(page, { wide: {} });
  const at = frame(page);
  await expect(at).toHaveCSS("border-right-style", "dashed");
  await expect(at).toHaveCSS("border-left-style", "solid");
  await scroll(at, 800);
  await expect(at).toHaveCSS("border-left-style", "dashed");
  await expect(at).toHaveCSS("border-right-style", "solid");
});
