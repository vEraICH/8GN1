// Code in colour. The colouring is done while the site is built, by colour-build.ts, and stands in the page's HTML.
// In a visitor's browser there is no highlighter: the page keeps the HTML it came with. See Coloured and Words in
// shared.tsx.
import type * as Build from "./colour-build";
import { escape } from "./escape";

/** Only while the site is built. In the browser it is undefined, and its code is not in the bundle. */
export const build: typeof Build | undefined = import.meta.env.SSR ? await import("./colour-build") : undefined;

const CSS = /(@import|:root)|("[^"]*")|(--[\w-]+|data-theme)|(#[\da-f]{3,8})\b/gi;
const LETTERS = ["k", "s", "a", "n"];

/** The few lines of CSS that the Theming page writes anew for each colour. They change in the browser, so they are
    coloured there, by their shape. */
const themeLines = (code: string) =>
  escape(code).replace(CSS, (whole, ...groups: (string | undefined)[]) => {
    const i = groups.findIndex((group, at) => at < LETTERS.length && group !== undefined);
    return `<span class="x-c-${whole === ":root" ? "a" : LETTERS[i]}">${whole}</span>`;
  });

/** Code as HTML. A long path may break after a slash: the break is not part of what is copied. */
export function codeHtml(code: string, lang?: string) {
  const html = lang === "theme" ? themeLines(code) : lang && build ? build.colour(code, lang) : escape(code);
  return html.replace(/<[^>]+>|\//g, (piece) => (piece === "/" ? "/<wbr>" : piece));
}
