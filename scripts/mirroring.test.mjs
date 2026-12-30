// One way to mirror a drawing (docs/design/0.2.0-foundations.md, part 7). Our code asks the theme's number, `--mirror`:
// by the class `mirrored`, or by a value worked out with it. It never asks with `:dir()`, nor with Tailwind's `rtl:` and
// `ltr:`. Those two hold anywhere under an element of that direction, also in a part written the other way, and a
// client's build may write `:dir()` as a list of languages, after which `dir="rtl"` alone does nothing.
// Read are the sources in packages/*/src, without the tests. Only what a browser or Tailwind reads counts: the strings of
// the code, and a stylesheet without its comments. So a comment may say these words.
// Run: pnpm test:tools
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { test } from "node:test";
import { parse } from "@typescript-eslint/parser";

const root = join(import.meta.dirname, "..");
// `[dir=rtl]` in a selector asks what `rtl:` asks. The one that finds the nearest `dir`, `[dir]`, says no direction.
const FORBIDDEN = /:dir\(|(?<![A-Za-z0-9_])(?:rtl|ltr):(?!\s)|@variant\s+(?:rtl|ltr)\b|\[dir[*^$~|]?=/i;
/** The rules of the theme that give the number. Nothing else stands in them. */
const GIVES = /(?<=^|[;}])[^{};]*\{\s*--mirror:[^;{}]*;?\s*\}/g;
const blank = (text) => text.replace(/[^\n]/g, " ");

/** The strings of a module, each with its line. */
function strings(code, jsx) {
  const found = [];
  const visit = (node) => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node || typeof node !== "object") return;
    const text = node.type === "Literal" && typeof node.value === "string" ? node.value : node.type === "TemplateElement" ? node.value.raw : null;
    if (text !== null) found.push([node.loc.start.line, text]);
    for (const [key, value] of Object.entries(node)) if (key !== "parent" && typeof value === "object") visit(value);
  };
  visit(parse(code, { jsx, loc: true }));
  return found;
}

/** The lines of a file that ask for a direction in a way we do not. */
function asks(name, code) {
  const read = name.endsWith(".css")
    ? code.replace(/\/\*[\s\S]*?\*\//g, blank).replace(GIVES, blank).split("\n").map((text, i) => [i + 1, text])
    : strings(code, name.endsWith(".tsx"));
  return read.filter(([, text]) => FORBIDDEN.test(text)).map(([line]) => line);
}

const sources = () =>
  readdirSync(join(root, "packages"), { withFileTypes: true })
    .filter((folder) => folder.isDirectory())
    .flatMap((folder) => {
      const src = join(root, "packages", folder.name, "src");
      return readdirSync(src, { recursive: true }).map((file) => join(src, String(file)));
    })
    .filter((file) => /\.(tsx?|css)$/.test(file) && !/\.test\.tsx?$/.test(file));

test("the check finds each way of asking that we do not use", () => {
  for (const [name, code] of [
    ["a.tsx", '<svg className="size-4 rtl:-scale-x-100" />'],
    ["a.tsx", 'const a = "max-sm:ltr:[--away:100%]";'],
    ["a.tsx", 'const a = "not-rtl:hidden";'],
    ["a.tsx", 'const a = "[li:dir(rtl)_&]:-scale-x-100";'],
    ["a.tsx", "const a = `rtl:${turn}`;"],
    ["a.tsx", 'const a = "[[dir=rtl]_&]:-scale-x-100";'],
    ["a.css", ".a:dir(rtl) { scale: -1 1; }"],
    ["a.css", '[dir="rtl"] .a { scale: -1 1; }'],
    ["a.css", '[dir="rtl"] { --mirror: -1; scale: -1 1; }'],
    ["a.css", ".a { @apply ltr:ml-2; }"],
    ["a.css", ".a { @variant rtl { scale: -1 1; } }"],
  ])
    assert.deepEqual(asks(name, code), [1], code);
});

test("the check passes a comment, a key of an object and a plain `dir`", () => {
  for (const [name, code] of [
    ["a.ts", "// Not `rtl:`, and not `:dir(rtl)`.\nconst a = { rtl: true, ltr: false };"],
    ["a.tsx", '/* rtl:-scale-x-100 */\nconst a = <bdi dir="ltr" className="mirrored" />;'],
    ["a.ts", 'const a = el.closest("[dir]")?.getAttribute("dir") === "rtl";'],
    ["a.css", '/* Not :dir(rtl). */\n[dir="rtl" i] { --mirror: -1; }'],
  ])
    assert.deepEqual(asks(name, code), [], code);
});

test("our sources ask for a direction only by the theme's number", () => {
  const files = sources();
  // A wrong folder would read nothing, and find nothing.
  assert.ok(files.some((file) => file.endsWith("theme.css")) && files.some((file) => file.endsWith(join("shell", "shell.tsx"))));
  assert.ok(files.some((file) => file.includes(join("plugin-markdown", "src"))));
  const found = files.flatMap((file) => asks(file, readFileSync(file, "utf8")).map((line) => `${relative(root, file)}:${line}`));
  assert.deepEqual(found, [], 'Use the class "mirrored", or work the value out with var(--mirror).');
});
