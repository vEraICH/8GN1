import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as ui from "../index";

/* The texts that an agent reads before its first screen say the theme's names and numbers by hand. A false one
   becomes a wrong screen in a client's project, so this holds them to the theme. */
const src = join(__dirname, "..");
const read = (path: string) => readFileSync(join(src, path), "utf8");
const css = read("styles/theme.css");
const TEXTS = { "rules.md": read("components/rules.md"), "Design.md": read("../Design.md"), "density.md": read("components/density/density.md") };

/** Tailwind's own classes that these texts write. */
const TAILWIND = ["p-1", "p-4", "gap-1", "gap-4", "w-80", "border", "rounded-full", "tabular-nums", "dark:"];
/** How direction is written, and what is not: beginnings of class names and variants, none of them a name of its own. */
const DIRECTION = ["dir=\"rtl\"", "dir=\"ltr\"", "ms-", "ps-", "start-", "text-start", "rtl:", "ltr:", ":dir()"];
/** Code in these texts that is no class and no token: options and their values, files, attributes, HTML. */
const OTHER = [
  "size", "xs", "sm", "md", "lg", "value", "comfortable", "compact", "asChild", "children", "variant", "iconOnly", "fallback", "src", "hint",
  "error", "aria-invalid", "href", "current", "nav", "percent", "warnThreshold", "scale", "default", "primary", "secondary", "outline", "ghost",
  "destructive", "ok", "warn", "danger", "success", "warning", "review", "neutral", "accent", "light", "dark", "className", "style", "html",
  "<html>", "<button>", "<Density", "value=\"compact\">", "value=\"comfortable\"", "rgb()", "data-theme", "data-theme=\"dark\"",
  "data-corners=\"sharp\"", "data-corners=\"soft\"", "data-corners", "data-nav-folded", "sharp", "soft", ":has()", "dialog", "w-[320px]",
  "bg-red-500", "false", "nested", "both", "onYourElement", "React.ReactNode", "'compact'", "\\|", "@8gn1/ui", "@8gn1/plugin-markdown",
  "src/components/rules.md", "src/components/index.md", "theme.css", ".css", "top-row.ts", "shell/in-shell-bar.ts", "shell.md", "card.md",
  "table.md", "breadcrumbs.md", "Design.md", "docs/design/0.2.0-shell.md", "@theme", "inline", "@import", "\"tailwindcss\"",
  "--brand-accent-contrast", "useToast", "capacityTone(percent", "warnThreshold?)", "\"success\"|\"warning\"|\"danger\"", "font-variant-numeric:",
  "Markdown", "var(--brand-accent)", "=", "success/warning/danger/review", "import", "{", "}", "from", "\"@8gn1/ui\"", "orientation=\"horizontal\"",
  "nav=\"top\"", "kind=\"agent\"", "quiet", "max", "value=\"compact\"", "'comfortable'", "boolean",
];

/** Every name the theme gives: its custom properties, and the classes that come from them and from its utilities. */
function given(source: string) {
  // A name set to `initial` is one that the theme takes away.
  const theme = source.replace(/--[\w-]+: initial;/g, "");
  const all = (of: RegExp) => [...theme.matchAll(of)].map((m) => m[1]!);
  const colours = all(/--color-([\w-]+):/g);
  const names = [
    ...all(/(--[\w-]+):/g),
    ...all(/@utility ([\w-]+) \{/g),
    ...colours.flatMap((c) => [c, ...["bg", "text", "border", "fill", "stroke"].map((p) => `${p}-${c}`)]),
    ...all(/--text-([a-z]+):/g).map((n) => `text-${n}`),
    ...all(/--shadow-([a-z]+):/g).map((n) => `shadow-${n}`),
    ...all(/--font-([a-z]+):/g).map((n) => `font-${n}`),
  ];
  return new Set(names);
}

/** The words written as code, outside the code blocks. `<tone>` stands for each tone. */
function written(text: string) {
  const prose = text.replace(/```[\s\S]*?```/g, "");
  const words = [...prose.matchAll(/`([^`\n]+)`/g)].flatMap((m) => m[1]!.split(/\s+/));
  return words.flatMap((w) => (w.includes("<tone>") ? ["neutral", "success", "warning", "danger", "accent"].map((t) => w.replace("<tone>", t)) : [w]));
}

function unknown(text: string, theme = css) {
  const names = given(theme);
  const known = (w: string) => names.has(w) || TAILWIND.includes(w) || DIRECTION.includes(w) || OTHER.includes(w) || w in ui || /^#[0-9A-Fa-f]{6}$|^\d+(\.\d+)?(px|%)?[;,]?$/.test(w);
  // A percent behind the root size is checked with the numbers.
  return written(text).filter((w) => !known(w.replace(/^(--root-fs):$/, "$1").replace(/[,.;]$/, "")));
}

/** What `rules.md` says in numbers, worked out from the theme. */
function sentences(theme: string) {
  const one = (of: RegExp) => {
    const found = of.exec(theme);
    if (!found) throw new Error(`not in the theme: ${of.source}`);
    return found[1]!;
  };
  const show = (n: number) => String(Math.round(n * 1000) / 1000);
  const percent = Number(one(/--root-fs:\s*([\d.]+)%;/));
  const root = (percent / 100) * 16;
  const compact = Number(one(/--density-compact: ([\d.]+)rem;/)) * root;
  const [, base, times, by] = /--density-comfortable: calc\(([\d.]+)rem \* (\d+) \/ (\d+)\);/.exec(theme)!;
  const comfortable = (Number(base) * root * Number(times)) / Number(by);
  // The page's own step, so that "a page starts comfortable" is true.
  one(/@theme \{\s*--spacing: var\((--density-comfortable)\);/);
  const both = (steps: number) => `| ${show(comfortable * steps)} | ${show(compact * steps)} |`;
  const height = (name: string) => both(Number(one(new RegExp(`@utility control-${name} \\{ height: calc\\(var\\(--spacing\\) \\* (\\d+)\\);`))));
  const textIn = (name: string) => {
    const rem = one(new RegExp(`@utility control-${name} \\{[^}]*font-size: ([\\d.]+)rem;`));
    return ["small", "body"].find((step) => one(new RegExp(`--text-${step}: ([\\d.]+)rem;`)) === rem);
  };
  const rung = (name: string) => {
    const size = Number(one(new RegExp(`--text-${name}: ([\\d.]+)rem;`))) * root;
    const [, line, of] = new RegExp(`--text-${name}--line-height: calc\\((\\d+) / ([\\d.]+)\\);`).exec(theme)!;
    return `| \`text-${name}\` | ${show(size)} on ${show((size * Number(line)) / Number(of))} |`;
  };
  const dial = Number(one(/:root \{ --corner: ([\d.]+)rem; \}/)) * root;
  const corner = (name: string, use: string) => {
    const share = Number(new RegExp(`@utility corner-${name} \\{ border-radius: (?:calc\\(var\\(--corner\\) \\* ([\\d.]+)\\)|var\\(--corner\\)); \\}`).exec(theme)![1] ?? 1);
    return `| \`corner-${name}\` | ${use} | ${show(dial * share)} |`;
  };
  const finger = one(/@utility touch-area \{[\s\S]*?height: max\(100%, (\d+)px\);/);
  return [
    `## Sizes count from ${show(root)} pixels`,
    `sets the root text size to ${show(root)} pixels, not 16.`,
    `\`--root-fs: ${show(percent)}%\``,
    // With the headings above them, so that the two columns cannot change places.
    `| Pixels | Comfortable | Compact |\n| --- | --- | --- |\n| One step: \`p-1\`, \`gap-1\` ${both(1)}`,
    `| \`p-4\`, \`gap-4\` ${both(4)}`,
    `| \`w-80\` ${both(80)}`,
    `| \`size\` | Comfortable | Compact | Text in it |\n| --- | --- | --- | --- |\n| \`xs\` ${height("xs")} ${textIn("xs")} |`,
    `| \`sm\` ${height("sm")} ${textIn("sm")} |`,
    `| \`md\`, the default ${height("md")} ${textIn("md")} |`,
    `| \`lg\` ${height("lg")} ${textIn("lg")} |`,
    `A finger needs ${finger} pixels.`,
    ...["heading", "title", "body", "small", "caption"].map(rung),
    corner("sm", "Controls, badges"),
    corner("md", "Cards, boxes, menus, messages"),
    corner("lg", "Dialogs"),
  ];
}

const missing = (theme: string) => sentences(theme).filter((s) => !TEXTS["rules.md"].includes(s));

describe("the texts an agent reads first", () => {
  it.each(Object.entries(TEXTS))("%s writes no class or token name that the theme does not give", (_, text) => {
    expect(unknown(text)).toEqual([]);
  });

  it("would say so for a name that the theme does not give, and for one that has left it", () => {
    const names = ["text-sm", "text-foreground-2", "foreground-2", "bg-surfce", "shadow-raised", "--corners", "never-compact", "corner-xl"];
    expect(unknown(names.map((n) => `\`${n}\``).join(" "))).toEqual(names);
  });

  it.each(Object.entries({ ...TEXTS, "table.md": read("components/table/table.md") }))("%s says where a table stands at a desk, in the same sentence, once", (_, text) => {
    expect(text.split("A table or a long list at a desk stands in a compact region: `<Density value=\"compact\">` around it.")).toHaveLength(2);
  });

  it("table.md writes the dot with a word as the sample does, and a screen reader does not hear the dot", () => {
    const [, box, dot] = /<span className="([^"]+)">\s*<span aria-hidden="true" className="([^"]+)" \/>/.exec(read("components/table/table.md")) ?? [];
    const sample = read("components/table/table.samples.tsx");
    expect(sample).toContain(`<span className="${box}">`);
    expect(sample).toContain(`<span aria-hidden="true" className={\`${dot?.replace("bg-danger", "${i.dot}")}\`} />`);
  });

  it("rules.md says the numbers that the theme gives", () => {
    expect(missing(css)).toEqual([]);
  });

  it("rules.md has no number beside those", () => {
    // What is left when the sentences worked out above, and the code, are taken away.
    const rest = sentences(css).reduce((text, s) => text.split(s).join(""), TEXTS["rules.md"]).replace(/`[^`\n]+`/g, "");
    expect(rest.match(/.*\d.*/g) ?? []).toEqual([]);
  });

  it.each([
    ["the root size", "--root-fs: 93.75%;", "--root-fs: 100%;"],
    ["the step", "--density-compact: 0.25rem;", "--density-compact: 0.275rem;"],
    ["the comfortable step", "calc(0.25rem * 7 / 6)", "calc(0.25rem * 8 / 6)"],
    ["a height", "@utility control-md { height: calc(var(--spacing) * 8);", "@utility control-md { height: calc(var(--spacing) * 9);"],
    ["a step of the ladder", "--text-title: 1.125rem;", "--text-title: 1.25rem;"],
    ["the corner dial", ":root { --corner: 0.5rem; }", ":root { --corner: 0.625rem; }"],
  ])("would say so when the theme changes %s", (_, from, to) => {
    expect(css).toContain(from);
    expect(missing(css.replace(from, to))).not.toEqual([]);
  });

  const old = /(?<![\w-])text-(xs|sm|base|lg|xl|[2-9]xl)(?![\w-])|foreground-2|shadow-raised|never-compact/;

  it("no component, block or shared code writes a name of the old look, nor a plug-in's", () => {
    // A class with no CSS says nothing: a part that wore one would only look wrong. Tests may name them.
    const plugins = readdirSync(join(src, "../..")).filter((d) => d.startsWith("plugin-")).map((d) => `../../${d}/src`);
    expect(plugins.length).toBeGreaterThan(1);
    const files = ["components", "blocks", "lib", ...plugins].flatMap((d) => readdirSync(join(src, d), { recursive: true, encoding: "utf8" }).filter((f) => /\.(tsx?|css|md)$/.test(f) && !/\.test\./.test(f)).map((f) => `${d}/${f}`));
    expect(files.length).toBeGreaterThan(80);
    expect(files.filter((f) => old.test(read(f)))).toEqual([]);
  });

  it("no instruction file writes a name of the old look", () => {
    const files = ["components", "blocks"].flatMap((d) => readdirSync(join(src, d), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".md")).map((f) => `${d}/${f}`));
    expect(files.length).toBeGreaterThan(30);
    expect([...files.map((f) => [f, read(f)]), ["Design.md", TEXTS["Design.md"]]].filter(([, text]) => old.test(text!)).map(([f]) => f)).toEqual([]);
  });
});
