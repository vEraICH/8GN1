# StateIcon

## Purpose

A small round icon showing which stage a piece of work is in.

## Use when

- A row, a card or a column heading shows a work item's state and there is little room.
- An app lets people name their own states. Every state belongs to one of five categories, and the category picks the shape, so a state called "In testing" still reads as "started".

## Do not use when

- There is room for the word in a coloured label. Use `Badge`.
- You are showing how urgent something is. Use `PriorityIcon`.
- You are showing how far a task with a known amount has got. Use `Progress`.

## Options

<!-- options:start -->

### StateIcon

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `size` | `'sm' \| 'md' \| 'lg'` | `"sm"` |  |
| `category` (required) | `StateCategory` |  |  |
| `color` | `string` |  | The lane's colour (any CSS colour). When set, overrides the category fallback hue. |
| `label` | `string` |  | Accessible label — the lane's name; defaults to the category label. |
| `progress` | `number` |  | Pie fill for the `started` category (0–1). Default 0.4. |

<!-- options:end -->

What each option does:

- `category`: `backlog` (a dashed circle), `unstarted` (a circle), `started` (a dashed circle with a filled middle), `completed` (a filled circle with a tick) or `cancelled` (a filled circle with a cross). Required.
- `size`: `sm` (about 11 pixels, the default), `md` (about 13) or `lg` (15).
- `color`: the state's own colour, any CSS colour. Without it, started is amber, completed is green and the rest are grey.
- `label`: what a screen reader hears. By default it is the category's name; pass the state's own name when it has one.
- `progress`: for `started`, how much of the middle is filled, from 0 to 1. 0.4 by default.

## Samples

| Sample | Shows |
| --- | --- |
| `categories` | The five categories |
| `sizes` | The three sizes |
| `progress` | A started icon a quarter, half and three quarters full |
| `ownColour` | States with their own colour and name |
| `withName` | The icon next to its name |

## Rules

1. **Pick the category by meaning, not by look.** A state where work is under way is `started`, whatever it is called.
2. **When the state has its own name, pass it as `label`.** Otherwise a screen reader says "Started" for a state the screen calls "In review".
3. **Next to the state's name in words, hide the icon** with `aria-hidden`, so the name is not read twice.
4. **Do not use colour alone to tell two states apart.** Two `started` states differ only by colour; show their names.
5. **Use `progress` only if it means something,** such as steps done. Otherwise leave it at the default.
6. **Place it on a surface-coloured background.** The tick and the cross are drawn in the surface colour.
