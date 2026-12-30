// Colours code while the site is built. Shiki reads the code; the colours are the site's own, in site.css under
// "Coloured code", so both themes share one text. Imported by colour.ts for the build alone: a visitor never
// downloads it.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createHighlighterCoreSync } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import css from "shiki/langs/css.mjs";
import html from "shiki/langs/html.mjs";
import shell from "shiki/langs/shellscript.mjs";
import tsx from "shiki/langs/tsx.mjs";
import { AwayMark } from "./away";
import { escape } from "./escape";
import Markdown from "./markdown";

/** What a piece of code can be, by the names that Shiki's grammars give it. The letter is its class. A later line wins. */
const KINDS: [letter: string, scopes: string[]][] = [
  ["k", ["keyword.control", "keyword.operator.new", "keyword.operator.expression", "storage", "keyword.control.at-rule", "punctuation.definition.keyword"]],
  ["f", ["entity.name.function", "support.function", "entity.name.command"]],
  ["t", ["entity.name.tag", "support.class.component", "entity.name.type"]],
  ["a", ["entity.other.attribute-name", "support.type.property-name", "variable.css", "variable.argument.css"]],
  ["n", ["constant.numeric", "constant.language", "constant.other.color", "keyword.other.unit", "punctuation.definition.constant"]],
  ["s", ["string", "punctuation.definition.string"]],
  ["", ["string.unquoted.argument", "punctuation.definition.template-expression", "meta.template.expression"]],
  ["c", ["comment", "punctuation.definition.comment"]],
];
// The theme's colours are only numbers here, one for each kind.
const mark = (i: number) => `#0000${(i + 16).toString(16).padStart(2, "0")}`;
const PLAIN = "#ffffff";
const theme = {
  name: "kinds",
  type: "light" as const,
  colors: { "editor.foreground": PLAIN, "editor.background": "#000000" },
  settings: [{ settings: { foreground: PLAIN, background: "#000000" } }, ...KINDS.map(([letter, scope], i) => ({ scope, settings: { foreground: letter ? mark(i) : PLAIN } }))],
};

const shiki = createHighlighterCoreSync({ themes: [theme], langs: [tsx, css, shell, html], engine: createJavaScriptRegexEngine() });

const LANGS: Record<string, string> = { tsx: "tsx", ts: "tsx", js: "tsx", jsx: "tsx", css: "css", html: "html", sh: "shellscript", bash: "shellscript" };

/** The code as HTML: each piece that has a kind in a span of its class. In a language not listed above, only escaped. */
export function colour(code: string, lang: string): string {
  const known = LANGS[lang];
  if (!known) return escape(code);
  const letters = new Map(KINDS.map(([letter], i) => [mark(i), letter]));
  return shiki
    .codeToTokensBase(code, { lang: known, theme: "kinds" })
    .map((line) => {
      const pieces: { letter: string; text: string }[] = [];
      for (const token of line) {
        const letter = letters.get((token.color ?? PLAIN).toLowerCase()) ?? "";
        const last = pieces.at(-1);
        // A space has no colour, so it joins what stands before it.
        if (last && (last.letter === letter || !token.content.trim())) last.text += token.content;
        else pieces.push({ letter, text: token.content });
      }
      return pieces.map(({ letter, text }) => (letter ? `<span class="x-c-${letter}">${escape(text)}</span>` : escape(text))).join("");
    })
    .join("\n");
}

const unescape = (html: string) => html.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, "&");

const away = renderToStaticMarkup(createElement(AwayMark));

/** Words in Markdown as HTML, with every block of code in them that names its language in colour, and the mark on
    every link that leaves the site. */
export function words(text: string): string {
  return renderToStaticMarkup(createElement(Markdown, null, text))
    .replace(/(<a [^>]*href="https?:\/\/(?!8gn1\.dev)[^>]*>.*?)(?=<\/a>)/gs, `$1${away}`)
    .replace(/(<code class="[^"]*\blanguage-(\w+)[^"]*">)([^<]*)(?=<\/code><\/pre>)/g, (_, open: string, lang: string, code: string) => open + colour(unescape(code), lang));
}
