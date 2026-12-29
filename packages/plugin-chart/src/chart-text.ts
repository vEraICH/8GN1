import * as React from "react";
import { useClientLayoutEffect } from "./use-client-layout-effect";

/** What a drawing must know about the place it stands in. */
export interface Box {
  width: number;
  height: number;
  /** The height of one line of the chart's small text. */
  line: number;
  rtl: boolean;
  /** How wide a text is, in the chart's small text. Never less than what is drawn, or the end of a number is lost. */
  measure: (text: string) => number;
  /** The same in the stronger weight, which a number on a bar has. */
  measureStrong: (text: string) => number;
}

let pen: CanvasRenderingContext2D | null | undefined;

/** Safari draws a text in a drawing sign by sign when it has letter spacing: words that run from right to left come
    out backwards, and letters that join come apart (#478). So a text is spaced only when all its letters are Latin, Greek
    or Cyrillic. Any other text has no letter spacing, where it is drawn and where it is measured. It is set on the
    element itself, so that it does not hang on how an app builds its styles. */
const OTHER = /[^\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Common}\p{Script=Inherited}]/u;

/** The style of a text in the drawing, after what it says. */
export const spacing = (text: string) => (OTHER.test(text) ? { letterSpacing: 0 } : undefined);

/** The plain letters, the digits, and the signs a number is written with. */
const SIGNS = [...Array.from({ length: 127 - 32 }, (_, i) => String.fromCharCode(32 + i)), "\u00a0", "\u202f", "–", "−", "…"];
const signs = new RegExp(`[${SIGNS.map((sign) => `\\u${sign.charCodeAt(0).toString(16).padStart(4, "0")}`).join("")}]`, "g");
const TIMES = 20;

/** How wide each of them is on the page. A canvas cannot say it: it has no digits of equal width, a minus sign has another
    width beside such digits, and it moves some letters closer together than a drawing does in Safari. */
function signsIn(element: HTMLElement, weight: number) {
  const line = document.createElement("div");
  line.style.cssText = "position:absolute;visibility:hidden;white-space:pre;width:max-content;font-variant-numeric:tabular-nums";
  line.style.fontWeight = String(weight);
  // Many times each, because the page answers in whole pixels.
  for (const sign of SIGNS) line.appendChild(Object.assign(document.createElement("span"), { textContent: sign.repeat(TIMES) })).style.display = "inline-block";
  element.appendChild(line);
  const widths = new Map(SIGNS.map((sign, i) => [sign, ((line.children[i] as HTMLElement).offsetWidth + 0.5) / TIMES]));
  line.remove();
  return widths;
}

/** How wide a text is when it stands in a drawing, or nothing where there is no layout. A canvas is not sure of it: where
    letters are drawn without hinting, it is a pixel or two short for Arabic, Hebrew, Thai and Devanagari (#503). */
function onPage(element: HTMLElement, weight: number, words: string) {
  const drawing = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const text = drawing.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "text"));
  if (!text.getComputedTextLength) return;
  drawing.style.cssText = "position:absolute;visibility:hidden;width:0;height:0;overflow:hidden";
  text.style.fontWeight = String(weight);
  text.style.letterSpacing = "0";
  text.textContent = words;
  element.appendChild(drawing);
  const wide = text.getComputedTextLength();
  drawing.remove();
  return wide;
}

function measureIn(element: HTMLElement, weight: number, letters: string, apart: number) {
  // A test's page has no canvas, and complains when it is asked for one.
  if (pen === undefined) pen = typeof CanvasRenderingContext2D === "undefined" ? null : document.createElement("canvas").getContext("2d");
  if (!pen) return (text: string) => text.length * 6;
  const widths = signsIn(element, weight);
  // What is left, such as Thai or Arabic, joins its letters, and is measured as it stands: each run between two signs by itself.
  const known = new Map<string, number>();
  const joined = (run: string) => {
    // Kept under the canvas' answer too: that one changes when the letters of a script come later than the page.
    const thought = pen!.measureText(run).width;
    const wide = known.get(run + thought) ?? onPage(element, weight, run);
    // Where it is not shown, such as in a closed tab, the page answers 0. It is asked again when it is shown.
    if (!wide) return thought;
    if (known.size > 5000) known.clear();
    known.set(run + thought, wide);
    return wide;
  };
  return (text: string) => {
    pen!.font = `${weight} ${letters}`;
    // Half a pixel to spare: browsers do not agree on the last one.
    let wide = 0.5;
    const space = spacing(text) ? 0 : apart;
    // A sign's width on the page has the page's letter spacing in it.
    for (const sign of text.match(signs) ?? []) wide += widths.get(sign)! - apart + space;
    for (const run of text.split(signs)) if (run) wide += joined(run) + run.length * space;
    return wide;
  };
}

/** Reads the size of an element, before the page is painted and whenever it changes. Nothing on a server: the drawing comes with the browser. */
export function useBox(ref: React.RefObject<HTMLElement | null>, on: boolean): Box | null {
  const [box, setBox] = React.useState<Box | null>(null);
  useClientLayoutEffect(() => {
    const element = ref.current;
    if (!on || !element) return;
    let gone = false;
    let last = "";
    let written = "";
    let measures: Pick<Box, "measure" | "measureStrong">;
    const read = () => {
      if (gone) return;
      const style = getComputedStyle(element);
      const letters = `${style.fontSize} ${style.fontFamily}`;
      const { clientWidth: width, clientHeight: height } = element;
      // In a place that is not shown, such as a closed tab, nothing has a width, and no letter either. It is read when it is shown.
      if (!width) return;
      const now = [width, height, letters, style.letterSpacing, style.lineHeight, style.direction].join();
      if (now === last) return;
      last = now;
      if (written !== letters + style.letterSpacing) {
        const [measure, measureStrong] = [400, 500].map((weight) => measureIn(element, weight, letters, Number.parseFloat(style.letterSpacing) || 0)) as [Box["measure"], Box["measure"]];
        measures = { measure, measureStrong };
        // The page's own letters may come later than the page, and they are wider or narrower than the first ones.
        if (document.fonts?.status === "loading") void document.fonts.ready.then(() => ((last = written = ""), read()));
      }
      written = letters + style.letterSpacing;
      setBox({ width, height, line: Number.parseFloat(style.lineHeight) || 16, rtl: style.direction === "rtl", ...measures });
    };
    read();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => read());
    observer?.observe(element);
    return () => {
      gone = true;
      observer?.disconnect();
    };
  }, [ref, on]);
  return box;
}

/** A text cut where a line may break, or where a letter ends. Thai has no spaces between words, and a letter may be several characters. */
function pieces(text: string, by: "word" | "grapheme"): string[] {
  if (typeof Intl.Segmenter === "function") return Array.from(new Intl.Segmenter(undefined, { granularity: by }).segment(text), (piece) => piece.segment);
  return by === "word" ? text.split(/(?<=\s)/) : Array.from(text);
}

/** As many of the pieces, from the start, as fit. */
function start(parts: string[], width: number, end: string, measure: Box["measure"]) {
  let text = "";
  for (const part of parts) {
    if (measure((text + part).trimEnd() + end) > width) break;
    text += part;
  }
  return text;
}

/** A name cut to one line. The end stays when it can: two places are often told apart by their last word. */
function cut(text: string, width: number, measure: Box["measure"]): string {
  const last = pieces(text, "word").at(-1)!;
  const end = last !== text && measure(`…${last}`) <= width * 0.6 ? `…${last}` : "…";
  return start(pieces(text, "grapheme"), width, end, measure).trimEnd() + end;
}

/** A name written in a width: on up to `lines` lines, and with "…" where a part is left out. */
export function fitText(text: string, width: number, lines: number, measure: Box["measure"]): string[] {
  const written: string[] = [];
  let rest = text.trim();
  while (measure(rest) > width) {
    const line = written.length + 1 < lines ? start(pieces(rest, "word"), width, "", measure) : "";
    if (!line.trim()) return [...written, cut(rest, width, measure)];
    written.push(line.trimEnd());
    rest = rest.slice(line.length).trim();
  }
  return [...written, rest];
}
