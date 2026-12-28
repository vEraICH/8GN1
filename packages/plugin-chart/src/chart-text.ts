import * as React from "react";
import { useClientLayoutEffect } from "./use-client-layout-effect";

/** What a drawing must know about the place it stands in. */
export interface Box {
  width: number;
  height: number;
  /** The height of one line of the chart's small text. */
  line: number;
  rtl: boolean;
  /** How wide a text is, in the chart's small text. */
  measure: (text: string) => number;
}

let pen: CanvasRenderingContext2D | null | undefined;

function measureIn(font: string) {
  // A test's page has no canvas, and complains when it is asked for one.
  if (pen === undefined) pen = typeof CanvasRenderingContext2D === "undefined" ? null : document.createElement("canvas").getContext("2d");
  return (text: string) => {
    if (!pen) return text.length * 6;
    pen.font = font;
    // A little more than the canvas says: the page's letters stand a hundredth of their size apart.
    return pen.measureText(text).width + text.length * 0.12;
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
    const read = (again = false) => {
      if (gone) return;
      const style = getComputedStyle(element);
      const font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const { clientWidth: width, clientHeight: height } = element;
      const now = [width, height, font, style.lineHeight, style.direction].join();
      if (now === last && !again) return;
      last = now;
      setBox({ width, height, line: Number.parseFloat(style.lineHeight) || 16, rtl: style.direction === "rtl", measure: measureIn(font) });
    };
    read();
    // The page's own letters may come later than the page, and they are wider or narrower than the first ones.
    if (document.fonts?.status === "loading") void document.fonts.ready.then(() => read(true));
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
