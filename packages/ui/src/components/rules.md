# Rules for every screen

Read this once, before the first screen. The rules here are true for every component, so no component's own file repeats them.

## Sizes count from 15 pixels

The theme sets the root text size to 15 pixels, not 16. Every Tailwind size counts from it.

It is written as a percent: `--root-fs: 93.75%`. A person who makes the text larger in their browser gets everything larger with it: text, room and the height of controls, as with zoom. A project that changes the root size gives a percent too. **A size in pixels, in `--root-fs` or on `html`, switches the person's own setting off.**

| You write | You get |
| --- | --- |
| `1rem` | 15 pixels |
| `p-4`, `gap-4` | 15 pixels (one step is 3.75 pixels) |
| `text-sm` | about 13 pixels: the size of interface text |
| `text-xs` | about 11 pixels: codes, captions |
| `w-80` | 300 pixels, not 320 |

When you say a size in pixels, work it out from 15. Do not write a size by hand, such as `w-[320px]`, to reach a round number: the checker reports it. Use the nearest step.

The interface is dense on purpose: a default button is about 23 pixels tall, a list row 44.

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
| `foreground-2` | Secondary text |
| `muted` | Third-level text: codes, times, small facts |
| `placeholder` | The grey words in an empty field |
| `border`, `border-strong` | A hairline, and a line that must be seen |
| `primary` | The brand's accent |
| `success`, `warning`, `danger`, `review` | States |
| `hover`, `active` | The tint of a row or button under the pointer, and while pressed |

Each is a class in the usual places: `bg-surface`, `text-foreground-2`, `border-border-strong`.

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
