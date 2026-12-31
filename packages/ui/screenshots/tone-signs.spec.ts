import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { expectFonts } from "./ready";

// The drawing of each tone in a Banner and a Toast, as a browser draws it: its colour and its picture with forced
// colours, its size with larger text, and its picture from right to left. jsdom has none of these.
const drawn = `/@fs${join(import.meta.dirname, "tone-signs.page.tsx")}`;
type Look = { scheme?: "light" | "dark"; forced?: "active" | "none"; dir?: "ltr" | "rtl"; text?: "100%" | "200%" };

async function draw(page: Page, { scheme = "light", forced = "none", dir = "ltr", text = "100%" }: Look) {
  test.skip(forced === "active" && page.context().browser()!.browserType().name() === "webkit", "Safari has no forced colours.");
  await page.emulateMedia({ forcedColors: forced, colorScheme: scheme, reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(
    async ([from, scheme, dir, text]) => {
      document.documentElement.dataset.theme = scheme;
      document.documentElement.dir = dir;
      document.documentElement.style.fontSize = text;
      ((await import(from)) as typeof import("./tone-signs.page")).draw();
    },
    [drawn, scheme, dir, text] as const,
  );
  await expect(page.locator("[data-toast=danger]")).toBeVisible();
  await page.addStyleTag({ content: "* { transition: none !important }" });
  await expectFonts(page);
}

const banner = (page: Page, tone: string) => page.locator(`[data-banner=${tone}] [data-part=icon] svg`);
const toast = (page: Page, tone: string) => page.locator(`[data-toast=${tone}] > div > svg`).first();

/** The sign alone, at one spot: signs stand on parts of a pixel, so the same drawing is smoothed differently in each. */
async function picture(page: Page, sign: Locator) {
  await sign.evaluate((el) => {
    const { width, height } = el.getBoundingClientRect();
    const back = document.body.appendChild(document.createElement("div"));
    back.id = "behind-the-sign";
    back.style.cssText = "position: fixed; left: 0; top: 0; width: 80px; height: 80px; background: var(--background); forced-color-adjust: none; z-index: 98";
    const copy = document.body.appendChild(el.cloneNode(true) as SVGElement);
    copy.id = "at-one-spot";
    copy.style.cssText = `position: fixed; left: 8px; top: 8px; width: ${width}px; height: ${height}px; color: ${getComputedStyle(el).color}; z-index: 99`;
  });
  const taken = await page.locator("#at-one-spot").screenshot();
  await page.evaluate(() => ["at-one-spot", "behind-the-sign"].forEach((id) => document.getElementById(id)!.remove()));
  return taken;
}

for (const scheme of ["light", "dark"] as const) {
  test(`forced colours, ${scheme}: a Banner and a Toast draw a danger alike, in the system's colour`, async ({ page }) => {
    await draw(page, { scheme, forced: "active" });
    const text = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.cssText = "forced-color-adjust: none; color: CanvasText";
      const colour = getComputedStyle(probe).color;
      probe.remove();
      return colour;
    });
    for (const sign of [banner(page, "danger"), toast(page, "danger")]) {
      await expect(sign).toBeVisible();
      await expect(sign.locator("path").first()).toHaveCSS("stroke", text);
    }
    const danger = await picture(page, banner(page, "danger"));
    expect((await picture(page, toast(page, "danger"))).equals(danger), "the two danger signs").toBe(true);
    // The control: the same way of looking tells two drawings apart.
    expect((await picture(page, banner(page, "neutral"))).equals(danger), "danger and neutral").toBe(false);
  });
}

test("from right to left no drawing turns", async ({ page }) => {
  await draw(page, {});
  const tones = ["neutral", "success", "warning", "danger"];
  const before = [];
  for (const tone of tones) before.push(await picture(page, banner(page, tone)));
  await draw(page, { dir: "rtl" });
  for (const [i, tone] of tones.entries()) expect((await picture(page, banner(page, tone))).equals(before[i]!), tone).toBe(true);
});

test("the sign grows with the text", async ({ page }) => {
  const width = async (text: "100%" | "200%") => {
    await draw(page, { text });
    return (await banner(page, "danger").boundingBox())!.width;
  };
  const usual = await width("100%");
  expect(await width("200%")).toBeCloseTo(2 * usual, 1);
});

test("a screen reader hears the words and nothing of the drawing", async ({ page }) => {
  await draw(page, {});
  await expect(page.locator("[data-banner=danger]")).toMatchAriaSnapshot(`- alert: Berth 4 The crane is booked.`);
  await expect(banner(page, "danger").locator("..")).toHaveAttribute("aria-hidden", "true");
});
