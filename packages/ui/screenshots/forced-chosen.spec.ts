import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { expectFonts } from "./ready";
import { differences } from "./told-apart";

// Forced colours: what is chosen in Tabs, SegmentedControl and Pagination is told from what is not, and each class of the
// theme does what it says. And what is disabled looks disabled, with forced colours and without. jsdom has neither.
const drawn = `/@fs${join(import.meta.dirname, "forced-chosen.page.tsx")}`;
type Scheme = "light" | "dark";

async function draw(page: Page, what: "chosen" | "off" | "classes", scheme: Scheme, forced: "active" | "none" = "active") {
  test.skip(forced === "active" && page.context().browser()!.browserType().name() === "webkit", "Safari has no forced colours.");
  await page.emulateMedia({ forcedColors: forced, colorScheme: scheme, reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(
    async ([from, what, scheme]) => {
      document.documentElement.dataset.theme = scheme;
      ((await import(from)) as typeof import("./forced-chosen.page")).draw(what);
    },
    [drawn, what, scheme] as const,
  );
  await expect(page.locator({ chosen: "[data-row=first]", off: "[data-row=group]", classes: "[data-class=inside]" }[what])).toBeVisible();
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
  Tabs: { at: (row: Locator) => row.getByRole("tab"), rows: ["on"], ring: "CanvasText" },
  SegmentedControl: { at: (row: Locator) => row.getByRole("group").getByRole("button"), rows: ["on"], ring: "HighlightText" },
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
        // On a phone, large words take a second row in SegmentedControl, and two choices in different rows differ by the
        // line between the rows. Here two of one row are compared; narrow-rows.spec.ts looks at the control on two rows.
        if (name === "SegmentedControl" && size) await page.setViewportSize({ width: 1280, height: 800 });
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

// What is disabled. Chosen and disabled is asked against chosen, against disabled and against neither.
const OFF = {
  Tabs: (row: Locator) => row.getByRole("tab"),
  SegmentedControl: (row: Locator) => row.getByRole("group").getByRole("button"),
  Pagination: (row: Locator) => row.locator("li button"),
} as const;

for (const [name, at] of Object.entries(OFF)) {
  const numbers = name === "Pagination";
  // A Pagination has no option to disable a page: only a `<fieldset disabled>` around it does.
  const [used, held] = numbers ? ["pages", "held"] : ["on", "disabled"];

  for (const scheme of ["light", "dark"] as const) {
    test(`forced colours, ${scheme}: chosen and disabled in ${name} is told from chosen, from disabled and from neither`, async ({ page }) => {
      test.skip(numbers && page.viewportSize()!.width < 640, "A phone has no numbers: it says the page in words.");
      await draw(page, "chosen", scheme);
      const colours = await system(page);
      for (const dir of ["ltr", "rtl"]) {
        await page.evaluate((dir) => (document.documentElement.dir = dir), dir);
        const [usable, unusable] = [at(page.locator(`[data-row=${used}]`)), at(page.locator(`[data-row=${held}]`))];
        const [chosen, neither, chosenOff, disabled] = [usable.nth(2), usable.nth(3), unusable.nth(2), unusable.nth(3)];
        const found = await differences(chosenOff, chosen);
        expect(found, `${dir}: against chosen`).toContain("the colour behind");
        expect(found, `${dir}: against chosen`).toContain("the outline");
        expect(await differences(chosenOff, disabled), `${dir}: against disabled`).toContain("the outline");
        expect(await differences(chosenOff, neither), `${dir}: against neither`).toContain("the outline");
        // Two that are disabled and not chosen look the same. From one that can be used, only the colour of the words
        // tells them, which the helper does not ask about.
        expect(await differences(disabled, unusable.nth(1)), `${dir}: two that are disabled`).toEqual([]);
        expect(await differences(disabled, neither), `${dir}: disabled against neither`).toEqual([]);
        await expect(neither, dir).not.toHaveCSS("color", colours.GrayText);
      }
    });

    test(`forced colours, ${scheme}: what is disabled in ${name} is grey, not faded, and has no fill`, async ({ page }) => {
      test.skip(numbers && page.viewportSize()!.width < 640, "A phone has no numbers: it says the page in words.");
      await draw(page, "off", scheme);
      const colours = await system(page);
      for (const row of numbers ? ["group"] : ["horizontal", "vertical", "group"]) {
        const all = at(page.locator(`[data-row=${row}]`));
        const [chosenOff, off] = [all.nth(2), all.nth(3)];
        await expect(chosenOff, row).toHaveCSS("outline-width", "2px");
        await expect(chosenOff, row).toHaveCSS("outline-style", "solid");
        await expect(chosenOff, row).toHaveCSS("outline-offset", "-2px");
        await expect(chosenOff, row).toHaveCSS("outline-color", colours.GrayText);
        await expect(off, row).toHaveCSS("outline-style", "none");
        // No fill at all: in Firefox a button with a fill of ours would have the system's colour for buttons.
        await expect(chosenOff, row).toHaveCSS("background-color", /, 0\)$/);
        for (const one of [chosenOff, off]) {
          for (const under of [false, true]) {
            if (under) await one.hover({ force: true });
            await expect(one, `${row} ${under}`).toHaveCSS("color", colours.GrayText);
            await expect(one, `${row} ${under}`).toHaveCSS("opacity", "1");
            await expect(one, `${row} ${under}`).not.toHaveCSS("background-color", colours.Highlight);
          }
          await page.mouse.move(0, 0);
          // What a client puts inside: a count and an icon drawn in `currentColor`.
          if (row === "vertical") for (const part of ["span", "svg"]) await expect(one.locator(part), row).toHaveCSS("color", colours.GrayText);
        }
      }
      // Inside the fieldset "Previous" and "Next" are `:disabled` and not `aria-disabled`.
      for (const words of numbers ? ["Previous", "Next"] : []) {
        const button = page.locator("[data-row=group]").getByRole("button", { name: words, exact: true });
        await expect(button, words).toHaveCSS("color", colours.GrayText);
        await expect(button, words).toHaveCSS("opacity", "1");
      }
    });
  }
}

test("forced colours: nothing moves when the choice changes, or when something is disabled", async ({ page }) => {
  await draw(page, "chosen", "light");
  const places = () =>
    page.locator("button").evaluateAll((all) => all.map((el) => [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight].join(" ")));
  const before = await places();
  // Each row's second to fourth button, so that a chosen one and others are among them.
  const set = (disabled: boolean) =>
    page.evaluate((disabled) => {
      for (const row of document.querySelectorAll("[data-row=on], [data-row=pages]")) {
        for (const list of row.querySelectorAll("[role=tablist], [role=group], ul")) [...list.querySelectorAll("button")].slice(1, 4).forEach((button) => (button.disabled = disabled));
      }
    }, disabled);
  await set(true);
  expect(await places()).toEqual(before);
  await set(false);
  expect(await places()).toEqual(before);
  // And the row that is disabled from the start has its parts where the other has them.
  for (const at of Object.values(OFF).slice(0, 2)) {
    const size = (row: string) => at(page.locator(`[data-row=${row}]`)).evaluateAll((all) => all.map((el) => [(el as HTMLElement).offsetLeft, (el as HTMLElement).offsetWidth, (el as HTMLElement).offsetHeight].join(" ")));
    expect(await size("disabled")).toEqual(await size("on"));
  }
});

test("forced colours: a disabled button before the first page is grey and not faded, and its ring is seen", async ({ page }) => {
  for (const scheme of ["light", "dark"] as const) {
    await draw(page, "chosen", scheme);
    const colours = await system(page);
    const nav = page.getByRole("navigation", { name: "Pages at the start" });
    const [previous, next] = [nav.getByRole("button", { name: "Previous" }), nav.getByRole("button", { name: "Next" })];
    await expect(previous).toHaveCSS("color", colours.GrayText);
    await expect(previous).toHaveCSS("opacity", "1");
    await expect(next).not.toHaveCSS("color", colours.GrayText);
    await focus(page, previous);
    await expect(previous).toHaveCSS("outline-width", "2px");
    await expect(previous).not.toHaveCSS("outline-color", colours.Canvas);
    await expect(previous).toHaveCSS("color", colours.GrayText);
    await previous.blur();
  }
});

const LOOK = ["opacity", "color", "cursor"];
const lookOf = (of: Locator) => of.evaluate((el, props) => Object.fromEntries(props.map((name) => [name, getComputedStyle(el).getPropertyValue(name)])), LOOK);

for (const scheme of ["light", "dark"] as const) {
  test(`without forced colours, ${scheme}: a disabled tab looks as a disabled segment does`, async ({ page }) => {
    await draw(page, "off", scheme, "none");
    for (const row of ["horizontal", "vertical", "group"]) {
      const tabs = page.locator(`[data-row=${row}]`).getByRole("tab");
      const segment = page.locator(`[data-row=${row}]`).getByRole("group").getByRole("button");
      const faded = await lookOf(segment.nth(3));
      expect(faded.opacity, row).toBe("0.6");
      expect(faded.cursor, row).toBe("not-allowed");
      // The disabled one, and the one that is chosen and disabled: both look as the segment does.
      for (const one of [tabs.nth(3), tabs.nth(2), segment.nth(2)]) {
        expect(await lookOf(one), row).toEqual(faded);
        await one.hover({ force: true });
        expect(await lookOf(one), `${row}: under the pointer`).toEqual(faded);
        await page.mouse.move(0, 0);
      }
      // The chosen one keeps its line.
      await expect(tabs.nth(2), row).not.toHaveCSS("border-bottom-color", "rgba(0, 0, 0, 0)");
      await expect(tabs.nth(3), row).toHaveCSS("border-bottom-color", "rgba(0, 0, 0, 0)");
      if (row !== "group") await expect(tabs.nth(1), row).toHaveCSS("opacity", "1");
    }
  });
}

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

    // What is disabled: its words and all that is inside it in the system's grey, an edge inside too.
    const off = box(page, "forced-off");
    for (const part of [off, off.locator("span").first(), off.locator("span").last()]) await expect(part).toHaveCSS("color", colours.GrayText);
    await expect(off.locator("span").last()).toHaveCSS("border-top-color", colours.GrayText);
    // And an edge of its own.
    await expect(box(page, "forced-off-edge")).toHaveCSS("border-top-color", colours.GrayText);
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
