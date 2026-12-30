import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { DENSITIES, type Dir, SIZES } from "./avatar.page";
import { expectFonts } from "./ready";

// What only a browser can say of an avatar: whether the next disc lies on its letters, whether a long name squeezes it,
// and where things stand from right to left.

const drawn = `/@fs${join(import.meta.dirname, "avatar.page.tsx")}`;
async function put(page: Page, how: { page?: Dir; part?: Dir } = {}) {
  await page.setViewportSize({ width: 700, height: 900 });
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./avatar.page")).draw(one), [drawn, how] as const);
  await expectFonts(page);
}

const CASES = DENSITIES.flatMap((density) => SIZES.map((size) => `${density} ${size}`));
const part = (page: Page, one: string, is: "few" | "many" | "row" | "narrow") => page.locator(`[data-case="${one}"] [data-is="${is}"]`);
const discs = (stack: Locator) => stack.locator("[data-8gn1-avatar-stack] > span");

/** Every disc of a stack: its box, the box of its letters, and how large they are. */
const measured = (stack: Locator) =>
  discs(stack).evaluateAll((all) =>
    all.map((disc) => {
      const range = document.createRange();
      range.selectNodeContents(disc);
      const box = disc.getBoundingClientRect();
      const text = range.getBoundingClientRect();
      return {
        says: disc.textContent!,
        left: box.left,
        right: box.right,
        width: box.width,
        height: box.height,
        middle: box.top + box.height / 2,
        textLeft: text.left,
        textRight: text.right,
        font: parseFloat(getComputedStyle(disc).fontSize),
      };
    }),
  );

/** How far the disc after each one, with its gap, reaches into its letters. Zero or less: they are free. */
async function reach(stack: Locator, dir: Dir) {
  const all = await measured(stack);
  return all.slice(0, -1).map((disc, i) => {
    const next = all[i + 1]!;
    // A capital stands about 0.36 of the letter size above and below the middle. There the next circle, with its ring
    // of 2 pixels, is a little further off than at its widest.
    const half = disc.font * 0.36;
    const radius = next.width / 2 + 2;
    const off = Math.sqrt(radius * radius - half * half);
    const centre = next.left + next.width / 2;
    return { says: disc.says, by: dir === "ltr" ? disc.textRight - (centre - off) : centre + off - disc.textLeft };
  });
}

/** The half of the count that the disc before it lies under, at the height of its letters. It starts 2 pixels in: at the
 *  very edge the line round the disc is smoothed into whatever lies under it, which is not what is asked here. */
async function countShot(page: Page, stack: Locator, dir: Dir) {
  const count = (await measured(stack)).at(-1)!;
  return page.screenshot({
    clip: { x: dir === "ltr" ? count.left + 2 : count.left + count.width / 2, y: count.middle - 3, width: count.width / 2 - 2, height: 6 },
  });
}

for (const dir of ["ltr", "rtl"] as const) {
  test(`avatar stack, ${dir}: no disc lies on the letters of the one before it, in any size or density`, async ({ page }) => {
    await put(page, { page: dir });
    for (const one of CASES) {
      const each = await reach(part(page, one, "few"), dir);
      expect(each.map((x) => x.says), one).toEqual(["RS", "NS", "RA"]);
      // The box of the letters holds a little air at its ends, about half a pixel.
      for (const x of each) expect(x.by, `${one} ${x.says}`).toBeLessThanOrEqual(0.75);
    }
  });

  test(`avatar stack, ${dir}: the count is painted over the disc before it, not under it`, async ({ page }) => {
    await put(page, { page: dir });
    for (const one of CASES) {
      const stack = part(page, one, "few");
      const before = await countShot(page, stack, dir);
      await discs(stack).evaluateAll((all) => all.slice(0, -1).forEach((disc) => ((disc as HTMLElement).style.visibility = "hidden")));
      expect(before.equals(await countShot(page, stack, dir)), one).toBe(true);
    }
  });
}

test("avatar stack: a count of three is a disc, and one of a hundred and more is as wide as its number", async ({ page }) => {
  await put(page);
  for (const one of CASES) {
    const few = (await measured(part(page, one, "few"))).at(-1)!;
    expect(few.says).toBe("+3");
    expect(few.width, one).toBeCloseTo(few.height, 1);
    const many = (await measured(part(page, one, "many"))).at(-1)!;
    expect(many.says).toBe("+128");
    // Inside the line round the disc, with a pixel of air, on both sides.
    expect(many.textLeft - many.left, one).toBeGreaterThanOrEqual(1.9);
    expect(many.right - many.textRight, one).toBeGreaterThanOrEqual(1.9);
  }
});

test("avatar: beside a long name it keeps its size, and so does every disc of a stack", async ({ page }) => {
  await put(page);
  const size = (of: Locator) => of.evaluateAll((all) => all.map((el) => [el.getBoundingClientRect().width, el.getBoundingClientRect().height]));
  for (const one of CASES) {
    const [alone] = await size(part(page, one, "row").locator("[data-8gn1-avatar]"));
    expect(alone![0], one).toBeGreaterThan(14);
    expect(alone![0], one).toBeCloseTo(alone![1]!, 1);
    for (const [width, height] of await size(discs(part(page, one, "narrow")))) expect(width, one).toBeCloseTo(height!, 1);
  }
});

const SETUPS: { name: string; how: { page?: Dir; part?: Dir }; dir: Dir }[] = [
  { name: "a page from right to left", how: { page: "rtl" }, dir: "rtl" },
  { name: "a part from right to left in a page from left to right", how: { part: "rtl" }, dir: "rtl" },
  { name: "a part from left to right in a page from right to left", how: { page: "rtl", part: "ltr" }, dir: "ltr" },
];

for (const { name, how, dir } of SETUPS) {
  test(`avatar stack and bars in ${name}: they run from the ${dir === "rtl" ? "right" : "left"}`, async ({ page }) => {
    await put(page, how);
    const one = "compact lg";
    const all = await measured(part(page, one, "few"));
    const lefts = all.map((disc) => disc.left);
    expect(lefts).toEqual([...lefts].sort((a, b) => (dir === "ltr" ? a - b : b - a)));
    // The same overlap between every two discs, a step of the density.
    for (let i = 1; i < all.length; i++) {
      const apart = dir === "ltr" ? all[i]!.left - all[i - 1]!.right : all[i - 1]!.left - all[i]!.right;
      expect(apart, `disc ${i}`).toBeCloseTo(-all[0]!.width / 7, 0);
    }
    // The stack's own box holds its discs, so that nothing beside it is lain on.
    const stack = (await part(page, one, "few").locator("[data-8gn1-avatar-stack]").boundingBox())!;
    expect(Math.min(...lefts)).toBeCloseTo(stack.x, 1);
    expect(Math.max(...all.map((disc) => disc.right))).toBeCloseTo(stack.x + stack.width, 1);
    // "+3", and never "3+": the sign stands to the left of the number.
    const [sign, number] = await discs(part(page, one, "few"))
      .last()
      .evaluate((disc) => {
        const text = document.createTreeWalker(disc, NodeFilter.SHOW_TEXT);
        const marks: number[] = [];
        for (let node = text.nextNode(); node; node = text.nextNode())
          for (let i = 0; i < node.textContent!.length; i++) {
            const range = document.createRange();
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            marks.push(range.getBoundingClientRect().left);
          }
        return marks;
      });
    expect(sign).toBeLessThan(number!);

    // Where each bar's fill and mark stand, as parts of the bar's width from its left end.
    const at = (bar: string, inner: string) =>
      page.locator(`[data-is="bars"] ${bar}`).evaluate((el, child) => {
        const track = el.getBoundingClientRect();
        const box = el.querySelector(child)!.getBoundingClientRect();
        return [(box.left - track.left) / track.width, (box.right - track.left) / track.width];
      }, inner);
    const [from, to] = await at("[data-8gn1-progress]", "div");
    expect(dir === "ltr" ? to : from).toBeCloseTo(dir === "ltr" ? 0.4 : 0.6, 1);
    // The line of capacity, at 1 of 1.6 from where the bar begins.
    const [line] = await at("[data-8gn1-workload]", "span");
    expect(line).toBeCloseTo(dir === "ltr" ? 0.625 : 0.375, 1);
    // The sweep moves towards the end the row runs to.
    const places: number[] = [];
    for (const time of [400, 800]) {
      await page.evaluate((t) => document.getAnimations().forEach((a) => ((a.currentTime = t), a.pause())), time);
      places.push((await at("[data-8gn1-loading-bar]", "div"))[0]!);
    }
    expect(Math.sign(places[1]! - places[0]!)).toBe(dir === "ltr" ? 1 : -1);
  });
}
