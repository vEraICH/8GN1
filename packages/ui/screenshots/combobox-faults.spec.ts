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

  test("a chip whose words fit is as high as a field, as before", async ({ page }) => {
    await draw(page, { kind: "several" });
    const chip = (await field(page).locator("xpath=..").locator("[data-chip]").filter({ hasText: "Accra" }).boundingBox())!;
    const input = (await field(page).boundingBox())!;
    expect(Math.abs(chip.height - input.height)).toBeLessThan(1);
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
