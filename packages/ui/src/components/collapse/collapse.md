# Collapse

## Purpose

Opens and closes a section of the page smoothly, pushing the content below it down and up.

## Use when

- A section can be shown or hidden in place: a group of rows, extra details, an advanced part of a form.

## Do not use when

- The content should appear over the page, not push it. Use `Popover` or `Dialog`.
- You are switching between views of the same area. Use `Tabs` or `SegmentedControl`.
- You are adding or removing one item in a list. That is not a section opening.

## Options

<!-- options:start -->

### Collapse

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `open` (required) | `boolean` |  |  |
| `className` | `string` |  |  |
| `children` (required) | `React.ReactNode` |  |  |

<!-- options:end -->

- `open`: whether the section is open. You hold this value and change it from your own control.
- `children`: the content. It is removed from the page once the closing motion has finished, and put back when `open` becomes true.

`Collapse` draws nothing of its own: the corners, the text and the room are those of its content. It is only the moving part. It has no button, no heading and no arrow; you provide the control that changes `open`.

## Samples

| Sample | Shows |
| --- | --- |
| `open` | A section that starts open, with its title and an icon button beside it |
| `closed` | A section that starts closed |

Press the button in either sample to see the motion.

## Rules

1. **The control that opens it is a real button with `aria-expanded`** set to the same value as `open`, and `aria-controls` pointing at the content while it is open: closed, the content is not in the page.
2. **The button's label or arrow shows the state:** "Show details" and "Hide details", or an arrow that turns. A button with an arrow only is `iconOnly`, has those words as its `aria-label`, and stands beside a title in words that says what opens.
3. **Do not keep state inside the content that must survive closing.** The content is removed when closed, so anything typed and not saved is lost. Hold that state above the `Collapse`.
4. **Do not set a height or `overflow` on it,** and do not put margins on the direct child that would show when closed. Put spacing inside the content, as the samples do. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
5. **Do not nest a `Collapse` in a `Collapse` that open at the same moment.**
