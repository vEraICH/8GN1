import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { expectFonts } from "./ready";
import { differences } from "./told-apart";

// Forced colours: a button that was told by a fill has an edge, a tone of a Toast has a drawing, and the two lines that
// were fills are drawn. And without forced colours nothing of it is there. jsdom has neither.
const drawn = `/@fs${join(import.meta.dirname, "forced-kinds.page.tsx")}`;
type Scheme = "light" | "dark";

async function draw(page: Page, what: "kinds" | "toasts" | "frame", scheme: Scheme, forced: "active" | "none" = "active") {
  test.skip(forced === "active" && page.context().browser()!.browserType().name() === "webkit", "Safari has no forced colours.");
  await page.emulateMedia({ forcedColors: forced, colorScheme: scheme, reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(
    async ([from, what, scheme]) => {
      document.documentElement.dataset.theme = scheme;
      ((await import(from)) as typeof import("./forced-kinds.page")).draw(what);
    },
    [drawn, what, scheme] as const,
  );
  await expect(page.locator({ kinds: "[data-row=badges]", toasts: "[data-tone=warn]", frame: "[data-empty]" }[what]).first()).toBeAttached();
  // A colour that is still on its way would be read as the one before.
  await page.addStyleTag({ content: "* { transition: none !important }" });
  await expectFonts(page);
}

/** The system's colours, as this page is given them. */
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

const style = (of: Locator, name: string) => of.evaluate((el, name) => getComputedStyle(el).getPropertyValue(name), name);
const wide = async (of: Locator) => (await of.boundingBox())!.width;
const EDGES = ["the top edge", "the right edge", "the bottom edge", "the left edge"];

/** Whether the picture of it changes when these styles are added: what the styles say is drawn is also seen. */
async function seen(page: Page, of: Locator, without: string) {
  const before = await of.screenshot();
  const added = await page.addStyleTag({ content: without });
  const after = await of.screenshot();
  await added.evaluate((el) => (el as Element).remove());
  return !before.equals(after);
}

for (const scheme of ["light", "dark"] as const) {
  test(`forced colours, ${scheme}: a button is told from words, and inline stays words`, async ({ page }) => {
    await draw(page, "kinds", scheme);
    for (const [variant, width] of [["primary", "2px"], ["destructive", "1px"], ["secondary", "1px"], ["outline", "1px"], ["ghost", "1px"]] as const) {
      const row = page.locator(`[data-row=${variant}]`);
      const [button, twin, words] = [row.getByRole("button").nth(0), row.getByRole("button").nth(1), row.locator("[data-words]")];
      expect(await differences(button, words), variant).toEqual(expect.arrayContaining(EDGES));
      expect(await differences(button, twin), `${variant}: two alike`).toEqual([]);
      await expect(button, variant).toHaveCSS("border-top-width", width);
    }
    const row = page.locator("[data-row=inline]");
    const [value, words] = [row.getByRole("button").first(), row.locator("[data-words]")];
    expect(await differences(value, words), "inline").toEqual([]);
    // Under the pointer and with the focus it has a frame without forced colours, and none here: the ring says enough.
    // Only the edges are asked. Firefox gives a button that has a fill of ours the system's colour for buttons.
    const edges = async () => (await differences(value, words)).filter((one) => EDGES.includes(one));
    await value.hover();
    expect(await edges(), "inline, under the pointer").toEqual([]);
    await page.mouse.move(0, 0);
    await page.keyboard.press("Shift");
    await value.focus();
    await expect(value).toHaveCSS("outline-style", "solid");
    expect(await edges(), "inline, with the focus").toEqual([]);
  });

  test(`forced colours, ${scheme}: a disabled button is grey and not faded`, async ({ page }) => {
    await draw(page, "kinds", scheme);
    const colours = await system(page);
    for (const variant of ["primary", "destructive", "secondary", "outline", "ghost", "inline"]) {
      const off = page.locator(`[data-row=${variant}] button:disabled`);
      await expect(off, variant).toHaveCSS("color", colours.GrayText);
      await expect(off, variant).toHaveCSS("opacity", "1");
      // Its edge is grey with the words. `inline` has none, and a secondary's edge is the browser's own.
      if (["primary", "destructive", "ghost"].includes(variant)) await expect(off, variant).toHaveCSS("border-top-color", colours.GrayText);
    }
  });

  for (const variant of ["ghost", "secondary", "outline"] as const) {
    test(`forced colours, ${scheme}: a ${variant} switch is told on from off, also disabled`, async ({ page }) => {
      await draw(page, "kinds", scheme);
      const colours = await system(page);
      const all = page.locator(`[data-row=switch-${variant}] button`);
      const [on, off, onDisabled, offDisabled, loading, counted] = [0, 1, 2, 3, 4, 5].map((i) => all.nth(i)) as [Locator, Locator, Locator, Locator, Locator, Locator];
      expect(await differences(on, off)).toContain("the colour behind");
      await expect(on).toHaveCSS("border-top-color", colours.Highlight);
      await expect(on).toHaveCSS("color", colours.HighlightText);
      expect(await wide(on), "as wide on as off").toBeCloseTo(await wide(off), 2); // Firefox differs in the sixth digit.
      // Chosen and disabled: no fill, grey words, and an edge of 2 pixels in grey.
      expect(await differences(onDisabled, on), "from chosen").toContain("the colour behind");
      expect(await differences(onDisabled, offDisabled), "from disabled").toContain("the outline");
      expect(await differences(onDisabled, off), "from neither").toContain("the outline");
      await expect(onDisabled).toHaveCSS("color", colours.GrayText);
      await expect(onDisabled).toHaveCSS("opacity", "1");
      await expect(onDisabled).toHaveCSS("outline-color", colours.GrayText);
      await expect(onDisabled).toHaveCSS("outline-width", "2px");
      // While it loads it is not faded and keeps its fill, and nothing in it is grey.
      await expect(loading).toHaveCSS("background-color", colours.Highlight);
      await expect(loading).toHaveCSS("opacity", "1");
      await expect(loading).toHaveCSS("color", colours.HighlightText);
      await expect(counted.locator("[data-8gn1-badge]")).toHaveCSS("border-top-color", colours.HighlightText);
    });
  }

  test(`forced colours, ${scheme}: a badge is told from words, and the head of a table from its body`, async ({ page }) => {
    await draw(page, "kinds", scheme);
    const badges = page.locator("[data-row=badges] [data-8gn1-badge]");
    const words = page.locator("[data-row=badges] [data-words]");
    for (let i = 0; i < 5; i++) expect(await differences(badges.nth(i), words), `badge ${i}`).toEqual(expect.arrayContaining(EDGES));
    // A tone is said by the words.
    expect(await differences(badges.nth(0), badges.nth(3))).toEqual([]);
    const [head, body] = [page.locator("thead"), page.locator("tbody")];
    expect(await differences(head, body)).toContain("the bottom edge");
    expect(await seen(page, page.locator("table"), "thead { border: 0 !important }"), "the line is seen").toBe(true);
  });

  test(`forced colours, ${scheme}: the four tones of a toast have four drawings`, async ({ page }) => {
    await draw(page, "toasts", scheme);
    // All of the pile stands open under the pointer. The newest, a danger, is the lowest.
    const toasts = page.locator("[data-8gn1-toast]");
    await toasts.last().hover();
    await expect(page.locator("[data-tone=default] > div")).toBeVisible();
    // The toasts stand on parts of a pixel, so the same drawing is smoothed differently in each. Every sign is drawn at
    // one spot, and those pictures are compared.
    const drawing = async (i: number) => {
      const toast = toasts.nth(i);
      const sign = toast.locator("> div > svg").first();
      await expect(sign).toBeVisible();
      expect(await toast.locator("> div").evaluate((el) => getComputedStyle(el, "::before").display), "the dot is gone").toBe("none");
      await sign.evaluate((el) => {
        const copy = el.cloneNode(true) as SVGElement;
        copy.id = "at-one-spot";
        copy.style.cssText = `position: fixed; left: 8px; top: 8px; width: ${el.clientWidth || el.getBoundingClientRect().width}px; height: ${el.getBoundingClientRect().height}px`;
        document.body.appendChild(copy);
      });
      const copy = page.locator("#at-one-spot");
      const picture = await copy.screenshot({ animations: "disabled" });
      await copy.evaluate((el) => el.remove());
      const box = (await sign.boundingBox())!;
      return { picture, size: [box.width, box.height] };
    };
    const tones = await toasts.evaluateAll((all) => all.map((el) => el.getAttribute("data-tone")));
    const drawings = [];
    for (let i = 0; i < tones.length; i++) drawings.push({ tone: tones[i]!, ...(await drawing(i)) });
    expect(drawings.map((one) => one.tone).sort()).toEqual(["danger", "danger", "default", "ok", "warn"]);
    for (const one of drawings) {
      for (const other of drawings) {
        if (one === other) continue;
        expect(one.size, "the same size").toEqual(other.size);
        // Two of one tone are the control: the same drawing gives the same picture.
        expect(one.picture.equals(other.picture), `${one.tone} and ${other.tone}`).toBe(one.tone === other.tone);
      }
    }
  });

  test(`forced colours, ${scheme}: the line between two groups of a folded navigation is drawn`, async ({ page }) => {
    test.skip(page.viewportSize()!.width < 640, "A phone has a drawer, with the groups' names in it.");
    await draw(page, "frame", scheme);
    const colours = await system(page);
    const head = page.locator("[data-8gn1-shell-nav-group] > div").nth(1);
    // `toldApart` does not count a mark under 2 pixels, so here the picture is asked itself.
    await expect(head.locator("span[aria-hidden]")).toHaveCSS("background-color", colours.CanvasText);
    expect(await seen(page, head, "[data-8gn1-shell-nav-group] span[aria-hidden] { visibility: hidden !important }"), "the line is seen").toBe(true);
    expect(await seen(page, page.locator("[data-empty]").first(), "[data-8gn1-shell-nav-group] span[aria-hidden] { visibility: hidden !important }"), "the control").toBe(false);
  });

  test(`without forced colours, ${scheme}: no edge, drawing or line of these is there`, async ({ page }) => {
    await draw(page, "kinds", scheme, "none");
    for (const variant of ["primary", "destructive", "ghost"]) await expect(page.locator(`[data-row=${variant}] button`).first(), variant).toHaveCSS("border-top-width", "0px");
    await expect(page.locator("[data-row=inline] button").first()).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
    await expect(page.locator("[data-8gn1-badge]").first()).toHaveCSS("border-top-width", "0px");
    await expect(page.locator("thead")).toHaveCSS("border-bottom-width", "0px");
    await expect(page.locator("[data-row=primary] button:disabled")).toHaveCSS("opacity", "0.5");
    await draw(page, "toasts", scheme, "none");
    const newest = page.locator("[data-8gn1-toast]").last();
    await expect(newest.locator("> div > svg").first()).toBeHidden();
    // The dot is two steps wide, as it was.
    expect(await newest.locator("> div").evaluate((el) => [getComputedStyle(el, "::before").display, getComputedStyle(el, "::before").width])).toEqual(["block", "8.75px"]);
  });
}
