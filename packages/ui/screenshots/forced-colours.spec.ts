import { expect, type Locator, type Page, test } from "@playwright/test";
import { expectReady } from "./ready";

// What can still be seen when the system forces its own colours, as Windows' contrast themes do: fills, shadows and our
// own line and text colours are gone. Each thing is asked by what it paints where it must be seen. Chromium's emulation
// stands for Windows; it is not Windows.

test.skip(({ browserName }) => browserName === "webkit", "Safari has no forced colours.");

const SCHEMES = ["light", "dark"] as const;
async function open(page: Page, scheme: (typeof SCHEMES)[number], address: string) {
  await page.emulateMedia({ forcedColors: "active", colorScheme: scheme, reducedMotion: "reduce" });
  await page.goto(`${address}&theme=${scheme}`);
  await expectReady(page);
}

/** A part of the window, by the box of what is asked about. */
type Where = (box: { x: number; y: number; width: number; height: number }) => { x: number; y: number; width: number; height: number };

/** Whether anything is painted there: a pixel that is not the colour of the page. */
async function inked(page: Page, of: Locator, where: Where) {
  await expect(of).toBeInViewport();
  const shot = await page.screenshot({ clip: where((await of.boundingBox())!), animations: "disabled" });
  return page.evaluate(async (data) => {
    const picture = new Image();
    picture.src = `data:image/png;base64,${data}`;
    await picture.decode();
    const canvas = document.createElement("canvas");
    const pen = canvas.getContext("2d")!;
    [canvas.width, canvas.height] = [picture.width, picture.height];
    pen.drawImage(picture, 0, 0);
    const pixels = pen.getImageData(0, 0, canvas.width, canvas.height).data;
    const blank = getComputedStyle(document.body).backgroundColor.match(/\d+/g)!.slice(0, 3).map(Number);
    return pixels.some((value, i) => i % 4 !== 3 && Math.abs(value - blank[i % 4]!) > 40);
  }, shot.toString("base64"));
}

/** The line round a box: 3 pixels across its left side, half way down, and nothing from outside the window. */
const leftEdge: Where = (box) => ({ x: Math.max(0, box.x - 1), y: box.y + box.height / 2 - 3, width: 3, height: 6 });
/** Where the bar of a place in a list stands: its start, clear of the icon. */
const startBar: Where = (box) => ({ x: box.x, y: box.y + 8, width: 3, height: box.height - 16 });
/** And that of a place in the row: its foot. */
const footBar: Where = (box) => ({ x: box.x + box.width / 2 - 8, y: box.y + box.height - 3, width: 16, height: 3 });

for (const scheme of SCHEMES) {
  test(`forced colours, ${scheme}: a switch shows its track and its thumb, on and off, and disabled too`, async ({ page }) => {
    for (const sample of ["offAndOn", "disabled"]) {
      await open(page, scheme, `/?component=switch&sample=${sample}`);
      const all = page.locator("[data-8gn1-switch]");
      const stands: Record<string, number> = {};
      for (let i = 0; i < (await all.count()); i++) {
        const one = all.nth(i);
        const thumb = one.locator("span");
        const state = (await one.getAttribute("aria-checked"))!;
        // Its line, at its top: a strip so narrow that the curve of the track's line cannot be in it.
        expect(await inked(page, thumb, (box) => ({ x: box.x + box.width / 2 - 2, y: box.y - 1, width: 4, height: 2 })), `${sample} ${i} thumb`).toBe(true);
        // The track alone: its top side, in the middle, with the thumb hidden.
        await thumb.evaluate((el) => ((el as HTMLElement).style.display = "none"));
        expect(await inked(page, one, (box) => ({ x: box.x + box.width / 2 - 3, y: box.y - 1, width: 6, height: 3 })), `${sample} ${i} track`).toBe(true);
        await thumb.evaluate((el) => ((el as HTMLElement).style.display = ""));
        stands[state] = (await thumb.boundingBox())!.x - (await one.boundingBox())!.x;
      }
      // On and off are told apart by where the thumb stands.
      expect(stands.true! - stands.false!, sample).toBeGreaterThan(8);
    }
  });

  test(`forced colours, ${scheme}: the focus on a switch is seen, clear of the track`, async ({ page }) => {
    await open(page, scheme, "/?component=switch&sample=offAndOn");
    const one = page.locator("[data-8gn1-switch]").first();
    // The ring outside the track, with the room between them: above the top side.
    const above: Where = (box) => ({ x: box.x + box.width / 2 - 3, y: box.y - 4, width: 6, height: 2 });
    expect(await inked(page, one, above)).toBe(false);
    await one.focus();
    await expect(one).toBeFocused();
    expect(await inked(page, one, above)).toBe(true);
  });
}

/** For each shell: what holds the current place or stands for it, and one like it that does not. */
const item = "[data-8gn1-shell-nav] [data-8gn1-shell-nav-item]";
const CURRENT = `${item}[data-8gn1-shell-nav-item=current]:visible`;
const OTHER = `${item}[data-8gn1-shell-nav-item=""]:visible`;
const holder = (name: string) => `[data-8gn1-shell-nav-section] [data-8gn1-popover-trigger]:has-text("${name}")`;
const PANEL = "[data-8gn1-popover-content]:visible [data-8gn1-shell-nav-item";

interface Shell {
  name: string;
  sample: string;
  width: number;
  press?: string;
  marked: string;
  plain: string;
  bar: Where;
}
const SHELLS: Shell[] = [
  { name: "the side frame", sample: "side", width: 1280, marked: CURRENT, plain: OTHER, bar: startBar },
  { name: "the folded rail", sample: "folded", width: 1280, marked: CURRENT, plain: OTHER, bar: startBar },
  { name: "an open section", sample: "sections", width: 1280, marked: CURRENT, plain: OTHER, bar: startBar },
  { name: "an open section, and not on its name too", sample: "sections", width: 1280, marked: CURRENT, plain: holder("Berths"), bar: startBar },
  { name: "a closed section that holds it", sample: "sectionClosed", width: 1280, marked: holder("Berths"), plain: holder("Repairs"), bar: startBar },
  { name: "a folded section that holds it", sample: "sectionsFolded", width: 1280, marked: holder("Berths"), plain: holder("Repairs"), bar: startBar },
  { name: "a rail that folded by itself and holds it", sample: "sections", width: 800, marked: holder("Berths"), plain: holder("Repairs"), bar: startBar },
  { name: "the small panel of a folded section", sample: "sectionsFolded", width: 1280, press: holder("Berths"), marked: `${PANEL}=current]`, plain: `${PANEL}=""]`, bar: startBar },
  { name: "the top frame", sample: "top", width: 1280, marked: CURRENT, plain: OTHER, bar: footBar },
  { name: "a section in the row that holds it", sample: "topSection", width: 1280, marked: holder("Berths"), plain: holder("Repairs"), bar: footBar },
  { name: "the small panel under the row", sample: "topSection", width: 1280, press: holder("Berths"), marked: `${PANEL}=current]`, plain: `${PANEL}=""]`, bar: startBar },
  { name: "the drawer", sample: "side", width: 390, press: '[aria-label="Open the navigation"]', marked: CURRENT, plain: OTHER, bar: startBar },
];

for (const { name, sample, width, press, marked, plain, bar } of SHELLS) {
  test(`forced colours: the current place is told apart in ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    for (const scheme of SCHEMES) {
      await open(page, scheme, `/?component=shell&sample=${sample}`);
      if (press) await page.locator(press).first().click();
      const it = page.locator(marked).first();
      await expect(it).toBeVisible();
      expect(await inked(page, it, bar), `${scheme} current`).toBe(true);
      expect(await inked(page, page.locator(plain).first(), bar), `${scheme} another`).toBe(false);
    }
  });
}

test("forced colours: right to left, the bar of the current place stands on the right", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await open(page, "light", "/?component=shell&sample=side");
  await page.evaluate(() => void (document.documentElement.dir = "rtl"));
  const it = page.locator(CURRENT).first();
  expect(await inked(page, it, (box) => ({ ...startBar(box), x: box.x + box.width - 3 })), "right").toBe(true);
  expect(await inked(page, it, startBar), "left").toBe(false);
});

/** Every panel that floats over the page, opened, and what opens it. */
const PANELS: { name: string; address: string; panel: string; open: (page: Page) => Promise<void> }[] = [
  { name: "Tooltip", address: "component=tooltip&sample=hint", panel: "[data-8gn1-tooltip-content]", open: (page) => page.locator("[data-sample-trigger=hover]").first().hover() },
  { name: "Popover", address: "component=popover&sample=basic", panel: "[data-8gn1-popover-content]", open: (page) => page.locator("[data-sample-trigger=click]").first().click() },
  { name: "DropdownMenu", address: "component=dropdown-menu&sample=actions", panel: "[data-8gn1-dropdown-menu-content]", open: (page) => page.locator("[data-sample-trigger=click]").first().click() },
  { name: "Combobox", address: "component=combobox&sample=basic", panel: "[data-8gn1-combobox-content]", open: (page) => page.locator("[data-sample-trigger=click]").first().click() },
  { name: "HoverCard", address: "component=hover-card&sample=details", panel: "[data-8gn1-hover-card-content]", open: (page) => page.locator("[data-sample-trigger=hover]").first().hover() },
  { name: "Toast", address: "component=toaster&sample=basic", panel: "[data-8gn1-toast]", open: (page) => page.locator("[data-sample-trigger=click]").first().click() },
  { name: "Dialog", address: "component=dialog&sample=basic", panel: "[data-8gn1-dialog-content]", open: (page) => page.locator("[data-sample-trigger=click]").first().click() },
  { name: "a chart's tooltip", address: "plugin=chart&component=bar-chart&sample=Default", panel: "[data-8gn1-chart] div.pointer-events-none.absolute.z-10", open: (page) => page.locator("[data-8gn1-chart] svg").first().hover() },
  { name: "the editor's menu", address: "plugin=markdown&component=markdown-editor&sample=rich", panel: "[data-8gn1-dropdown-menu-content]", open: (page) => page.getByRole("button", { name: "Insert" }).click() },
];

for (const one of PANELS) {
  test(`forced colours: ${one.name} has an edge`, async ({ page }) => {
    for (const scheme of SCHEMES) {
      await open(page, scheme, `/?${one.address}`);
      await one.open(page);
      const panel = page.locator(one.panel).first();
      await expect(panel).toBeVisible();
      // A panel grows in: it is asked where it stands when that has ended.
      await panel.evaluate((el) => Promise.all(el.getAnimations().map((moving) => moving.finished)));
      expect(await inked(page, panel, leftEdge), scheme).toBe(true);
    }
  });
}
