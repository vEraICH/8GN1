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

No options of its own. It accepts the attributes of the element it renders.

### SegmentedButton

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `active` | `boolean` |  |  |

<!-- options:end -->

What each part does:

- `SegmentedControl` is the frame. It has no options of its own and accepts the attributes of a `<div>`.
- `SegmentedButton` is one choice. `active` marks the choice that is on. It also accepts the attributes of a native `<button>`, such as `disabled` and `onClick`.

## Samples

| Sample | Shows |
| --- | --- |
| `twoChoices` | Two choices, one on |
| `threeChoices` | Three choices |
| `withDisabled` | One choice disabled |

## Rules

1. **Exactly one `SegmentedButton` is `active`.** You hold which one; the control keeps no state.
2. **Give `SegmentedControl` an `aria-label`** that names what is being chosen: "View", "Range".
3. **Keep labels to one or two words** so the control fits a phone without wrapping.
4. **Put only `SegmentedButton` inside `SegmentedControl`.**
5. **Do not restyle with `className`.** Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
