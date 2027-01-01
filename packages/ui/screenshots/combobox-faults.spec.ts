import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import type { Case, Owner } from "./combobox-faults.page";

// Small faults of the Combobox that only a real browser can show (#363): words too long for their line, and a field that
// is switched off while its list is open.
const drawn = `/@fs${join(import.meta.dirname, "combobox-faults.page.tsx")}`;

async function draw(page: Page, it: Case) {
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./combobox-faults.page")).draw(one), [drawn, it] as const);
  await expect(page.getByRole("combobox")).toBeVisible();
}
const field = (page: Page) => page.getByRole("combobox");
const list = (page: Page) => page.locator("[data-8gn1-combobox-content][data-state=open]");
const off = (page: Page, is: boolean) => page.evaluate((to) => (window as unknown as { owner: Owner }).owner.off(to), is);
const told = (page: Page) => page.evaluate(() => (window as unknown as { owner: Owner }).owner.told);
/** How far what is inside reaches past the box, to either side. */
const past = (box: Locator) =>
  box.evaluate((el) => {
    const edge = el.getBoundingClientRect();
    return Math.max(el.scrollWidth - el.clientWidth, ...[...el.querySelectorAll("*")].map((one) => one.getBoundingClientRect()).filter((one) => one.width > 1).map((one) => Math.round(Math.max(one.right - edge.right, edge.left - one.left))), 0);
  });

test.describe("combobox, long words", () => {
  for (const dir of [undefined, "rtl"] as const)
    test(`a word too long for its line stays inside the list${dir ? ", from the right" : ""}`, async ({ page }) => {
      await draw(page, { kind: "long", dir });
      await field(page).click();
      await expect(list(page)).toBeVisible();
      await expect.poll(() => past(list(page))).toBeLessThanOrEqual(0);
      // It goes on in a second line.
      const lines = await list(page).getByRole("option").first().locator("span").first().evaluate((el) => el.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(el).lineHeight));
      expect(lines).toBeGreaterThan(1.5);
    });

  for (const [what, it] of [
    ["several chosen", { kind: "several" }],
    ["several chosen, from the right", { kind: "several", dir: "rtl" }],
    ["people", { kind: "people" }],
  ] as const)
    test(`a long name in a chip stays inside the field and can be removed, ${what}`, async ({ page }) => {
      await draw(page, it);
      const frame = field(page).locator("xpath=..");
      await expect.poll(() => past(frame)).toBeLessThanOrEqual(0);
      const chip = frame.locator("[data-chip]").first();
      await expect(chip).toContainText("Llanfair");
      const remove = chip.getByRole("button");
      const all = await frame.locator("[data-chip]").count();
      const at = (await remove.boundingBox())!;
      const inside = (await frame.boundingBox())!;
      expect(at.x).toBeGreaterThanOrEqual(inside.x);
      expect(at.x + at.width).toBeLessThanOrEqual(inside.x + inside.width);
      // The words are all there, and not cut.
      expect(await chip.locator("[data-8gn1-badge] > span").last().evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
      await remove.click();
      await expect(frame.locator("[data-chip]")).toHaveCount(all - 1);
    });

  /** The chips of a field: how far under its inner edge each badge begins and ends above the other chips' lines, and how
   *  much higher than the place to type the line of the last one, which is short, is. */
  const chips = (page: Page) =>
    field(page).evaluate((input) => {
      const frame = input.parentElement!;
      const badge = (chip: Element) => chip.querySelector("[data-8gn1-badge]")!.getBoundingClientRect();
      const all = [...frame.querySelectorAll("[data-chip]")];
      const [long, short] = [all[0]!, all.at(-1)!];
      const edge = frame.getBoundingClientRect().top + Number.parseFloat(getComputedStyle(frame).borderTopWidth);
      return {
        fromEdge: badge(long).top - edge,
        over: badge(long).top - long.getBoundingClientRect().top,
        under: long.getBoundingClientRect().bottom - badge(long).bottom,
        shortOver: badge(short).top - short.getBoundingClientRect().top,
        higher: short.getBoundingClientRect().height - input.getBoundingClientRect().height,
        frame: frame.getBoundingClientRect().height,
      };
    });

  for (const size of ["xs", "sm", "md", "lg"] as const)
    test(`a chip of two lines keeps the way from the edge that one line has, and one line is as high as before, ${size}`, async ({ page }) => {
      await draw(page, { kind: "several", size });
      const is = await chips(page);
      expect(is.fromEdge).toBeGreaterThan(0);
      expect(Math.abs(is.over - is.shortOver)).toBeLessThan(0.5);
      expect(Math.abs(is.under - is.shortOver)).toBeLessThan(0.5);
      expect(Math.abs(is.higher)).toBeLessThan(0.1);
    });

  for (const size of ["xs", "sm", "md", "lg"] as const)
    test(`with forced colours one line is as high as before, and a field that is not valid as high as a valid one, ${size}`, async ({ page }) => {
      await page.emulateMedia({ forcedColors: "active" }); // a chip has an edge here, which must not make its line higher
      await draw(page, { kind: "several", size });
      const valid = await chips(page);
      await draw(page, { kind: "several", size, invalid: true });
      const invalid = await chips(page);
      expect(Math.abs(valid.higher)).toBeLessThan(0.1);
      expect(Math.abs(invalid.higher)).toBeLessThan(0.1);
      expect(Math.abs(invalid.frame - valid.frame)).toBeLessThan(0.1);
      expect(invalid.fromEdge).toBeGreaterThan(0);
    });

  test("a long name beside a long detail stays inside the people's list", async ({ page }) => {
    await draw(page, { kind: "people" });
    await field(page).click();
    await expect(list(page)).toBeVisible();
    await expect(list(page).getByRole("option")).toHaveCount(2);
    // What is cut here is cut with three dots: the list itself must not scroll sideways.
    expect(await list(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    for (const row of await list(page).getByRole("option").all()) {
      const size = await row.evaluate((el) => el.scrollWidth - el.clientWidth);
      expect(size).toBeLessThanOrEqual(0);
    }
  });
});

test.describe("combobox, switched off while open", () => {
  for (const by of ["option", "fieldset"] as const)
    for (const [how, open] of [
      ["by the mouse", (page: Page) => field(page).click()],
      ["by the keys", async (page: Page) => (await field(page).focus(), page.keyboard.press("ArrowDown"))],
    ] as const)
      test(`switched off by its ${by}, opened ${how}: it does not open by itself when it is switched on`, async ({ page }) => {
        await draw(page, { kind: "long", by });
        await open(page);
        await expect(list(page)).toBeVisible();
        await off(page, true);
        await expect(list(page)).toHaveCount(0);
        await off(page, false);
        await page.waitForTimeout(300);
        await expect(list(page)).toHaveCount(0);
        await expect(field(page)).toHaveAttribute("aria-expanded", "false");
        expect((await told(page)).at(-1)).toBe(false);
      });
});

test.describe("combobox, in a form", () => {
  const sent = (page: Page) => page.evaluate(() => (window as unknown as { owner: Owner }).owner.sent);
  const ask = (page: Page) => page.locator("form").evaluate((form) => (form as HTMLFormElement).requestSubmit());

  for (const [what, word] of [
    ["a choice", "john"],
    ["nothing marked, the field empty", ""],
  ] as const)
    test(`Enter held down on an open list, ${what}: the form is not sent by its repeats`, async ({ page }) => {
      await draw(page, { kind: "form", optional: !word }); // `required` alone would hold an empty one back
      await field(page).click();
      if (word) await field(page).pressSequentially(word);
      await expect(list(page)).toBeVisible();
      for (let i = 0; i < 4; i++) await page.keyboard.down("Enter"); // the second and the later ones are repeats
      await page.keyboard.up("Enter");
      await expect(list(page)).toHaveCount(0);
      await page.waitForTimeout(100);
      expect(await sent(page)).toEqual([]);
      // The next press of its own sends the form.
      await page.keyboard.press("Enter");
      await expect.poll(() => sent(page)).toEqual([word ? "1" : ""]);
    });

  test("`requestSubmit()` with half a word and the focus in the field sends nothing, and with a choice sends it", async ({ page }) => {
    await draw(page, { kind: "form" });
    await field(page).click();
    await field(page).pressSequentially("Joh");
    await ask(page);
    expect(await sent(page)).toEqual([]);
    expect(await field(page).evaluate((el) => (el as HTMLInputElement).validationMessage)).not.toBe("");
    // A screen reader does not say "invalid" while the name is being typed.
    await expect(field(page)).toHaveAttribute("aria-invalid", "false");
    await page.keyboard.press("Enter");
    await ask(page);
    await expect.poll(() => sent(page)).toEqual(["1"]);
  });
});

/** How many lines the words of each are on. With `own` only the words that stand in it directly. */
const lines = (what: Locator, own = false) =>
  what.evaluateAll(
    (all, own) =>
      all.map((el) => {
        const range = document.createRange();
        range.selectNodeContents(own ? [...el.childNodes].find((node) => node.nodeType === 3)! : el);
        return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
      }),
    own,
  );

test("beside a long word an avatar and a badge stay whole, and the long word breaks, also in an element of the app's own", async ({ page }) => {
  await draw(page, { kind: "beside" });
  await field(page).click();
  await expect(list(page)).toBeVisible();
  const avatars = page.locator("[data-8gn1-avatar] > span");
  await expect(avatars).toHaveCount(3);
  expect(await lines(avatars)).toEqual([1, 1, 1]);
  expect(await lines(page.locator("[data-8gn1-badge] > span"))).toEqual([1]);
  // The long words break, so no row is wider than the list.
  for (const row of await page.getByRole("option").all()) expect(await past(row)).toBeLessThan(1);
  expect(await list(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
});

test("a short word beside a long text stays whole", async ({ page }) => {
  await draw(page, { kind: "short" });
  await field(page).click();
  await expect(list(page)).toBeVisible();
  expect(await lines(page.getByRole("option").locator("span").first(), true)).toEqual([1]);
});

test("a long word that is typed breaks in the words for nothing found", async ({ page }) => {
  await draw(page, { kind: "note" });
  await field(page).click();
  await field(page).pressSequentially("x".repeat(70));
  await expect(list(page)).toContainText("xxx");
  await page.waitForTimeout(100);
  expect(await list(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
});
