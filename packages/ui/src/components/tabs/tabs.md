# Tabs

## Purpose

Splits one area into several panels and shows one at a time, chosen from a row of labels.

## Use when

- One subject has a few distinct sections of content, and people look at one at a time: Overview, Tasks, People.
- Each section is substantial: a list, a form, a report.

## Do not use when

- You are switching how the same content is shown, such as list or board. Use `SegmentedControl`.
- The choices are steps to do in order. Tabs can be opened in any order.
- There are more labels than fit in one row. Use a side menu, or a `Select` on a phone.
- The labels take the person to different pages. Use links.

## Options

<!-- options:start -->

### Tabs

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `value` | `string` |  | The selected tab, when you keep the state yourself. Use it with `onValueChange`. |
| `defaultValue` | `string` |  | The tab selected at first, when `Tabs` keeps the state. |
| `onValueChange` | `(value: string) => void` |  | Called with a tab's value when a person selects it. |
| `orientation` | `'horizontal' \| 'vertical'` | `"horizontal"` | Which way the tabs run. It decides which arrow keys move between them. |
| `activationMode` | `'automatic' \| 'manual'` | `"automatic"` | `automatic`: a tab is selected when the arrow keys, Home or End move to it, and by a press. `manual`: only by a press: Enter, Space, a click or a touch. |

### TabsList

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `loop` | `boolean` | `true` | Whether the arrow keys go round from the last tab to the first, and back. |

### TabsTrigger

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | Which tab this is. The `TabsContent` with the same value is its panel. |

### TabsContent

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | Which tab's panel this is. |
| `forceMount` | `boolean` | `false` | Keep the panel in the page while its tab is not selected. It is hidden then, and keeps its state. |

<!-- options:end -->

How the parts fit:

- `Tabs` is the root. `defaultValue` is the tab chosen at first, if you let it manage itself; or control it with `value` and `onValueChange`.
- `TabsList` is the row of labels.
- `TabsTrigger` is one label. Its `value` ties it to a panel. `disabled` stops it being chosen.
- `TabsContent` is one panel, with the same `value` as its label. Only the chosen one is in the page.

A row that does not fit: labels of several words break between the words first. When that is not enough, on a phone, in a narrow box or with large text, the row scrolls, its labels on one line, and the page does not scroll sideways. While it scrolls it is one row, and your own layout gives way: a grid, wrapping, `justify-content`, and `flex` on the tabs. It comes back when the row fits. A style that hides the row still hides it. A row that runs downwards (`orientation="vertical"`) does not scroll sideways. In a flexible row beside words that can wrap, both give way: give `Tabs` the class `shrink-0` where only the words should. While it scrolls, the focus ring lies inside a tab, and on a phone each tab is at least 44 pixels high.

With the keys: the Tab key reaches one tab of the row, the selected one, or the first that can be used when the selected one is disabled, when no tab has the value, or when nothing is selected. The arrow keys, Home and End move between the tabs, and Tab goes on to the panel.

What selects a tab:

| The focus comes, or the tab is pressed | `activationMode="automatic"` | `"manual"` |
| --- | --- | --- |
| By the Tab key, with or without Shift | Selects nothing | Selects nothing |
| By an arrow key, Home or End | Selects | Selects nothing |
| By a press: Enter, Space, a click or a touch | Selects | Selects |
| By your own `focus()`, from outside the row | Selects nothing | Selects nothing |
| By your own `focus()`, from one tab of the row to another | Selects | Selects nothing |
| By a screen reader that moves the focus | As your own `focus()` | Selects nothing |
| By a screen reader that presses | Selects | Selects |

To open a tab from your own code, set `value`; do not move the focus for it.

With forced colours (Windows' contrast themes) the chosen tab has the system's own colours for what is chosen, and so has what is inside it: draw an icon there in `currentColor`. A disabled tab has its words in the system's grey, and the chosen one, when disabled, an edge in place of the colours.

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | Three tabs, the first chosen |
| `withDisabled` | A tab that cannot be chosen |

## Rules

1. **Every `TabsTrigger` has one `TabsContent` with the same `value`.**
2. **Always give `defaultValue` or `value`.** With neither, no tab is chosen and no panel shows.
3. **Labels are one or two words, in sentence case,** and name what is in the panel.
4. **Two to five tabs.** A row that does not fit scrolls sideways in its own place, and the chosen tab is brought into sight. It does not wrap, and nothing else shows that there is more to swipe to, so do not count on it: on a phone, more than about four short labels will not fit.
5. **Set the text colour on what you put inside `TabsContent`.** The panel itself makes its text the muted colour, which is too quiet for real content.
6. **A panel that is not chosen is removed from the page.** Anything typed in it and not saved is lost on switching, so hold that state above the tabs.
7. **Do not restyle with `className`.** Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
