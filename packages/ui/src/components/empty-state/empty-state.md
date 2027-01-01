# EmptyState

## Purpose

Says that there is nothing to show in a place where content would normally be.

## Use when

- A list, table, panel or column has no items: nothing has been made yet, or a search or filter matched nothing.

## Do not use when

- The content is still loading. Use `Skeleton`.
- Loading failed. Say what went wrong; "nothing here" would be untrue.
- The person lacks permission to see the content. Say that instead.

## Options

<!-- options:start -->

### EmptyState

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `title` (required) | `React.ReactNode` |  | The one-line statement of what is not here. Written as a fact, not an apology. |
| `hint` | `React.ReactNode` |  | Optional second line: what to do about it, when there IS something to do. |
| `action` | `React.ReactNode` |  | Optional recovery control — the filtered-list case, where the reader caused the emptiness. |
| `icon` | `React.ReactNode` |  | Optional mark above the title. Skipped in `compact`, where it would cost more room than it earns. |
| `compact` | `boolean` | `false` | Inline placeholder rather than a panel: a board lane, a narrow column. |

<!-- options:end -->

What each option does:

- `title`: one line saying what is not here.
- `hint`: an optional second line saying what to do, when there is something to do.
- `action`: an optional control, usually one `Button`, that fixes the emptiness.
- `icon`: an optional mark above the title, drawn seven steps square (about 26 pixels in a compact region, 31 in a comfortable one) in a muted colour. Pass an SVG that uses `currentColor`.
- `compact`: one small quiet line and nothing else. `hint`, `action` and `icon` are not shown.

The title is strong and the hint subtle. The action keeps its own look.

The full form centres itself in the height it is given, so give its container a height. In a `grid` of your own, also one with a single column, give it `w-full min-w-0`. In a flex row, give it and its neighbour `min-w-0 flex-1`. Otherwise one long word makes it as wide as the word, and the page scrolls sideways.

## Samples

| Sample | Shows |
| --- | --- |
| `titleOnly` | One line |
| `withHint` | A title and a hint |
| `withAction` | A mark, a hint and an action |
| `compact` | One quiet line in a narrow column |

## Rules

1. **Write the title as a plain fact:** "No tasks yet". No apology, no exclamation mark, no "Oops".
2. **Say which kind of empty it is.** "No tasks yet" when nothing exists; "No tasks match these filters" when a filter hid them. They need different words and different actions.
3. **Offer an action only when it fixes the emptiness:** clear the filters, create the first item. One action, `variant="secondary"` and `size="sm"`.
4. **Use `compact` inside narrow or busy places,** such as a column of a board, where the full form would push other content around.
5. **The icon is decoration and is hidden from screen readers.** The title must make sense without it.
6. **Do not restyle with `className`,** and keep the `data-8gn1-arrive` attribute it sets. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
