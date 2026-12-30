import type { Locator } from "@playwright/test";

// Whether two things are drawn differently where the system forces its own colours (the design:
// docs/design/0.2.0-forced-colours.md). The words and our colours do not count. They are told apart when they differ in
// one of these, and only where a person could see it:
//   the colour behind; an edge's width or style; an outline; the weight of the words; a line under them; a drawn mark
//   that one has and the other has not.
// Not by an edge's colour alone, nor by an outline's: two of the system's colours can be as close as 1.4 to 1 in a
// person's palette.
// What it does not count, so that it does not say "yes" too easily:
//   - an edge or an outline of no width, of style `none`, see-through, in the colour of what is around it, or cut off;
//   - two colours with a contrast under 1.5, and two of ours that are forced to one. The system's own colours can be that
//     close: in Chromium an edge in `Highlight` looks like one in `CanvasText` (1.4). WCAG asks for 3, but Firefox's
//     stand-in for `Highlight` has 2.9 on its page, and 1.7 on a disabled part. So this says "seen", not "seen well".
//   - a mark with no size, hidden, cut off, covered, see-through or in the colour behind it;
//   - weights closer than 200;
//   - the outline of what has the focus. That says where the keyboard is, and would tell it from anything.
// Marks are counted and not compared: two of another shape, size or place are not told apart here, and neither is a tick in
// the browser's own checkbox. Who says something by a shape alone, as a tone's icon does, compares the pictures of the two.
// The two may still differ by where they stand, such as the line between two parts of a row, which the first has not. So
// ask for a control too: two of them that should look the same are not told apart.
// Forced colours must be on, and both must be seen: else it throws. Move the pointer away first. In Chromium a picture of
// the whole page, or of something taller than the window, switches them off while the media query still says yes: it
// throws then too. Ask before such a picture.

/** The ways in which the two differ. Empty: a person cannot tell them apart. */
export async function differences(a: Locator, b: Locator): Promise<string[]> {
  const one = await painted(a);
  const other = await painted(b);
  const found: string[] = [];
  const far = (x: number[], y: number[]) => contrast(x, y) >= 1.5;
  if (far(one.behind, other.behind)) found.push("the colour behind");
  const lines = (x: Line, y: Line, name: string) => {
    if (!x !== !y) found.push(name);
    else if (x && y) {
      if (Math.abs(x.width - y.width) >= 1) found.push(`${name}'s width`);
      if (x.style !== y.style) found.push(`${name}'s style`);
    }
  };
  ["top", "right", "bottom", "left"].forEach((side, i) => lines(one.edges[i]!, other.edges[i]!, `the ${side} edge`));
  lines(one.outline, other.outline, "the outline");
  if (one.words && other.words) {
    if (Math.abs(one.words.weight - other.words.weight) >= 200) found.push("the weight of the words");
    if (one.words.underlined !== other.words.underlined) found.push("a line under the words");
  }
  if (one.marks !== other.marks) found.push("a drawn mark");
  return found;
}

export const toldApart = async (a: Locator, b: Locator) => (await differences(a, b)).length > 0;

type Line = { width: number; style: string } | null;

/** WCAG's contrast between two colours: 1 for the same, 21 for black and white. */
function contrast(x: number[], y: number[]) {
  const light = (colour: number[]) => {
    const [r, g, b] = colour.map((value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! + 0.05;
  };
  return Math.max(light(x), light(y)) / Math.min(light(x), light(y));
}

/** What the styles say is drawn, without what the picture does not show: cut off, covered, or a drawing with nothing in it. */
async function painted(of: Locator) {
  const { asked, ...said } = await of.evaluate(look, contrast.toString());
  // What does not show stays away: of two marks on one place, the one on top counts.
  let gone = "/* */";
  try {
    for (const { what, base, without } of asked) {
      if (await shows(of, gone + base, without)) continue;
      gone += without;
      if (what === "the outline") said.outline = null;
      else said.marks--;
    }
  } finally {
    await of.evaluate((root) => [root, ...root.querySelectorAll("*")].forEach((el) => el.removeAttribute("data-told")));
  }
  return said;
}

/** Whether the picture of it changes when these styles take something away. */
async function shows(of: Locator, base: string, without: string) {
  const page = of.page();
  await of.scrollIntoViewIfNeeded();
  const clip = await of.evaluate((root) => {
    // With what stands out of it, as far as the window goes.
    const boxes = [root, ...root.querySelectorAll("*")].map((el) => el.getBoundingClientRect());
    const [x, y] = [Math.max(0, Math.min(...boxes.map((box) => box.left)) - 8), Math.max(0, Math.min(...boxes.map((box) => box.top)) - 8)];
    return { x, y, width: Math.min(innerWidth, Math.max(...boxes.map((box) => box.right)) + 8) - x, height: Math.min(innerHeight, Math.max(...boxes.map((box) => box.bottom)) + 8) - y };
  });
  const picture = async (content: string) => {
    const style = await page.addStyleTag({ content });
    const shot = await page.screenshot({ clip, animations: "disabled" });
    await style.evaluate((el) => (el as Element).remove());
    return shot;
  };
  return !(await picture(base)).equals(await picture(base + without));
}

/** Run in the page: what is drawn for one element and all that is in it. */
async function look(root: Element, contrastCode: string) {
  const contrast = new Function(`return ${contrastCode}`)() as (x: number[], y: number[]) => number;
  const ours = document.body.appendChild(document.createElement("i"));
  ours.style.cssText = "color:rgb(1,2,3);background-color:rgb(1,2,3)";
  const forced = getComputedStyle(ours).backgroundColor !== "rgb(1, 2, 3)";
  ours.remove();
  if (!matchMedia("(forced-colors: active)").matches || !forced) throw new Error("toldApart asks with forced colours switched on.");
  const moving = root.getAnimations({ subtree: true }).filter((one) => one.effect!.getComputedTiming().iterations !== Infinity);
  await Promise.all(moving.map((one) => one.finished));

  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  /** Any colour a stylesheet can say, as red, green, blue and how much of what is behind it covers. */
  const rgba = (colour: string) => {
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = colour;
    pen.fillRect(0, 0, 1, 1);
    const [r, g, b, alpha] = pen.getImageData(0, 0, 1, 1).data;
    return [r!, g!, b!, alpha! / 255];
  };
  const over = (colour: string, under: number[], faded: number) => {
    const [r, g, b, alpha] = rgba(colour) as [number, number, number, number];
    return [r, g, b].map((value, i) => value * alpha * faded + under[i]! * (1 - alpha * faded));
  };
  const same = (x: number[], y: number[]) => contrast(x, y) < 1.5;

  const probe = document.body.appendChild(document.createElement("i"));
  probe.style.cssText = "forced-color-adjust:none;color:Canvas";
  const canvas = rgba(getComputedStyle(probe).color).slice(0, 3);
  probe.remove();

  /** How faded an element is, and the colour it shows behind what is in it. */
  const surface = (el: Element | null): { faded: number; fill: number[] } => {
    if (!el) return { faded: 1, fill: canvas };
    const around = surface(el.parentElement ?? ((el.getRootNode() as ShadowRoot).host || null));
    const style = getComputedStyle(el);
    const faded = around.faded * Number(style.opacity);
    return { faded, fill: over(style.backgroundColor, around.fill, faded) };
  };

  const line = (width: string, style: string, colour: string, faded: number, around: number[][]): Line => {
    if (!(parseFloat(width) > 0) || style === "none" || style === "hidden") return null;
    const drawn = over(colour, around[0]!, faded);
    // In the colour of what it lies on, or of what is beside it, it is no line: it is a part of that.
    return around.some((beside) => same(drawn, beside)) ? null : { width: parseFloat(width), style: ["dashed", "dotted"].includes(style) || (style === "double" && parseFloat(width) >= 3) ? style : "solid" };
  };
  const SIDES = ["Top", "Right", "Bottom", "Left"] as const;
  const edgesOf = (style: CSSStyleDeclaration, faded: number, around: number[][]) =>
    SIDES.map((side) => line(style[`border${side}Width`], style[`border${side}Style`], style[`border${side}Color`], faded, around));

  /** Not drawn at all, or only for a screen reader: in a box of one pixel that cuts off what is in it. */
  const unseen = (el: Element): boolean => {
    for (let at: Element | null = el; at; at = at.parentElement) {
      const style = getComputedStyle(at);
      if (style.display === "none" || Number(style.opacity) < 0.1) return true;
      const box = at.getBoundingClientRect();
      if (style.overflow !== "visible" && style.display !== "inline" && (box.width < 2 || box.height < 2)) return true;
    }
    return getComputedStyle(el).visibility !== "visible";
  };

  const box = root.getBoundingClientRect();
  if (unseen(root) || box.width < 2 || box.height < 2) throw new Error(`toldApart was asked about something that is not seen: ${root.outerHTML.slice(0, 120)}`);

  const focused = (el: Element) => el.matches(":focus-visible") || !!el.querySelector(":focus-visible");
  const own = surface(root);
  const outside = surface(root.parentElement).fill;
  const style = getComputedStyle(root);
  const edges = edgesOf(style, own.faded, [own.fill, outside]);
  const inside = parseFloat(style.outlineOffset) < 0;
  const outline = focused(root) ? null : line(style.outlineWidth, style.outlineStyle, style.outlineColor, own.faded, [inside ? own.fill : outside]);

  // What only a picture can answer: styles that take it away, over some that hide what is in it.
  const asked: { what: string; base: string; without: string }[] = [];
  const HIDE = "{visibility:hidden!important;transition:none!important}";
  const ask = (el: Element, what: string, styles: (it: string) => [without: string, base?: string]) => {
    if (!el.hasAttribute("data-told")) el.setAttribute("data-told", String(document.querySelectorAll("[data-told]").length));
    const [without, base = ""] = styles(`[data-told="${el.getAttribute("data-told")}"]`);
    asked.push({ what, base, without });
  };
  if (outline) ask(root, "the outline", (it) => [`${it}{outline:none!important}`]);

  let marks = 0;
  let weight = 0;
  let underlined = false;
  let written = false;
  for (const el of [root, ...root.querySelectorAll("*")]) {
    if (el.closest("svg") && el.tagName.toLowerCase() !== "svg") continue;
    if (unseen(el)) continue;
    const here = getComputedStyle(el);
    const { faded, fill } = surface(el);
    const size = el.getBoundingClientRect();

    if ([...el.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim())) {
      written = true;
      weight = Math.max(weight, Number(here.fontWeight));
      // A line under a parent's words runs under the child's words too.
      for (let at: Element | null = el; at; at = at.parentElement) {
        const its = getComputedStyle(at);
        // Where the system forces the line's colour, the style still names ours: only its being see-through is right there.
        const drawn = its.forcedColorAdjust === "none" ? !same(over(its.textDecorationColor, fill, faded), fill) : rgba(its.textDecorationColor)[3]! > 0;
        if (its.textDecorationLine.includes("underline") && drawn) underlined = true;
      }
    }

    // What is drawn inside it, apart from words.
    if (el !== root && size.width >= 2 && size.height >= 2) {
      const behind = surface(el.parentElement).fill;
      const drawn =
        !same(fill, behind) ||
        here.backgroundImage !== "none" ||
        edgesOf(here, faded, [fill, behind]).some(Boolean) ||
        (!focused(el) && line(here.outlineWidth, here.outlineStyle, here.outlineColor, faded, [behind]) !== null) ||
        el.tagName === "IMG" ||
        (el.tagName.toLowerCase() === "svg" &&
          [...el.querySelectorAll("path, rect, circle, ellipse, line, polyline, polygon, use, text")].some((shape) => {
            const paint = getComputedStyle(shape);
            return [paint.fill, paint.stroke].some((colour) => colour !== "none" && !same(over(colour, fill, faded), fill));
          }));
      if (drawn) {
        marks++;
        // With words of its own its style alone is asked: a picture without it would be one without the words too.
        const words = [...el.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim());
        if (el.tagName.toLowerCase() === "svg") ask(el, "a mark", (it) => [`${it},${it} *${HIDE}`]);
        else if (!words) ask(el, "a mark", (it) => [it + HIDE, `${it} *${HIDE}`]);
      }
    }

    for (const which of ["::before", "::after"]) {
      const part = getComputedStyle(el, which);
      if (part.content === "none" || part.content === "normal" || part.display === "none" || part.visibility !== "visible") continue;
      const partFaded = faded * Number(part.opacity);
      const its = over(part.backgroundColor, fill, partFaded);
      const drawn = /^".*\S.*"$/.test(part.content) || !same(its, fill) || part.backgroundImage !== "none" || edgesOf(part, partFaded, [its, fill]).some(Boolean);
      if (!drawn) continue;
      marks++;
      ask(el, "a mark", (it) => [it + which + HIDE]);
    }
  }
  return { behind: own.fill, edges, outline, words: written ? { weight, underlined } : null, marks, asked };
}
