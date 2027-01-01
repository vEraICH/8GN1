// The checker's policy: what each 8GN1 component accepts through `className`, as an ESLint config.
//
// In a client project, in eslint.config.mjs:
//
//   import eightGenFirst from "@8gn1/ui/lint";
//   export default [...eightGenFirst];
//
// It needs `eslint` and `@typescript-eslint/parser` installed. They are optional peer dependencies of this
// package: a project that does not lint installs neither.
//
// The class-name rules come from `@shadcn/lint` (MIT), which this package depends on at the exact version
// the policy was tested with. They are switched on under our own name, `8gn1/`, beside our own rules, so a
// client reads and types one name. See docs/decisions/0004-checker.md.
import { relative } from "node:path";
import { fileURLToPath } from "node:url";
import type { Linter } from "eslint";
import { plugin as shadcn } from "@shadcn/lint";
import tsParser from "@typescript-eslint/parser";
import { namingTheNew } from "./old-names";
import { plugin as eightGenFirstRules } from "./rules";

/**
 * Where the instruction files are, as a path from the folder ESLint runs in. Worked out from this
 * file's own place, so it is right in a workspace too, where the package sits in the `node_modules`
 * of the app that depends on it and not in the root.
 */
const DOCS = (() => {
  try {
    return relative(process.cwd(), fileURLToPath(new URL("../components", import.meta.url))).replaceAll("\\", "/") || ".";
  } catch {
    return "node_modules/@8gn1/ui/dist/components";
  }
})();

/** Every rule the checker has, the borrowed ones and our own, as one plugin used as `8gn1/<rule>`. */
// The two that report a name with no CSS also say what took an old name's place.
const renamed = Object.fromEntries((["no-unknown-classes", "no-raw-colors"] as const).map((name) => [name, namingTheNew((shadcn.rules as any)[name])]));
const plugin = { meta: { name: "@8gn1/ui/lint" }, rules: { ...shadcn.rules, ...renamed, ...eightGenFirstRules.rules } };
/** A message for a component with a contract: what it does take, and where the rule is written. */
const takes = (what: string, file: string, rule: number) =>
  `"{{className}}" is not allowed on <{{component}}>: ${what} (${file}.md, rule ${rule}).`;

/** The same, for a group of components with no single rule to cite. */
const sized = (what: string) => `"{{className}}" is not allowed on <{{component}}>: ${what}.`;

/**
 * One entry per component that accepts some styling. `pattern` is matched against the component's name.
 * A component not listed here accepts layout only: where it sits, never how it looks.
 * Each entry says the same as the "Rules" section of that component's instruction file.
 */
/** Sizes a component owns. "layout" alone would let these through. */
const HEIGHT = ["h-*", "min-h-*", "max-h-*", "size-*"];
const WIDTH = ["w-*", "min-w-*", "max-w-*"];

export const contracts = [
  // Width is the caller's to set.
  { pattern: "^(Input|Textarea|Select)$", allow: ["layout", "w-*", "max-w-*", "min-w-*"], deny: HEIGHT, message: takes("a field takes a width and nothing else", "input", 7) },
  { pattern: "^Combobox(Input|Content)$", allow: ["layout", "w-*", "max-w-*", "min-w-*"], deny: HEIGHT, message: takes("a Combobox's field and panel take a width and nothing else", "combobox", 7) },
  { pattern: "^PeoplePicker$", allow: ["layout", "w-*", "max-w-*", "min-w-*"], deny: HEIGHT, message: takes("a PeoplePicker takes a width and nothing else", "people-picker", 7) },
  { pattern: "^Card$", allow: ["layout", "w-*", "max-w-*", "min-w-*"], message: takes("a Card takes a width. Put padding and layout on an element inside it", "card", 6) },
  // The first part of a card with no header needs top padding.
  { pattern: "^CardContent$", allow: ["layout", "pt-*"], message: takes("CardContent takes top padding, when it is the first part", "card", 2) },
  // A popover panel has no size of its own.
  { pattern: "^PopoverContent$", allow: ["layout", "w-*", "max-w-*", "min-w-*", "p-*", "px-*", "py-*"], message: takes("a popover panel takes a width and padding", "popover", 4) },
  // A skeleton is only a shape: the caller gives it one.
  { pattern: "^Skeleton$", allow: ["layout", "h-*", "w-*", "size-*", "max-w-*", "rounded-*"], message: takes("a Skeleton takes a size and a corner shape. Leave its colour and motion alone", "skeleton", 4) },
  // Width, and a visible track for the loading bar.
  { pattern: "^(Progress|Workload)$", allow: ["layout", "w-*", "max-w-*"], deny: HEIGHT, message: takes("a bar takes a width. Do not change its height or colours", "progress", 5) },
  { pattern: "^LoadingBar$", allow: ["layout", "w-*", "max-w-*", "bg-*"], deny: HEIGHT, message: takes("a LoadingBar takes a width and a background for its track", "progress", 5) },
  // Table cells: alignment, a text role, and keeping to one line.
  { pattern: "^(TableCell|TableHead)$", allow: ["layout", "typography", "color"], message: takes("a table cell takes alignment, a text role (role-default, role-subtle or role-strong) and whitespace-nowrap. Do not change row height or padding", "table", 3) },
  { pattern: "^TableRow$", allow: ["layout"], deny: HEIGHT, message: takes("do not change a row's height or look", "table", 4) },
  // A radio item may push its tick to the right.
  { pattern: "^DropdownMenuRadioItem$", allow: ["layout"], message: takes("a radio item takes justify-between and nothing else", "dropdown-menu", 7) },
  // Parts with no look of their own: the caller styles them.
  { pattern: "^(ToastClose|DialogClose|PopoverClose)$", allow: ["layout", "spacing", "typography", "color", "shape", "effects"] },
  // The toast viewport is fixed to a corner; a host may place it.
  { pattern: "^ToastViewport$", allow: ["layout"] },
  // Windows that size themselves.
  { pattern: "^DialogContent$", allow: ["layout"], deny: [...HEIGHT, ...WIDTH], message: takes("a dialog sizes itself; do not set a height or a width. Choose a width with size", "dialog", 6) },
  { pattern: "^HoverCardContent$", allow: ["layout"], deny: WIDTH, message: takes("do not change a hover card's width", "hover-card", 5) },
  // A trail cuts its own names and gives its last one the room that is left.
  { pattern: "^Breadcrumbs?$", allow: ["layout"], deny: [...HEIGHT, ...WIDTH], message: takes("a trail sets its own heights and widths. For a narrower one, put it in a narrower box", "breadcrumbs", 10) },
  // Components with fixed sizes: pick a size option, never a height.
  // An inline Button with nothing chosen is shown in the placeholder colour. The checker cannot see the variant.
  { pattern: "^Button$", allow: ["layout", "text-placeholder"], deny: HEIGHT, message: { layout: sized("do not set a height. Pick a size option if it has one") } },
  { pattern: "^(Switch|Checkbox|SegmentedControl|TabsList|TabsTrigger|DateField)$", allow: ["layout"], deny: HEIGHT,
    // Only for a denied size. A colour or spacing class keeps the linter's own message, which names the variants and sizes.
    message: { layout: sized("do not set a height. Pick a size option if it has one") } },
  { pattern: "^Avatar$", allow: ["layout"], deny: [...HEIGHT, ...WIDTH], message: takes("pick one of its three sizes; do not set a width or height", "avatar", 4) },
  { pattern: "^AvatarStack$", allow: ["layout"], deny: [...HEIGHT, ...WIDTH], message: sized("pick one of its sizes; do not set a width or height") },
  { pattern: "^Badge$", allow: ["layout"], deny: [...HEIGHT], message: takes("pick a tone; do not set a colour or a height", "badge", 6) },
  { pattern: "^Collapse$", allow: ["layout"], deny: [...HEIGHT, "overflow-*"], message: takes("do not set a height or overflow on a Collapse", "collapse", 4) },
  // The frame of an app sizes itself. Only the page inside it may give up its room, for a map or a board from edge to edge.
  { pattern: "^ShellMain$", allow: ["layout", "p-*", "px-*", "py-*", "pt-*", "pb-*"], deny: [...HEIGHT, ...WIDTH, "overflow-*"], message: takes("the page takes padding and nothing else", "shell", 10) },
  { pattern: "^Shell(Nav|Brand|NavGroup|NavItem|NavSection|NavFooter|Bar|Actions)?$", allow: ["layout"], deny: [...HEIGHT, ...WIDTH, "overflow-*"], message: takes("the frame sizes itself; do not set a width, a height or a look", "shell", 10) },
  // The splash fills the window; a preview may make it shorter.
  { pattern: "^ShellSplash$", allow: ["layout", "min-h-*"], deny: ["h-*", "max-h-*", "size-*"], message: takes("a splash fills the window. Only a preview may make it shorter, with min-h", "shell", 10) },
];

const files = ["**/*.{js,jsx,ts,tsx}"];

/** The config. Spread it into the array an ESLint config file exports. */
const config: Linter.Config[] = [
  {
    name: "8gn1/policy",
    files,
    languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { "8gn1": plugin },
    settings: {
      // The borrowed rules read their settings under this key, whatever name they are switched on under.
      shadcn: {
        // 8GN1's own components, and those of its plug-ins: a component keeps its look wherever it is imported from.
        componentImports: ["^@8gn1/ui(/|$)", "^@8gn1/plugin-[a-z0-9-]+(/|$)"],
        themeImports: ["^@8gn1/ui/"],
        // Added to every message. Keep it short: an agent reads it each time.
        note: `Rules for each component: ${DOCS}/<name>/<name>.md; for a plug-in's component they are in the plug-in: node_modules/@8gn1/<plug-in>/dist/<name>/<name>.md. To break a rule on purpose, disable it for that one line and write the reason beside it.`,
      },
    },
    rules: {
      "8gn1/no-restyle": ["error", { allow: ["layout"], contracts }],
      "8gn1/no-raw-colors": "error",
      "8gn1/no-arbitrary-values": "error",
      "8gn1/no-inline-styles": "error",
      "8gn1/no-unknown-classes": "error",
      "8gn1/require-static-classes": "error",
      // Rules of our own, for mistakes that fail silently. See ./rules.ts.
      "8gn1/window-title": "error",
      "8gn1/icon-button-name": "error",
      "8gn1/segmented-name": "error",
      "8gn1/no-nested-cards": "error",
      "8gn1/menu-item-select": "error",
      "8gn1/toast-provider": "error",
      "8gn1/plugin-door": "error",
    },
  },
];

export { plugin as rules };
export default config;
