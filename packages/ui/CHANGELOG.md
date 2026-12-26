# @8gn1/ui

## 0.1.1

### Patch Changes

- The package names its author. The copyright line in `LICENSE` now names the owner of 8GN1, followed by "and 8GN1 contributors", and `package.json` has an `author` field. The licence is still MIT and its terms are unchanged. The README says that 8GN1 ships with its design harness, and links to the page that explains it.
- Instruction files and samples, from what the exam for 0.1.0 found. No component's look changed.
  
  - **Sizes are given as they really are.** Eleven instruction files stated pixel sizes as if `1rem` were 16 pixels. The theme's root is 15, so a default button is about 23 pixels tall, not 24, and a toast is 300 wide, not 320.
  - **`input.md`:** a time of day is `<Input type="time">`, not a `Select` of half hours; a `Select` holds up to about 15 options.
  - **`button.md`:** a button that sets a format or a mode is named after it ("Bold", "Bulleted list"); the verb rule is for buttons that carry out an action.
  - **`inline-date.md`:** in a `FieldRow`, the date's `label` always includes its value, as `field-row.md` already said.
  - **`card.md`:** a new sample, `form`, shows a form in a card with its Save button in the footer.
  - **`chart.md`:** figures the chart prints do not count as text; a new sample, `barsWithSentence`, shows the numbers said in a sentence.
- 36b0538: From the first project that moved to the package.
  
  - **The theme is one line.** `@import "@8gn1/ui/styles/theme.css";` is the whole styling set-up: the theme already brought Tailwind in, so the separate `@import "tailwindcss";` was never needed. Leaving it in place changes nothing you can see.
  - **Rules for every screen ship in the package.** `dist/components/rules.md` holds what is true for every component: sizes count from 15 pixels, colour says what something is, no monospace. The index points at it first. Also at `@8gn1/ui/docs/rules.md`.
  - **The rich editor's helpers have an import path:** `richSerialize`, `richRoundTrips` and `richProfileFor` from `@8gn1/ui/rich-markdown`, so a test no longer reads a built file by its path.
  - **The checker prints the real path to the instruction files,** worked out from where the package is installed. In a workspace with several apps the old fixed path was wrong.
  - **The index says when the checker needs a file of its own** (a build that runs the linter, as Next.js 15 does, or a project with older interface code), what "Definition for rule … not found" means there, and that the checker needs TypeScript 5 or 6.0.
- 08bc35c: `MarkdownEditor`: a visible label now works in Rich. The `id` used to reach only the text box of the Write tab, so a label that pointed at it found nothing while the editor was in Rich, which is how it opens. The `id` is now on the editing box in both modes, and a click on the label puts the cursor in the editor in both. Rule 3 in `markdown-editor.md` says so, and a new sample, `withLabel`, shows it. Found by the exam for 0.1.0.

## 0.1.0

### Minor Changes

- f6a62ad: First release. Right the first time: components an AI agent can use correctly at once.
  
  **What is in it**
  
  - 42 React components for work screens, in eight groups, with light and dark themes and one brand colour to set.
  - An instruction file for every component, written for agents and shipped in the package: what it is for, when to use it, when not to, its options and its rules. Start at `dist/components/index.md`.
  - 139 samples, every one tested, on desktop and phone widths, in light and dark.
  - A checker, `@8gn1/ui/lint`: an ESLint config that reports code which breaks a component's rules, names the instruction file and the rule, and says what is allowed. Twelve rules, all under the name `8gn1/`. To break a rule on purpose, switch it off for one line and write the reason.
  - The theme, `@8gn1/ui/styles/theme.css`. Importing it after Tailwind is all the styling set-up there is.
  
  **Where it comes from**
  
  It is the component library of its first client, a product already in production, moved across with no change in look or behaviour. Every sample was compared with the source, picture by picture.
  
  Three things differ from that library, and the first client changes them when it moves to this package:
  
  - The data attribute for arrival motion is now `data-8gn1-arrive`.
  - The data attribute on a toast is now `data-8gn1-toast`.
  - The tower theme, a larger dark theme for wall displays, is not included.
  
  Import paths also change: components come from `@8gn1/ui`, and the stylesheet from `@8gn1/ui/styles/theme.css`.

  One fault of that library is fixed, with no change in look: a `Table` whose column of buttons has a visually hidden heading no longer makes the page scroll sideways on a phone.
  
  **What is not in it**
  
  - A way to copy a component's source into a project. That comes in 0.2.0.
  - An accessibility audit. The aim is WCAG 2.2 level AA; the known gaps are listed in `ACCESSIBILITY.md` in the repository.
