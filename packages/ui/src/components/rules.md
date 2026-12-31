# Rules for every screen

Read this once, before the first screen. The rules here are true for every component, so no component's own file repeats them.

## Sizes count from 15 pixels

The theme sets the root text size to 15 pixels, not 16. Every Tailwind size counts from it.

It is written as a percent: `--root-fs: 93.75%`. A person who makes the text larger in their browser gets everything larger with it: text, room and the height of controls, as with zoom. A project that changes the root size gives a percent too. **A size in pixels, in `--root-fs` or on `html`, switches the person's own setting off.**

Room and height are counted in steps: `p-4` is four steps. A page starts **comfortable**. A region can be **compact**.

| Pixels | Comfortable | Compact |
| --- | --- | --- |
| One step: `p-1`, `gap-1` | 4.375 | 3.75 |
| `p-4`, `gap-4` | 17.5 | 15 |
| `w-80` | 350 | 300 |

Do not write a size by hand, such as `w-[320px]`, to reach a round number: the checker reports it. Use the nearest step.

## Density

- Write nothing and the screen is comfortable.
- A table or a long list at a desk stands in a compact region: `<Density value="compact">` around it. A phone stays comfortable by itself. Forms, dialogs and pages of one record stay comfortable.
- Other dense work at a desk may stand in one too. Never wrap a single control.
- Density changes room and height. Text keeps one size.
- On a phone every region is comfortable. Write no code for it.
- A part that must stay comfortable inside a compact region stands in a `Density` of its own.
- A `Dialog` takes the page's density, not that of the region it is written in. Only one written in a `Popover` takes the panel's.

## Lists and tables

- A table or a long list at a desk stands in a compact region: `<Density value="compact">` around it. A phone stays comfortable by itself. Forms, dialogs and pages of one record stay comfortable.
- On a phone a table keeps all its columns and scrolls sideways in its own frame, which `Table` does by itself. No column is dropped without the screen saying so.
- A status in a row is a dot with a word, not a `Badge`. At most one `Badge` in a row: a `Badge` is for a single thing, such as beside a page's heading. How to write the dot is in `table.md`.
- A `Link` in a cell of a `Table` is underlined only while pointed at or focused. In a list of rows of your own, give it `quiet`. A link in a sentence is always underlined.
- A list opens on what needs doing; what is finished or ended comes last, or behind a filter.

## Size names of controls

`Button`, `Input`, `Select`, `NumberInput`, `DateField`, `ComboboxInput`, `PeoplePicker` and `SegmentedControl` take `size`. One name is one height on all of them, so give controls that stand side by side the same name.

| `size` | Comfortable | Compact | Text in it |
| --- | --- | --- | --- |
| `xs` | 21.875 | 18.75 | small |
| `sm` | 26.25 | 22.5 | small |
| `md`, the default | 35 | 30 | body |
| `lg` | 43.75 | 37.5 | body |

A finger needs 44 pixels. Comfortable `lg` is that tall; a smaller button gets that much to press on a phone. There a field shows its text at `text-title`, by itself.

## Text: a step and a role

Write a step for the size and a role for colour and weight, such as `text-title role-strong`. Text has these five sizes and no other.

| Step | Pixels, on a line of | For | Usual role |
| --- | --- | --- | --- |
| `text-heading` | 22.5 on 28 | The one heading of a page, and the number in a number tile | `role-strong` |
| `text-title` | 16.875 on 24 | The title of a card, a dialog or a section | `role-strong` |
| `text-body` | 15 on 22 | What is read, and a table's cells | `role-default` |
| `text-small` | 13.125 on 20 | Hints, table headings, second lines | `role-subtle` |
| `text-caption` | 11.25 on 16 | The smallest notes: a count, a time | `role-subtle` |

| Role | It is | For |
| --- | --- | --- |
| `role-default` | Regular, main colour | What is read |
| `role-strong` | Semibold, main colour | What is read first: a title, a total |
| `role-subtle` | Regular, muted colour | What supports: help, meta, a time |

A field's label is `text-small role-default`. In a `ShellBar` the page's name is drawn for you, at `text-title`: do not write it again in the page. A component has its text already: write steps and roles on your own elements. Only a `TableCell` takes its role from you.

**The small capital label, `text-label`,** is not for every screen. Use it only when the person or the project asks, or the project's screens already use it. It names a section or a group, never a title, a button, a value or a sentence. At most one for each section, and never two levels of them.

## Corners, edges and shadow

| Write | For | Pixels |
| --- | --- | --- |
| `corner-sm` | Controls, badges | 3.75 |
| `corner-md` | Cards, boxes, menus, messages | 7.5 |
| `corner-lg` | Dialogs | 11.25 |

What is fully round is `rounded-full`. To change all corners, set `data-corners="sharp"` or `data-corners="soft"` on `<html>`.

A shadow means one thing: this floats above a live page. There is one, `shadow-overlay`, for a menu, a popover, a hover card, a tooltip or a toast. What lies on the page, such as a card, a box or a button, has a border and no shadow: `corner-md border border-border bg-surface`. A dialog has `border-dialog` and no shadow. The components do this by themselves.

## Colour says what something is

- **The accent is the brand, never a state.** `primary` is for the one main action and for the brand's own marks. It does not mean success, a warning or "new".
- **A state has its own colour:** `success`, `warning`, `danger`, `review`. Use the one that fits and no other. `review` is for work in review and for agents.
- **A colour is never the only signal.** Say it in words or with an icon too.
- **Never write a colour value.** No hex, no `rgb()`, no Tailwind palette colour such as `bg-red-500`. Use the theme's names: `bg-surface`, `text-muted`, `border-border`, `text-danger`. The checker reports the rest.
- **Text on the accent is white in both themes.** A brand whose accent is too light for white text needs a darker accent, not dark text.

## The theme's names

| Name | It is |
| --- | --- |
| `background` | The page behind everything |
| `surface` | The plane content sits on: cards, panels |
| `surface-2`, `surface-3` | Wells and bands inside a surface, each one step deeper |
| `sidebar` | The side bar's own ground |
| `foreground` | Main text |
| `muted` | Second-level text: codes, times, small facts |
| `placeholder` | The grey words in an empty field, and nothing else |
| `border`, `border-strong` | A hairline, and a line that must be seen |
| `primary` | The brand's accent, as a fill, a border or a mark |
| `accent-text` | Words in the brand colour, such as a link's |
| `success`, `warning`, `danger`, `review` | States |
| `success-bg`, `success-text` | A tone's pale fill, and words on it. Also `warning`, `danger`, `accent`, `neutral` |
| `hover`, `active` | The tint of a row or button under the pointer, and while pressed |

Each is a class in the usual places: `bg-surface`, `text-muted`, `border-border-strong`.

## Type

- **No monospace, anywhere.** Not for codes, numbers, keys or code-like text. Numbers that must line up use `tabular-nums` on the normal face. `Markdown`, from the plug-in `@8gn1/plugin-markdown`, is the one exception: it draws code that a person wrote as code.
- One face for the interface. The display face is kept for a product's name.

## Light and dark

There are two themes. Light is the default; `data-theme="dark"` on `<html>` turns dark on. A screen built from the theme's names and these components works in both with nothing more to do. If you find yourself writing `dark:` on a class, a colour value has crept in: go back to the theme's names.

## Build from the components

- If a component fits the purpose, use it. Do not style your own `<button>`, field, dialog or table.
- A component decides how it looks. You decide where it sits: `className` on a component is for layout, such as width and margin, and each component's file says exactly what it takes.
- If nothing fits, say so and propose a new component. Do not build a one-off that looks nearly right.
- To break a rule on purpose, use the marked door described in the index under "Break a rule on purpose", with the reason written beside it.
- **An app says its direction with `dir="rtl"` or `dir="ltr"`.** Room and edges use the logical names (`ms-`, `ps-`, `start-`, `text-start`), never left and right.
- **A drawing that must turn uses the theme's `mirrored`.** Nobody writes `rtl:`, `ltr:` or `:dir()`.
