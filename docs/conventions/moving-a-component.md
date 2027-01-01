# Moving a component to the foundations

For 0.2.0 every component is moved once, and gets everything in that one move. `Button` was the first; its pull request is the worked example. Read `packages/ui/src/components/button/button.tsx` beside this page.

The design is `docs/design/0.2.0-rules.md` and `docs/design/0.2.0-foundations.md`. This page is the how.

## The rule under all of it

**After the move, the component writes no number of its own.** No pixel in a class, no `rounded-[6px]`, no `text-[11px]`, no `h-7`. Every size comes from the theme by name. If the theme has no name for what you need, stop and say so on the issue. Do not invent one.

## What changes, in order

### 1. Height and text size

A control takes one of the four heights, and nothing else sets its height:

| Size | Class | Compact | Comfortable |
|---|---|---|---|
| `xs` | `control-xs` | 18.75 | 21.875 |
| `sm` | `control-sm` | 22.5 | 26.25 |
| `md`, the default | `control-md` | 30 | 35 |
| `lg` | `control-lg` | 37.5 | 43.75 |

- The class sets the text size too. Do not add `text-sm` or `text-xs` beside it.
- A control with a `size` option has exactly these four names. A control without one is `control-md`.
- Add `touch-area` in every size, `lg` too, if the element can hold one. A text field cannot.
- Padding, gaps and icon sizes stay in steps (`px-3`, `gap-1.5`, `size-4`), so they follow density. An icon is `size-4`.

Something that is not a control (a card, a row, a label) has no control height. It takes its room from padding in steps.

### 2. Text

- A size: one of `text-caption`, `text-small`, `text-body`, `text-title`, `text-heading`. Never Tailwind's `text-xs`, `text-sm` and the rest, and never a number.
- A role: `role-default`, `role-strong` or `role-subtle`. A role is a colour and a weight together, so do not write `text-muted` or `font-semibold` beside it.
- Words on a button, a tab or a segment keep `font-medium` and the control's own colour. They are part of the control, not a role.
- **The second grey, `text-foreground-2`, goes.** Choose `role-default` or `role-subtle` by what the text does, and say which you chose in the pull request.
- `text-label` is never used by a component.
- **A line of text gets taller with the new names.** `text-sm` had a line height of 18.75; `text-small` has 20. Look at every picture for it.

### 3. Corners

`corner-sm` for a control or a badge, `corner-md` for a card, a box, a menu or a message, `corner-lg` for a dialog. `rounded-full` stays for what is fully round. No other corner.

### 4. Borders and shadows

A shadow means one thing: this floats above a live page.

- What lies on the page (card, button, box): a border, no shadow.
- What floats (menu, popover, hover card, tooltip, message): today's `border border-border` and `shadow-overlay`. Leave them.
- Dialog and modal: `border-dialog`, no shadow.

### 5. Focus

`focus-ring`, and remove `focus-visible:outline-none`, `focus-visible:ring-2`, `focus-visible:ring-ring` and their like. If the ring must sit inside the element, because the part touches its neighbours, use `focus-ring-inside`.

### 6. Its name on its element

`data-8gn1-<name>`, with the component's name in small letters and dashes, on the element that takes the caller's other attributes.

- It holds nothing, or options as `name=value` with a space between them.
- An option is written only if it is a closed list, chooses how the component looks, and a rule reads it. Today that is `Button`'s `variant` alone. **Unless the issue says otherwise, write the name with no value.**
- Never a caller's text, a number, state, or anything about the client's people or work.

### 7. Our own helpers

- `asChild`: `Slot` from `lib/slot`, not from Radix.
- Variants: `variants` from `lib/variants`, not `cva`. Write the options as a plain type on the props, with a one-line comment on each; the options table is made from them.
- Remove a dependency from `packages/ui/package.json` when your change takes away its last use in `src`, and run `pnpm install` so the lockfile follows.

## Everything that follows the component

- **Its instruction file:** sizes, heights and any rule that names an old option. Do not renumber the rules: other files point at them by number. A new rule goes at the end.
- **Its samples.** A sample that lines things up on purpose carries `data-sample-lineup`. Do not pass `width` or `height` to an icon inside a control.
- **Its options table:** `pnpm options` in `packages/ui`.
- **Its tests:** one for each thing above that can be tested by class or attribute.
- **Other files that use an option you removed or renamed.** Search the whole repository, not only the package: the catalogue, `exam/`, `packages/ui/Design.md`, the checker in `packages/ui/src/lint/`.
- **The verifier's table,** when a height changed: `node research/verifier/heights.mjs`, then the set named `develop` in `research/verifier/table.json`.
- **`cn.ts`,** if you had to add a class to the theme.

## Other components that use yours

When `Button` got taller, the pictures of fourteen other components changed. That is expected. Do not fix those components in your pull request: each has its own move. Do look at their pictures, and say in the pull request if one is now broken and not just different.

## Checks, all of them, before the pull request

In `packages/ui`: `pnpm test`, `pnpm test:react18`, `pnpm typecheck`, `pnpm build`, `pnpm options:check`, `pnpm screenshots`.
At the root: `pnpm lint`, `pnpm verify`, `pnpm exam:selftest`, `pnpm look:selftest`, `pnpm -C apps/catalogue build`, `pnpm privacy-scan`.

Pictures will differ. Look at them before you update them:

1. Run `pnpm screenshots` and read which pictures failed.
2. Open the new pictures of your own component, in light and dark, at desk and phone width. Check them against this page.
3. Open at least one picture of each other component that changed.
4. Only then `pnpm screenshots:update`, on Linux. A Mac or Windows session cannot write the official pictures.

## The pull request says

- What changed in a sentence, then the list.
- **For the upgrade note:** each option removed or renamed, and each height that changed, old and new.
- How many pictures changed, of which components, and that you looked at them.
- Each choice you made where this page left one open.
- What you did not check.

## When to stop and ask

Label the issue `needs-decision` and stop when:

- the theme has no name for a size the component needs;
- the move would change what the component does, not only how it looks;
- an option has no clear new name;
- a picture of another component is broken by your change.

## Composition, for a component of several parts

A component made of several parts, such as Dialog, Tabs, Table or DropdownMenu, gets a "Composition" part in its instruction file, after "Options": a tree of its parts, each with what it is for and how many. See `docs/design/0.2.0-blocks.md` for the form. A component of one part has none.
