import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import type { What } from "./forced-lists.page";
import { expectFonts } from "./ready";
import { differences } from "./told-apart";

// Forced colours in the lists, in what is still coming, in fields that are not valid and in the charts (#603).
const drawn = `/@fs${join(import.meta.dirname, "forced-lists.page.tsx")}`;
type Scheme = "light" | "dark";

/** The page's own theme and the system's palette, which need not agree: a dark contrast theme on a light page. */
const SCHEMES = [
  ["light", "light"],
  ["dark", "dark"],
  ["light", "dark"],
  ["dark", "light"],
] as const;

async function draw(page: Page, what: What, theme: Scheme = "light", scheme: Scheme = theme, forced: "active" | "none" = "active") {
  test.skip(forced === "active" && page.context().browser()!.browserType().name() === "webkit", "Safari has no forced colours.");
  await page.emulateMedia({ forcedColors: forced, colorScheme: scheme, reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(
    async ([from, what, theme]) => {
      document.documentElement.dataset.theme = theme;
      ((await import(from)) as typeof import("./forced-lists.page")).draw(what);
    },
    [drawn, what, theme] as const,
  );
  await expect(page.locator(".bg-background").first()).toBeVisible();
  // A colour that is still on its way would be read as the one before.
  await page.addStyleTag({ content: "* { transition: none !important }" });
  await expectFonts(page);
}

const system = (page: Page) =>
  page.evaluate(() => {
    const colours = ["CanvasText", "Highlight", "HighlightText", "GrayText"].map((name) => {
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.cssText = `forced-color-adjust: none; color: ${name}`;
      const colour = getComputedStyle(probe).color;
      probe.remove();
      return [name, colour];
    });
    return Object.fromEntries(colours) as Record<"CanvasText" | "Highlight" | "HighlightText" | "GrayText", string>;
  });

/** The panel comes with a short movement, and what is half there is not asked about. */
const opened = (page: Page) => expect(page.locator("[data-8gn1-combobox-content]")).toHaveCSS("opacity", "1");

/** Part by part: an engine writes the parts of an outline together in an order of its own. */
async function outlined(of: Locator, colour: string, width = "2px", style = "solid") {
  await expect(of).toHaveCSS("outline-color", colour);
  await expect(of).toHaveCSS("outline-width", width);
  await expect(of).toHaveCSS("outline-style", style);
}

const rtl = (page: Page) => page.evaluate(() => (document.documentElement.dir = "rtl"));

/** Focus as the keyboard gives it. */
async function focus(page: Page, on: Locator) {
  await page.keyboard.press("Shift");
  await on.focus();
  await expect(on).toBeFocused();
}

const NO_FILL = /, 0\)$/;

for (const [theme, scheme] of SCHEMES) {
  const under = `forced colours, ${theme} page, ${scheme} palette`;

  test(`${under}: a switch that is pressed and aria-disabled looks disabled and keeps its edge`, async ({ page }) => {
    await draw(page, "off", theme, scheme);
    const colours = await system(page);
    const [locked, plain, usable, busy] = [0, 1, 2, 3].map((i) => page.locator("[data-row=switch] button").nth(i)) as [Locator, Locator, Locator, Locator];
    for (const over of [false, true]) {
      if (over) await locked.hover({ force: true });
      await expect(locked).toHaveCSS("color", colours.GrayText);
      await expect(locked).toHaveCSS("opacity", "1");
      await expect(locked).toHaveCSS("background-color", NO_FILL);
      await outlined(locked, colours.GrayText);
      await expect(locked).toHaveCSS("outline-offset", "-2px");
    }
    await page.mouse.move(0, 0);
    expect(await differences(locked, plain), "against one that is not pressed").toContain("the outline");
    expect(await differences(locked, usable), "against one that can be used").toContain("the colour behind");
    // A button that loads is busy and not switched off.
    await expect(busy).toHaveCSS("background-color", colours.Highlight);
  });

  test(`${under}: chosen, the keyboard and aria-disabled at once: all three are seen`, async ({ page }) => {
    await draw(page, "off", theme, scheme);
    const colours = await system(page);
    const switches = page.locator("[data-row=switch] button");
    const parts = page.locator("[data-row=classes] > div");
    for (const [locked, plain, inside] of [[switches.nth(0), switches.nth(1), false], [parts.nth(0), undefined, true]] as const) {
      const before = await locked.screenshot();
      await focus(page, locked);
      await expect(locked).toHaveCSS("color", colours.GrayText);
      await expect(locked).toHaveCSS("background-color", NO_FILL);
      // The ring is in the text's colour, outside, or with the ring inside, within the edge.
      await outlined(locked, colours.CanvasText);
      await expect(locked).toHaveCSS("outline-offset", inside ? "-4px" : "1px");
      await expect(locked).toHaveCSS("box-shadow", `${colours.GrayText} 0px 0px 0px 2px inset`);
      // Nothing here is replaced by the browser, so no colour of ours may be left, on its border or inside it.
      await expect(locked).toHaveCSS("border-top-color", colours.GrayText);
      if (inside) await expect(locked.locator("span")).toHaveCSS("background-color", NO_FILL);
      // The edge is still drawn: without it the picture is another.
      const ringed = await locked.screenshot();
      const style = await page.addStyleTag({ content: "[aria-disabled] { box-shadow: none !important }" });
      expect((await locked.screenshot()).equals(ringed), "the edge").toBe(false);
      await style.evaluate((el) => (el as Element).remove());
      await locked.blur();
      expect((await locked.screenshot()).equals(before), "as before").toBe(true);
      if (plain) {
        await focus(page, plain);
        await expect(plain).not.toHaveCSS("box-shadow", /inset/);
        await plain.blur();
      }
    }
    const [off, on, busy, notBusy] = [parts.nth(0), parts.nth(1), parts.nth(2), parts.nth(3)];
    await expect(notBusy, 'aria-busy="false"').toHaveCSS("background-color", NO_FILL);
    await expect(off.locator("span")).toHaveCSS("color", colours.GrayText);
    for (const kept of [on, busy]) {
      await focus(page, kept);
      await expect(kept).toHaveCSS("background-color", colours.Highlight);
      await expect(kept).toHaveCSS("outline-color", colours.HighlightText);
      await expect(kept).toHaveCSS("outline-offset", "-3px");
      await kept.blur();
    }
  });

  test(`${under}: the keyboard's item and the chosen ones are told apart in a Combobox`, async ({ page }) => {
    await draw(page, "lists", theme, scheme);
    const colours = await system(page);
    for (const dir of ["ltr", "rtl"]) {
      if (dir === "rtl") await rtl(page);
      const input = page.getByRole("combobox");
      await focus(page, input);
      await page.keyboard.press("ArrowDown");
      const [apple, banana, cherry, date, elder] = FRUIT.map((name) => page.getByRole("option", { name })) as [Locator, Locator, Locator, Locator, Locator];
      // With several to choose, it opens at the first.
      await page.keyboard.press("ArrowDown");
      await expect(cherry).toHaveAttribute("data-highlighted", "");
      await opened(page);
      // Chosen with the keyboard on it, beside one that is neither.
      expect(await differences(cherry, apple), dir).toContain("the colour behind");
      await page.keyboard.press("ArrowDown");
      await expect(elder).toHaveAttribute("data-highlighted", "");
      // Chosen beside the one that only has the keyboard: the fill and the tick.
      expect((await differences(cherry, elder)).sort(), dir).toEqual(["a drawn mark", "the colour behind"]);
      expect(await differences(elder, apple), dir).toContain("the colour behind");
      expect(await differences(cherry, apple), dir).toEqual(["a drawn mark"]);
      // Chosen and disabled, against chosen, against disabled and against neither.
      for (const other of [cherry, banana, apple]) expect(await differences(date, other), dir).toContain("the outline");
      await expect(date).toHaveCSS("outline-color", colours.GrayText);
      for (const off of [banana, date]) {
        await expect(off).toHaveCSS("color", colours.GrayText);
        await expect(off).toHaveCSS("opacity", "1");
        await off.hover({ force: true });
        await expect(off).toHaveCSS("background-color", NO_FILL);
        await expect(off).toHaveCSS("color", colours.GrayText);
      }
      // The pointer and the keyboard move one mark.
      await apple.hover();
      await expect(apple).toHaveCSS("background-color", colours.Highlight);
      await expect(elder).toHaveCSS("background-color", NO_FILL);
      await page.mouse.move(0, 0);
      await page.keyboard.press("Escape");
      await input.blur();
    }
  });

  test(`${under}: the keyboard's person is told apart in a PeoplePicker`, async ({ page }) => {
    await draw(page, "people", theme, scheme);
    const colours = await system(page);
    await focus(page, page.getByRole("combobox"));
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    const [ada, bo, cy] = ["Ada", "Bo", "Cy"].map((name) => page.getByRole("option", { name })) as [Locator, Locator, Locator];
    await expect(cy).toHaveAttribute("data-highlighted", "");
    await opened(page);
    expect(await differences(cy, ada)).toContain("the colour behind");
    expect(await differences(bo, ada)).toEqual(["a drawn mark"]);
    // The small words after the name are in the pair too.
    await expect(cy.getByText("Cook")).toHaveCSS("color", colours.HighlightText);
  });

  for (const mode of ["Rich", "Markdown"]) {
    test(`${under}: the block the keyboard is on is told apart in the slash list, in ${mode}`, async ({ page }) => {
      await draw(page, "editor", theme, scheme);
      const colours = await system(page);
      await expect(page.locator(".ProseMirror")).toBeVisible();
      if (mode === "Markdown") await page.getByRole("button", { name: "Markdown (MD)", exact: true }).click();
      await (mode === "Markdown" ? page.locator("textarea") : page.locator(".ProseMirror")).click();
      await page.keyboard.type("/");
      const options = page.getByRole("listbox", { name: "Insert a block" }).getByRole("option");
      await page.keyboard.press("ArrowDown");
      await expect(options.nth(1)).toHaveAttribute("aria-selected", "true");
      await page.mouse.move(0, 0);
      expect(await differences(options.nth(1), options.nth(2))).toContain("the colour behind");
      expect(await differences(options.nth(0), options.nth(2))).not.toContain("the colour behind");
      for (const word of await options.nth(1).locator("span, code").all()) await expect(word).toHaveCSS("color", colours.HighlightText);
    });
  }

  test(`${under}: a field that is not valid has a thicker edge, with and without the keyboard, and disabled`, async ({ page }) => {
    await draw(page, "fields", theme, scheme);
    const colours = await system(page);
    const fields = ["input", "textarea", "select", "number", "date", "inlineDate", "combobox", "chips", "people"];
    // What draws the field's edge, and what takes the focus.
    const edged: Record<string, string> = { date: "[data-8gn1-date-field]", inlineDate: "[data-8gn1-date-field]", chips: "[data-says] > div" };
    for (const dir of ["ltr", "rtl"]) {
      if (dir === "rtl") await rtl(page);
      for (const name of fields) {
        const of = (says: string) => page.locator(`[data-field=${name}] [data-says=${says}]`).locator(edged[name]?.replace("[data-says] > ", ":scope > ") ?? "input, textarea, select").first();
        const [valid, again, wrong, off, wrongOff] = ["valid", "again", "wrong", "off", "wrongOff"].map(of) as [Locator, Locator, Locator, Locator, Locator];
        const when = `${name} ${dir}`;
        // Read as text it has no edge at all until it is wrong.
        const thicker = (side: string) => (name === "inlineDate" ? `the ${side} edge` : `the ${side} edge's width`);
        expect(await differences(wrong, valid), when).toContain(thicker("top"));
        expect(await differences(wrong, valid), when).toContain(thicker("left"));
        expect(await differences(again, valid), when).toEqual([]);
        for (const one of [wrong, valid]) {
          await focus(page, name.includes("Date") || name === "date" || name === "chips" ? one.locator("input") : one);
          if (one === wrong) await expect(one, when).toHaveCSS("border-top-width", "2px");
          await expect(one, when).toHaveCSS("outline-style", "solid");
          if (one === wrong) expect(await differences(one, again), when).toContain(thicker("top"));
          else expect(await differences(one, again), when).not.toContain("the top edge's width");
          await page.keyboard.press("Escape");
          await (name.includes("Date") || name === "date" || name === "chips" ? one.locator("input") : one).blur();
        }
        // A DateField cannot be disabled.
        if (name === "date" || name === "inlineDate") continue;
        expect(await differences(wrongOff, off), when).toContain("the top edge's width");
        await expect(wrongOff, when).toHaveCSS("border-top-color", colours.GrayText);
        for (const one of [off, wrongOff]) await expect(one, when).toHaveCSS("opacity", "1");
        for (const one of [off, wrongOff]) {
          const words = name === "chips" ? one.locator("[data-8gn1-badge]") : one;
          await expect(words, when).toHaveCSS("color", colours.GrayText);
        }
        // The same height, so nothing under it moves. A Textarea is as high as its lines and its two edges.
        if (name !== "textarea") expect((await wrong.boundingBox())!.height, when).toBeCloseTo((await valid.boundingBox())!.height, 1);
      }
    }
  });

  test(`${under}: the mark the keyboard is on in a chart is outlined in the text's colour`, async ({ page }) => {
    await draw(page, "charts", theme, scheme);
    const colours = await system(page);
    for (const [name, mark] of [["Bars", "rect"], ["Lines", "circle"]] as const) {
      const chart = page.getByRole("application", { name });
      await focus(page, chart);
      await expect(chart.locator(`${mark}[data-now]`)).toHaveCSS("stroke", colours.CanvasText);
      await chart.blur();
    }
  });
}

const FRUIT = ["Apple", "Banana", "Cherry", "Date", "Elder"];

test("forced colours: a field that is not valid keeps its height where the chosen ones take several lines", async ({ page }) => {
  await draw(page, "lines");
  for (const size of ["xs", "sm", "md", "lg"]) {
    const frames = page.locator(`[data-size=${size}] [data-8gn1-combobox-input]`).locator("..");
    const [valid, wrong] = [frames.first(), frames.last()];
    const rows = await valid.locator("[data-chip]").evaluateAll((chips) => new Set(chips.map((chip) => chip.getBoundingClientRect().top)).size);
    expect(rows, size).toBeGreaterThan(2);
    await expect(wrong).toHaveCSS("border-top-width", "2px");
    expect((await wrong.boundingBox())!.height, size).toBeCloseTo((await valid.boundingBox())!.height, 1);
  }
});

test("forced colours: a chip has an edge, the keyboard's chip is told apart, and a disabled field's chips are grey", async ({ page }) => {
  await draw(page, "chips");
  const colours = await system(page);
  const [on, off] = [page.locator("[data-row=on]"), page.locator("[data-row=disabled]")];
  const chips = on.locator("[data-8gn1-badge]");
  expect(await differences(chips.first(), page.locator("[data-words]"))).toContain("the top edge");
  await focus(page, on.getByRole("combobox"));
  await page.keyboard.press("ArrowLeft");
  await expect(on.getByRole("button", { name: "Remove Cherry" })).toBeFocused();
  expect(await differences(chips.nth(1), chips.nth(0))).toEqual(["the outline"]);
  // In a disabled field there is no button to remove with, and all of it is grey and not faded.
  await expect(off.getByRole("button")).toHaveCount(0);
  await expect(off.locator("[data-chip] [role=button]").first()).toBeHidden();
  for (const chip of await off.locator("[data-8gn1-badge]").all()) {
    await expect(chip).toHaveCSS("color", colours.GrayText);
    await expect(chip).toHaveCSS("border-top-color", colours.GrayText);
  }
  await expect(off.locator("[data-8gn1-combobox-input]").locator("..")).toHaveCSS("opacity", "1");
});

test("forced colours: what is still coming has a dashed outline, also with less motion", async ({ page }) => {
  for (const [theme, scheme] of SCHEMES) {
    await draw(page, "waiting", theme, scheme);
    const colours = await system(page);
    const [block, round] = [page.locator("[data-8gn1-skeleton]").first(), page.locator("[data-8gn1-skeleton]").last()];
    expect(await differences(block, page.locator("[data-empty]"))).toEqual(["the outline"]);
    for (const one of [block, round]) {
      await outlined(one, colours.GrayText, "1px", "dashed");
      // The pulse runs once and ends: what stays is not faded.
      await expect(one).toHaveCSS("opacity", "1");
    }
  }
});

test("without forced colours: none of this changes a field, a skeleton, a list or a switch", async ({ page }) => {
  await draw(page, "fields", "light", "light", "none");
  const wrong = page.locator("[data-field=input] [data-says=wrong] input");
  await expect(wrong).toHaveCSS("border-top-width", "1px");
  await expect(page.locator("[data-field=input] [data-says=off] input")).toHaveCSS("opacity", "0.5");
  await expect(page.locator("[data-field=chips] [data-says=off] > div")).toHaveCSS("opacity", "0.5");
  await draw(page, "waiting", "light", "light", "none");
  await expect(page.locator("[data-8gn1-skeleton]").first()).toHaveCSS("outline-style", "none");
  await draw(page, "off", "light", "light", "none");
  const locked = page.locator("[data-row=switch] button").first();
  await expect(locked).toHaveCSS("outline-style", "none");
  await focus(page, locked);
  await expect(locked).toHaveCSS("box-shadow", "none");
  // The ring stands off the part, as every ring does (#724).
  await expect(locked).toHaveCSS("outline-offset", "2px");
});
