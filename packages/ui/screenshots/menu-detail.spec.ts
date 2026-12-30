import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";

// A menu item's detail. Where it lies, what it does to the row around it, and whether it can be read on a lit item:
// only a browser can say.
const drawn = `/@fs${join(import.meta.dirname, "menu-detail.page.tsx")}`;

async function draw(page: Page, theme = "light") {
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from!)) as typeof import("./menu-detail.page")).draw(one!), [drawn, theme]);
  await expect(page.getByRole("menu")).toBeFocused();
}

test("menu detail: it lies under the words, and what stands beside the words stays beside them", async ({ page }) => {
  await draw(page);
  const faults = await page.getByRole("menu").evaluate((menu) => {
    const found: string[] = [];
    const items = [...menu.querySelectorAll<HTMLElement>('[role^="menuitem"]')];
    const box = (of: Element | Range) => of.getBoundingClientRect();
    for (const item of items) {
      const name = item.textContent!.slice(0, 12);
      const detail = item.querySelector("[data-8gn1-dropdown-menu-detail]")!;
      const row = detail.previousElementSibling!;
      const words = document.createRange();
      words.selectNodeContents(row.firstChild!);
      const first = words.getClientRects()[0]!;
      if (box(detail).top < box(row).bottom - 0.5) found.push(`${name}: the detail is not under the words`);
      if (Math.abs(box(detail).left - first.left) > 0.5) found.push(`${name}: the detail does not start where the words do`);
      // The icon and the switch stand beside the first line. A shortcut and a tick stand beside the words, however many lines they are.
      const beside = [...item.querySelectorAll("svg, [aria-hidden]:not([data-8gn1-dropdown-menu-detail]), .ms-auto, [data-8gn1-dropdown-menu-item-indicator]")];
      for (const one of beside.filter((el) => box(el).height <= 2 * first.height && !el.parentElement!.closest("[aria-hidden]"))) {
        const by = row.contains(one) ? words.getBoundingClientRect() : first;
        if (Math.abs((box(one).top + box(one).bottom) / 2 - (by.top + by.bottom) / 2) > 2) found.push(`${name}: ${one.nodeName} is off the words' line`);
      }
      // The tick of a `justify-between` item stands at the far end.
      const tick = item.querySelector("[data-8gn1-dropdown-menu-item-indicator]");
      if (tick && Math.abs(box(tick).right - box(row).right) > 0.5) found.push(`${name}: the tick is not at the end`);
      const short = item.querySelector(".ms-auto");
      const lines = document.createRange();
      if (short) lines.selectNodeContents(short);
      if (short && new Set([...lines.getClientRects()].map((r) => Math.round(r.top))).size > 1) found.push(`${name}: the shortcut is broken`);
      if (item.scrollWidth > item.clientWidth + 1) found.push(`${name}: wider than its item`);
    }
    if (menu.scrollWidth > menu.clientWidth) found.push("the menu scrolls sideways");
    return { found, items: items.length };
  });
  expect(faults).toEqual({ found: [], items: 8 });
});

test("menu detail: a tick before the words takes no room while it is not drawn", async ({ page }) => {
  await draw(page);
  // Read together: the menu may still be moving.
  const starts = await page.getByRole("menu").evaluate((menu) =>
    ["Long word", "Project"].map((words) => {
      const item = [...menu.querySelectorAll('[role^="menuitem"]')].find((one) => one.textContent!.startsWith(words))!;
      return item.querySelector("[data-8gn1-dropdown-menu-detail]")!.getBoundingClientRect().left;
    }),
  );
  expect(Math.abs(starts[0]! - starts[1]!)).toBeLessThan(1);
});

test("menu detail: the browser reads it as the description, and not in the name", async ({ page }) => {
  await draw(page);
  const plans = page.getByRole("menuitemcheckbox");
  await expect(plans).toHaveAccessibleName("Long detail");
  await expect(plans).toHaveAccessibleDescription(/^A detail that goes on/);
  const guide = page.getByRole("menuitem", { name: "Guide", exact: true });
  await expect(guide).toHaveAccessibleDescription("Opens the guide");
  await expect(page.getByRole("menuitemradio", { name: "Person" })).toHaveAccessibleDescription("One row each");
});

for (const theme of ["light", "dark"]) {
  test(`menu detail: it can be read on a lit item, in the ${theme} theme`, async ({ page }) => {
    await draw(page, theme);
    for (const name of ["Guide", "Delete"]) {
      const item = page.getByRole("menuitem", { name, exact: true });
      await item.focus();
      await expect(item).toHaveAttribute("data-highlighted", "");
      const ratio = await item.evaluate((el) => {
        const ink = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
        // What the eye gets: each colour painted over what lies under it.
        const paint = (color: string) => {
          ink.fillStyle = color;
          ink.fillRect(0, 0, 1, 1);
          return [...ink.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v / 255);
        };
        const light = (rgb: number[]) => rgb.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i]!, 0);
        const words = light(paint(getComputedStyle(el.querySelector("[data-8gn1-dropdown-menu-detail]")!).color));
        paint(getComputedStyle(el.closest('[role="menu"]')!).backgroundColor);
        const behind = light(paint(getComputedStyle(el).backgroundColor));
        return (Math.max(words, behind) + 0.05) / (Math.min(words, behind) + 0.05);
      });
      expect(ratio, name).toBeGreaterThanOrEqual(4.5);
    }
  });
}
