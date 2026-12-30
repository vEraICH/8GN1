import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";

// A button that stays pressed (#505): on and off are one size, and it is seen where the system forces its own colours.
// jsdom has no size and no forced colours, so the unit tests hold only the class names.
const drawn = `/@fs${join(import.meta.dirname, "button-pressed.page.tsx")}`;
test.skip(({ viewport }) => viewport!.width < 640, "Nothing here depends on the width.");

const VARIANTS = ["ghost", "secondary", "outline"];

async function draw(page: Page, theme: "light" | "dark" = "light") {
  await page.goto("/");
  await page.evaluate(
    async ([from, theme]) => {
      document.documentElement.dataset.theme = theme;
      ((await import(from)) as typeof import("./button-pressed.page")).draw();
    },
    [drawn, theme] as const,
  );
  await expect(page.locator("[data-button]")).toHaveCount(144);
  // A colour that is still on its way would be read as the one before.
  await page.addStyleTag({ content: "* { transition: none !important }" });
  await page.evaluate(() => document.fonts.ready);
}

for (const density of ["comfortable", "compact"]) {
  test(`button pressed: on and off are one size, ${density}`, async ({ page }) => {
    await draw(page);
    const sizes = await page.locator("[data-button]").evaluateAll((all) =>
      Object.fromEntries(
        all.map((button) => {
          const { width, height } = button.getBoundingClientRect();
          return [button.getAttribute("data-button")!, { width, height }];
        }),
      ),
    );
    for (const variant of VARIANTS) {
      for (const size of ["xs", "sm", "md", "lg"]) {
        for (const what of ["word", "icon"]) {
          const name = `${density} ${variant} ${size} ${what}`;
          const [none, off, on] = ["undefined", "false", "true"].map((pressed) => sizes[`${name} ${pressed}`]!);
          expect(on!.width, `${name}, width`).toBeCloseTo(off!.width, 2);
          expect(on!.height, `${name}, height`).toBeCloseTo(off!.height, 2);
          expect(on!.height, `${name}, height without pressed`).toBeCloseTo(none!.height, 2);
          if (what === "icon") expect(on!.width, `${name}, a square`).toBeCloseTo(on!.height, 2);
          // The place of a ghost's border, on both sides, is there only when `pressed` is given.
          else expect(on!.width - none!.width, `${name}, wider than without pressed`).toBeCloseTo(variant === "ghost" ? 2 : 0, 2);
        }
      }
    }
  });
}

for (const theme of ["light", "dark"] as const) {
  test(`button pressed: seen where the system forces its colours, ${theme}`, async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active", colorScheme: theme });
    await draw(page, theme);
    const system = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.setProperty("forced-color-adjust", "none");
      const colour = (name: string) => {
        probe.style.color = name;
        return getComputedStyle(probe).color;
      };
      return { chosen: colour("Highlight"), words: colour("HighlightText"), text: colour("CanvasText") };
    });
    for (const variant of VARIANTS) {
      const on = page.locator(`[data-button="comfortable ${variant} md word true"]`);
      const off = page.locator(`[data-button="comfortable ${variant} md word false"]`);
      const looksOn = async () => {
        await expect(on).toHaveCSS("background-color", system.chosen);
        await expect(on).toHaveCSS("border-top-color", system.chosen);
        await expect(on).toHaveCSS("color", system.words);
      };
      await looksOn();
      await expect(off).not.toHaveCSS("background-color", system.chosen);
      await on.focus();
      await expect(on).toHaveCSS("outline-style", "solid");
      await expect(on).toHaveCSS("outline-color", system.text);
      await looksOn();
      // Under the pointer the light background once came back, with the system's white words on it.
      await on.hover();
      await looksOn();
    }
  });
}
