# SegmentedControl

## Purpose

Lets a person pick exactly one of a few choices that are all visible at once.

## Use when

- There are two to four choices and all should stay on screen: a view switch (List, Board), a unit switch (Hours, Items), a range (Day, Week, Month).
- Switching applies at once.

## Do not use when

- There are five or more choices, or their labels are long. Use `Select`.
- The choice is on or off. Use `Switch`.
- Each choice shows a different panel of content. Use `Tabs`, which also ties each tab to its panel for screen readers.
- The buttons are separate actions, not alternatives. Use `Button`.

## Options

<!-- options:start -->

### SegmentedControl

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` | `"md"` | Its height, the same name and height as every other control. |

### SegmentedButton

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `active` | `boolean` |  |  |

<!-- options:end -->

What each part does:

- `SegmentedControl` is the frame. Its `size` is `xs`, `sm`, `md` (the default) or `lg`, the same four names and heights as every control; the choices fill that height. It also accepts the attributes of a `<div>`.
- `SegmentedButton` is one choice. `active` marks the choice that is on. It also accepts the attributes of a native `<button>`, such as `disabled` and `onClick`.

With forced colours (Windows' contrast themes) the choice that is on has the system's own colours for what is chosen, and so has what is inside it: draw an icon there in `currentColor`. A disabled choice has its words in the system's grey, and the chosen one, when disabled, an edge in place of the colours.

## Samples

| Sample | Shows |
| --- | --- |
| `twoChoices` | Two choices, one on |
| `threeChoices` | Three choices |
| `sizes` | The four heights, each beside a Button of the same size |
| `withDisabled` | One choice disabled |

## Rules

1. **Exactly one `SegmentedButton` is `active`.** You hold which one; the control keeps no state.
2. **Give `SegmentedControl` an `aria-label`** that names what is being chosen: "View", "Range".
3. **Keep labels to one or two words** so the control fits a phone in one row. Choices that do not fit take a second row, or more: all stay in sight, each row as high as the control, and a choice wider than the control breaks its words. In a flexible row the control stays whole while it fits the row by itself: words beside it wrap first.
4. **Put only `SegmentedButton` inside `SegmentedControl`.**
5. **Do not restyle with `className`.** For a height, pick a `size`. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
6. **A row that holds a segmented control beside anything else has `flex-wrap`,** so that what does not fit goes to a line of its own. Without it the row can be wider than a phone.
