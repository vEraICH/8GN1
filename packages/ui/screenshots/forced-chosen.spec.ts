import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { expectFonts } from "./ready";
import { differences } from "./told-apart";

// Forced colours: what is chosen in Tabs, SegmentedControl and Pagination is told from what is not, and each class of the
// theme does what it says. jsdom has no forced colours.
test.skip(({ browserName }) => browserName === "webkit", "Safari has no forced colours.");
const drawn = `/@fs${join(import.meta.dirname, "forced-chosen.page.tsx")}`;
type Scheme = "light" | "dark";

async function draw(page: Page, what: "chosen" | "classes", scheme: Scheme, forced: "active" | "none" = "active") {
  await page.emulateMedia({ forcedColors: forced, colorScheme: scheme, reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(
    async ([from, what, scheme]) => {
      document.documentElement.dataset.theme = scheme;
      ((await import(from)) as typeof import("./forced-chosen.page")).draw(what);
    },
    [drawn, what, scheme] as const,
  );
  await expect(page.locator(what === "chosen" ? "[data-row=first]" : "[data-class=inside]")).toBeVisible();
  // A colour that is still on its way would be read as the one before.
  await page.addStyleTag({ content: "* { transition: none !important }" });
  await expectFonts(page);
}

/** The system's colours, as this page is given them. An element for each: one that is told a second colour moves to it. */
const system = (page: Page) =>
  page.evaluate(() => {
    const colours = ["Canvas", "CanvasText", "Highlight", "HighlightText", "ButtonBorder", "GrayText"].map((name) => {
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.cssText = `forced-color-adjust: none; color: ${name}`;
      const colour = getComputedStyle(probe).color;
      probe.remove();
      return [name, colour];
    });
    return Object.fromEntries(colours) as Record<"Canvas" | "CanvasText" | "Highlight" | "HighlightText" | "ButtonBorder" | "GrayText", string>;
  });

/** Focus as the keyboard gives it: with its ring. */
async function focus(page: Page, on: Locator) {
  await page.keyboard.press("Shift");
  await on.focus();
  await expect(on).toBeFocused();
  await expect(on).toHaveCSS("outline-style", "solid");
}

/** The chosen one differs from the one beside it, and two that are not chosen do not. */
async function chosenIsTold(chosen: Locator, beside: Locator, another: Locator, when: string) {
  expect(await differences(chosen, beside), `${when}: chosen`).toContain("the colour behind");
  expect(await differences(beside, another), `${when}: two that are not`).toEqual([]);
}

const PARTS = {
  Tabs: { at: (row: Locator) => row.getByRole("tab"), rows: ["on", "disabled"], ring: "CanvasText" },
  SegmentedControl: { at: (row: Locator) => row.getByRole("group").getByRole("button"), rows: ["on", "disabled"], ring: "HighlightText" },
  Pagination: { at: (row: Locator) => row.locator("li button"), rows: ["pages"], ring: "CanvasText" },
} as const;

for (const [name, part] of Object.entries(PARTS)) {
  for (const scheme of ["light", "dark"] as const) {
    test(`forced colours, ${scheme}: the chosen one is told apart in ${name}`, async ({ page }) => {
      test.skip(name === "Pagination" && page.viewportSize()!.width < 640, "A phone has no numbers: it says the page in words.");
      await draw(page, "chosen", scheme);
      const colours = await system(page);
      for (const [dir, size] of [["ltr", ""], ["rtl", ""], ["ltr", "30px"]] as const) {
        await page.evaluate(([dir, size]) => ((document.documentElement.dir = dir), (document.documentElement.style.fontSize = size)), [dir, size] as const);
        for (const row of part.rows) {
          const all = part.at(page.locator(`[data-row=${row}]`));
          // The third one is chosen, in each: in a long Pagination at page 5 that is "5". The one before and after are not.
          const [before, chosen, after] = [all.nth(1), all.nth(2), all.nth(3)];
          const when = `${row} ${dir} ${size}`;
          await chosenIsTold(chosen, after, before, when);
          // Where one that is not chosen has a see-through line or border, it is in the page's colour: else it is a mark.
          if (name !== "SegmentedControl") await expect(after, when).toHaveCSS("border-bottom-color", colours.Canvas);
          await expect(chosen).toHaveCSS("color", colours.HighlightText);
          await chosen.hover({ force: true });
          await expect(chosen, `${when}: under the pointer`).toHaveCSS("background-color", colours.Highlight);
          await expect(chosen).toHaveCSS("color", colours.HighlightText);
          await page.mouse.move(0, 0);
          if (row === "disabled") continue;
          await focus(page, chosen);
          await chosenIsTold(chosen, after, before, `${when}, focus on it`);
          await expect(chosen).toHaveCSS("outline-color", colours[part.ring]);
          await focus(page, after);
          await chosenIsTold(chosen, before, all.nth(row === "pages" ? 0 : 4), `${when}, focus beside it`);
          await expect(after).not.toHaveCSS("background-color", colours.Highlight);
          await after.blur();
        }
      }
    });
  }
}

test("forced colours: the line under the tabs is whole, and a tab has the same place whether it is chosen or not", async ({ page }) => {
  await draw(page, "chosen", "light");
  const list = page.locator("[data-row=on] [role=tablist]");
  for (const [place, tab] of (await list.getByRole("tab").all()).entries()) {
    const line = (await list.boundingBox())!;
    const { y, height } = (await tab.boundingBox())!;
    // The list's line is its last pixel, and every tab stands on it. Were the chosen one taller, its words would jump.
    expect(y + height - (line.y + line.height), `${place}`).toBeCloseTo(-1, 1);
    expect(y, `${place}`).toBeCloseTo(line.y, 1);
  }
});

test("forced colours: the first page, with the button before it disabled, is told apart", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 640, "A phone has no numbers: it says the page in words.");
  for (const scheme of ["light", "dark"] as const) {
    await draw(page, "chosen", scheme);
    const all = page.locator("[data-row=first] li button");
    await chosenIsTold(all.nth(0), all.nth(1), all.nth(2), scheme);
  }
});

const box = (page: Page, name: string) => page.locator(`[data-class=${name}]`);
const SEEN = ["color", "background-color", "border-top-color", "border-top-width", "border-top-style", "border-left-color", "outline-style", "outline-color", "forced-color-adjust"];
const styleOf = (of: Locator) => of.evaluate((el, props) => Object.fromEntries(props.map((name) => [name, getComputedStyle(el).getPropertyValue(name)])), SEEN);

for (const scheme of ["light", "dark"] as const) {
  test(`forced colours, ${scheme}: each class does what it says, above our own classes`, async ({ page }) => {
    await draw(page, "classes", scheme);
    const colours = await system(page);
    const chosen = box(page, "forced-chosen");
    const count = chosen.locator("span");
    const looksChosen = async () => {
      for (const [property, value] of [["background-color", colours.Highlight], ["color", colours.HighlightText], ["border-top-color", colours.Highlight], ["forced-color-adjust", "none"]] as const) {
        await expect(chosen).toHaveCSS(property, value);
      }
      // What is inside takes the pair too, not our own colours.
      await expect(count).toHaveCSS("color", colours.HighlightText);
      await expect(count).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    };
    await looksChosen();
    await chosen.hover();
    await looksChosen();
    await focus(page, chosen);
    await expect(chosen).toHaveCSS("outline-color", colours.CanvasText);
    await focus(page, box(page, "inside"));
    await expect(box(page, "inside")).toHaveCSS("outline-color", colours.HighlightText);
    await expect(box(page, "inside")).toHaveCSS("outline-offset", "-3px");

    // The other classes, inside what is chosen: in its pair, and not in the page's colours.
    const within = (name: string) => page.locator(`[data-in=${name}]`);
    for (const name of ["forced-edge", "forced-edge-2"]) await expect(within(name)).toHaveCSS("border-top-color", colours.HighlightText);
    await expect(within("forced-no-edge")).toHaveCSS("border-top-color", colours.Highlight);
    await expect(within("forced-line")).toHaveCSS("background-color", colours.HighlightText);
    await expect(within("forced-waiting")).toHaveCSS("outline-color", colours.HighlightText);
    await focus(page, box(page, "holds").locator("button"));
    await expect(box(page, "holds").locator("button")).toHaveCSS("outline-color", colours.HighlightText);

    for (const [name, width] of [["forced-edge", "1px"], ["forced-edge-2", "2px"]] as const) {
      for (const under of [false, true]) {
        if (under) await box(page, name).hover();
        else await page.mouse.move(0, 0);
        for (const side of ["top", "left"]) {
          await expect(box(page, name)).toHaveCSS(`border-${side}-width`, width);
          await expect(box(page, name)).toHaveCSS(`border-${side}-style`, "solid");
          await expect(box(page, name)).toHaveCSS(`border-${side}-color`, colours.ButtonBorder);
        }
      }
    }
    // Without the class a see-through border has turned solid; with it, it is the page's colour and keeps its room.
    await page.mouse.move(0, 0);
    expect((await differences(box(page, "none"), box(page, "forced-no-edge"))).sort()).toEqual(["the bottom edge", "the left edge", "the right edge", "the top edge"]);
    await expect(box(page, "forced-no-edge")).toHaveCSS("border-top-color", colours.Canvas);
    await expect(box(page, "forced-no-edge")).toHaveCSS("border-top-width", "1px");
    await box(page, "forced-no-edge").hover();
    await expect(box(page, "forced-no-edge")).toHaveCSS("border-top-color", colours.Canvas);
    await expect(box(page, "forced-line")).toHaveCSS("background-color", colours.CanvasText);
    await expect(box(page, "forced-line")).toHaveCSS("forced-color-adjust", "none");
    await expect(box(page, "forced-waiting")).toHaveCSS("outline-style", "dashed");
    await expect(box(page, "forced-waiting")).toHaveCSS("outline-width", "1px");
    await expect(box(page, "forced-waiting")).toHaveCSS("outline-color", colours.GrayText);
  });

  test(`forced colours, ${scheme}: without them no class changes anything`, async ({ page }) => {
    await draw(page, "classes", scheme, "none");
    for (const under of [false, true]) {
      const styles = [];
      for (const name of ["none", "forced-chosen", "forced-edge", "forced-edge-2", "forced-no-edge", "forced-line", "forced-waiting"]) {
        if (under) await box(page, name).hover();
        styles.push(await styleOf(box(page, name)));
      }
      for (const style of styles) expect(style).toEqual(styles[0]);
    }
  });
}
