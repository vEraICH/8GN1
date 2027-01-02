## 0.2.0
3 January 2027 · Pre-alpha

A large release. It changes names and looks: read the [Upgrade Guide](https://8gn1.dev/upgrade/) before you update.

**What breaks**

- `Markdown` and `MarkdownEditor` move to the plug-in `@8gn1/plugin-markdown`.
- `Modal`, `FieldRow`, `InlineDate`, `InlineValue` and `Splash` have new names. `PeoplePicker` and `Badge` are new components under their old names.
- Thirteen other components leave the package.
- Old theme names go, such as `text-sm`, `foreground-2`, `ok` and `warn`.
- A page starts comfortable: controls are taller, text is larger and there is more room.

**What is new**

- `Shell`, `Combobox`, `DateField`, `NumberInput`, `RadioGroup`, `Link`, `Breadcrumbs`, `Pagination`, `Banner`, `Spinner`, `Density` and `DialogBody`.
- The chart plug-in, and blocks: recipes for pieces of a screen.
- The checker runs in oxlint, so a project on TypeScript 7 can check its work.
- A focus ring that can be seen, and better support for phones, large text, right to left and Windows' contrast themes.

**Under it**

- The package no longer installs anything from Radix. Its parts stand on the browser's own dialog and popover and on 8GN1's own code.

**Known limits**

- On an iPhone, a tap on a switched-off small button can press the button beside it. Safari does this with any button.
- On an iPhone, a tap beside a date's calendar also closes the popover around the date. The date that was picked stays.
- In the Markdown editor's Rich mode on an iPhone, after Return has chosen from the `/` list, the next word begins with a small letter.

## 0.1.1
26 December 2026 · Pre-alpha

A patch. It answers the first project that moved to the package. Nothing you must change.

**What is new**

- **One line for the theme.** `@import "@8gn1/ui/styles/theme.css";` is the whole styling set-up. A separate line for Tailwind before it is no longer needed, and does no harm.
- **A rule book in the package.** `dist/components/rules.md` holds the rules that are true for every component. The index points an agent at it first.
- **The sizes in the instructions are the real ones.** Eleven files gave a size as if the root text were 16 pixels. It is 15.
- **The checker prints the right path** to an instruction file, also in a workspace with several apps.
- **`MarkdownEditor`:** a visible label now works in its Rich mode.
- **The rich editor's helpers for tests** have an import path of their own, `@8gn1/ui/rich-markdown`.

**What to look at when you update**

- Your own pictures of your screens, if you keep them. None should change.
- A `MarkdownEditor` with an `id`. The `id` is now also on the editing box in Rich, so nothing else on the page may use the same one.
- A script that reads the file path out of the checker's messages. The path may now be a different, correct one.

**Known limits**

- The checker does not run on TypeScript 7. The components do.

## 0.1.0
25 December 2026 · Pre-alpha

The first release.

**What is in it**

- React components for work screens, with a light and a dark theme and one brand colour to set.
- An instruction file for every component, written for agents and shipped in the package.
- Samples for every component, each one tested.
- A checker: one command that reports code which breaks a component's rules, and names the file and the rule.

**Known limits**

- It has not been audited for accessibility. The known gaps are on [the accessibility page](https://8gn1.dev/accessibility/).
