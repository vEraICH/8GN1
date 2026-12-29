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

- It has not been audited for accessibility. The known gaps are on [the accessibility page](https://veraich.github.io/8GN1/accessibility/).
