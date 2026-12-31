import { expect, type Page } from "@playwright/test";
import { test, twiceAsLarge } from "./large-text";

// What only a browser can see of the block "number tiles": how many columns it takes, that nothing is cut or widens the
// page, that nothing jumps when the numbers arrive, and what a screen reader is given (#473).
test.skip(({ viewport }) => viewport!.width < 640, "The file sets its own windows.");

const draw = async (page: Page, sample: string, width = 1280, more = "") => {
  await page.setViewportSize({ width, height: 800 });
  await page.goto(`/?block=number-tiles&sample=${sample}&theme=light${more}`);
  await expect(page.locator("[data-sample-ready]")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};
const block = (page: Page) => page.locator('[data-8gn1-block="number-tiles"]');
const boxes = (page: Page) =>
  block(page)
    .locator("[data-8gn1-card]")
    .evaluateAll((cards) => cards.map((card) => card.getBoundingClientRect()).map((r) => [r.x, r.y, r.width, r.height].map((n) => Math.round(n))));
const columns = async (page: Page) => new Set((await boxes(page)).map(([x]) => x)).size;
/** What is wrong with the room: how far the page scrolls sideways, and the words that reach past their tile. */
const spills = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = [];
    const sideways = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    if (sideways) out.push(`the page is ${sideways}px too wide`);
    for (const card of document.querySelectorAll("[data-8gn1-card]")) {
      const tile = card.getBoundingClientRect();
      const texts = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
      while (texts.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(texts.currentNode);
        for (const r of range.getClientRects())
          if (r.width && (r.left < tile.left - 0.5 || r.right > tile.right + 0.5 || r.bottom > tile.bottom + 0.5)) out.push(`"${texts.currentNode.textContent}" reaches past its tile`);
      }
    }
    return out;
  });
/** Each character of one number, with where it stands. */
const lettersOf = (page: Page, which: number) =>
  block(page)
    .locator("bdi")
    .nth(which)
    .evaluate((el) => {
      const out: { letter: string; left: number; top: number }[] = [];
      const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (texts.nextNode()) {
        const text = texts.currentNode as Text;
        for (let at = 0; at < text.length; at++) {
          const range = document.createRange();
          range.setStart(text, at);
          range.setEnd(text, at + 1);
          const box = range.getClientRects()[0]!;
          out.push({ letter: text.data[at]!, left: box.left, top: Math.round(box.top) });
        }
      }
      return out;
    });
const rtl = (page: Page) => page.evaluate(() => void (document.documentElement.dir = "rtl"));

test("number tiles: the columns follow the room, one on a phone, then two, then all in a row", async ({ page }) => {
  for (const [width, many] of [
    [320, 1],
    [390, 1],
    [600, 2],
    [900, 2],
    [1280, 4],
  ] as const) {
    await draw(page, "month", width);
    expect({ width, columns: await columns(page) }).toEqual({ width, columns: many });
  }
});

test("number tiles: they ask their own room and not the window, and keep their width in a flex row", async ({ page }) => {
  await draw(page, "month");
  const holder = page.locator("[data-sample-ready]");
  await holder.evaluate((el) => void (el.style.width = "320px"));
  expect(await columns(page)).toBe(1);
  expect(await spills(page)).toEqual([]);
  await holder.evaluate((el) => {
    el.style.width = "";
    el.style.display = "flex";
  });
  expect(await columns(page)).toBe(4);
});

test("number tiles: a number is on one line at the usual text size, also where the columns change", async ({ page }) => {
  for (const width of [320, 390, 512, 600, 992, 1280]) {
    await draw(page, "month", width);
    const lines = await block(page)
      .locator("bdi")
      .evaluateAll((all) => all.map((one) => new Set([...one.getClientRects()].map((r) => Math.round(r.top))).size));
    expect({ width, lines }).toEqual({ width, lines: [1, 1, 1, 1] });
  }
});

for (const width of [320, 390]) {
  for (const [name, more] of [
    ["compact", ""],
    ["comfortable", "&density=comfortable"],
  ] as const) {
    test(`number tiles: at ${width}, ${name}, nothing is cut and nothing widens the page, in both directions`, async ({ page }) => {
      for (const sample of ["month", "long", "loading"]) {
        await draw(page, sample, width, more);
        expect(await spills(page), sample).toEqual([]);
        await rtl(page);
        expect(await spills(page), `${sample}, right to left`).toEqual([]);
      }
    });

    test(`number tiles, large text: at ${width}, ${name}, nothing is cut and nothing widens the page, in both directions`, async ({ large }) => {
      const page = await large.page();
      for (const sample of ["month", "long", "loading"]) {
        await draw(page, sample, width, more);
        await twiceAsLarge(page);
        expect(await spills(page), sample).toEqual([]);
        await rtl(page);
        expect(await spills(page), `${sample}, right to left`).toEqual([]);
      }
    });
  }
}

test("number tiles, large text: on a wide window the columns make room, and a long number breaks in its tile", async ({ large }) => {
  const page = await large.page();
  await draw(page, "long", 1280);
  await twiceAsLarge(page);
  expect(await columns(page)).toBeLessThan(3);
  expect(await spills(page)).toEqual([]);
});

for (const width of [320, 390]) {
  test(`number tiles, large text: at ${width}, a number that breaks does so after a separator, never between two digits`, async ({ large }) => {
    const page = await large.page();
    for (const sample of ["month", "long"]) {
      await draw(page, sample, width);
      await twiceAsLarge(page);
      const letters = await lettersOf(page, 0);
      const before = letters.filter((one, i) => i > 0 && one.top > letters[i - 1]!.top + 2).map((one) => letters[letters.indexOf(one) - 1]!.letter);
      expect(before.length, sample).toBeGreaterThan(0);
      for (const letter of before) expect([" ", ",", "."], sample).toContain(letter);
    }
  });
}

test("number tiles: each tile has its size and its place before the numbers arrive", async ({ page }) => {
  for (const width of [320, 390, 640, 1280]) {
    await draw(page, "loading", width);
    const waiting = await boxes(page);
    await draw(page, "month", width);
    expect({ width, boxes: await boxes(page) }).toEqual({ width, boxes: waiting });
  }
});

test("number tiles: a unit beside the number, and a strong word in the change, keep the space before what follows", async ({ page }) => {
  await draw(page, "month", 390);
  // What a client may write there: `<bdi>14</bdi> kg` and `<strong>Up 3</strong> from last month`.
  const gaps = await block(page)
    .locator("[data-8gn1-card]")
    .first()
    .locator("dd")
    .evaluateAll((lines) =>
      lines.map((line) => {
        const [first, rest] = [document.createElement("bdi"), document.createTextNode(" kg")];
        first.textContent = "14";
        line.replaceChildren(first, rest);
        const k = document.createRange();
        k.setStart(rest, 1);
        k.setEnd(rest, 2);
        return k.getBoundingClientRect().left - first.getBoundingClientRect().right;
      }),
    );
  expect(gaps).toHaveLength(2);
  for (const gap of gaps) expect(gap).toBeGreaterThan(2);
});

test("number tiles: right to left, a number keeps its own order", async ({ page }) => {
  await draw(page, "month", 390);
  await rtl(page);
  const at = await lettersOf(page, 0);
  const [sign, last] = [at[0]!.left, at.at(-1)!.left];
  // "฿ 12,480,900.00": the sign stays before the digits.
  expect(sign!).toBeLessThan(last!);
});

test("number tiles: a screen reader is given each label with its number and its change, once", async ({ page }) => {
  await draw(page, "month");
  await expect(block(page).locator("[data-8gn1-card]").first()).toMatchAriaSnapshot(`
    - term: Revenue
    - definition: ฿ 12,480,900.00
    - definition: Up 8% from last month
  `);
});
