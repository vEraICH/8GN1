import type { Locator } from "@playwright/test";

// Whether two things are drawn differently where the system forces its own colours (the design:
// docs/design/0.2.0-forced-colours.md). The words and our colours do not count. They are told apart when they differ in
// one of these, and only where a person could see it:
//   the colour behind; an edge's colour, width or style; an outline; the weight of the words; a line under them; a drawn
//   mark that one has and the other has not.
// What it does not count, so that it does not say "yes" too easily:
//   - an edge or an outline of no width, of style `none`, see-through, or in the colour of what is around it;
//   - two colours closer than a person can see, and two of ours that are forced to one;
//   - a mark with no size, hidden, see-through or in the colour behind it, and two marks of another shape: they are counted;
//   - weights closer than 200;
//   - the outline of what has the focus. That says where the keyboard is, and would tell it from anything.
// The two may still differ by where they stand, such as the line between two parts of a row, which the first has not. So
// ask for a control too: two of them that should look the same are not told apart.
// Forced colours must be on, and both must be seen: else it throws. Move the pointer away first.

/** The ways in which the two differ. Empty: a person cannot tell them apart. */
export async function differences(a: Locator, b: Locator): Promise<string[]> {
  const one = await a.evaluate(look);
  const other = await b.evaluate(look);
  const found: string[] = [];
  const far = (x: number[], y: number[]) => x.some((value, i) => Math.abs(value - y[i]!) > 40);
  if (far(one.behind, other.behind)) found.push("the colour behind");
  const lines = (x: Line, y: Line, name: string) => {
    if (!x !== !y) found.push(name);
    else if (x && y) {
      if (far(x.colour, y.colour)) found.push(`${name}'s colour`);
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

type Line = { width: number; style: string; colour: number[] } | null;

/** Run in the page: what is drawn for one element and all that is in it. */
async function look(root: Element) {
  if (!matchMedia("(forced-colors: active)").matches) throw new Error("toldApart asks with forced colours switched on.");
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
  const same = (x: number[], y: number[]) => x.every((value, i) => Math.abs(value - y[i]!) <= 40);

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
    return around.some((beside) => same(drawn, beside)) ? null : { width: parseFloat(width), style, colour: drawn };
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
        if (its.textDecorationLine.includes("underline") && rgba(its.textDecorationColor)[3]! > 0) underlined = true;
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
      if (drawn) marks++;
    }

    for (const which of ["::before", "::after"]) {
      const part = getComputedStyle(el, which);
      if (part.content === "none" || part.content === "normal" || part.display === "none" || part.visibility !== "visible") continue;
      if (/^".*\S.*"$/.test(part.content)) marks++;
      else if (parseFloat(part.width) >= 1 && parseFloat(part.height) >= 1) {
        const partFaded = faded * Number(part.opacity);
        const its = over(part.backgroundColor, fill, partFaded);
        if (!same(its, fill) || edgesOf(part, partFaded, [its, fill]).some(Boolean)) marks++;
      }
    }
  }
  return { behind: own.fill, edges, outline, words: written ? { weight, underlined } : null, marks };
}
