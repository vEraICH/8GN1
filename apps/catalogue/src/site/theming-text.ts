// The words of the page Theming. The names of the theme and the rules about colour and size are read from
// the package's own rule book, so the page cannot say something the package does not.
import rules from "../../../../packages/ui/src/components/rules.md?raw";
import words from "./words/theming.md?raw";

export const themingLede = "One colour is yours to set. Every component follows it, in light and in dark.";

/** Brand colours to try, each with a value for the light and for the dark theme. White reads on every one: 4.5 to 1 or more. */
export const ACCENTS = [
  { name: "Violet, the default", light: "#6E4FD4", dark: "#7C5CE0" },
  { name: "Blue", light: "#2F6BED", dark: "#376FE0" },
  { name: "Green", light: "#0D8161", dark: "#12855F" },
  { name: "Ember", light: "#C4511F", dark: "#C4511F" },
  { name: "Graphite", light: "#33373B", dark: "#6B7278" },
];

/** What a project writes to set its colour. The focus ring has a value of its own, the colour at a third of its strength. */
export const themeCss = (light: string, dark: string) =>
  [
    '@import "@8gn1/ui/styles/theme.css";',
    "",
    ":root {",
    `  --brand-accent: ${light};`,
    `  --ring: ${light}55;`,
    "}",
    ...(dark === light ? [] : ["", '[data-theme="dark"] {', `  --brand-accent: ${dark};`, `  --ring: ${dark}55;`, "}"]),
  ].join("\n");

/** How far white stands out from a colour, as WCAG counts it: 1 is not at all, 21 is black. */
export function whiteOn(hex: string) {
  const part = (at: number) => {
    const v = parseInt(hex.slice(at, at + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 1.05 / (0.2126 * part(1) + 0.7152 * part(3) + 0.0722 * part(5) + 0.05);
}

/** One section of the rule book, without its heading. */
const section = (title: string) => (rules.split(`\n## ${title}\n`)[1] ?? "").split(/\n## /)[0]!.trim();

const table = section("The theme's names");
/** The names of the theme, each row with what it is for. */
export const NAMES = [...table.matchAll(/^\| (`.+?) \| (.+?) \|$/gm)].map((m) => ({ names: [...m[1]!.matchAll(/`([^`]+)`/g)].map((n) => n[1]!), is: m[2]! }));
/** How a name is written: as a class. */
export const NAMES_NOTE = table.split("\n").at(-1) ?? "";

export const themingWords = [
  words.trim(),
  ...["Colour says what something is", "Sizes count from 15 pixels"].map((title) => `## ${title}\n\n${section(title)}`),
].join("\n\n");

export const themingText = [
  "## Your colour",
  "",
  "In the CSS file that imports the theme. This is blue, as an example:",
  "",
  "```css",
  themeCss("#2F6BED", "#376FE0"),
  "```",
  "",
  "White text stands on the colour in both themes. Choose one on which white reaches 4.5 to 1, as WCAG asks for normal text.",
  "",
  "## The names to use",
  "",
  table,
  "",
  themingWords,
].join("\n");
