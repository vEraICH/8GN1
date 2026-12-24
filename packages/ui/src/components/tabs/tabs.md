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
| `activationMode` | `'automatic' \| 'manual'` |  | Whether a tab is activated automatically or manually. |
| `asChild` | `boolean` |  |  |
| `defaultValue` | `string` |  | The value of the tab to select by default, if uncontrolled |
| `dir` | `RovingFocusGroupProps['dir']` |  | The direction of navigation between toolbar items. |
| `onValueChange` | `(value: string) => void` |  | A function called when a new tab is selected |
| `orientation` | `RovingFocusGroupProps['orientation']` |  | The orientation the tabs are layed out. Mainly so arrow navigation is done accordingly (left & right vs. up & down) |
| `value` | `string` |  | The value for the selected tab, if controlled |

### TabsList

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |
| `loop` | `RovingFocusGroupProps['loop']` |  |  |

### TabsTrigger

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |
| `value` (required) | `string` |  |  |

### TabsContent

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |
| `forceMount` | `true` |  | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `value` (required) | `string` |  |  |

<!-- options:end -->

How the parts fit:

- `Tabs` is the root. `defaultValue` is the tab chosen at first, if you let it manage itself; or control it with `value` and `onValueChange`.
- `TabsList` is the row of labels.
- `TabsTrigger` is one label. Its `value` ties it to a panel. `disabled` stops it being chosen.
- `TabsContent` is one panel, with the same `value` as its label. Only the chosen one is in the page.

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | Three tabs, the first chosen |
| `withDisabled` | A tab that cannot be chosen |

## Rules

1. **Every `TabsTrigger` has one `TabsContent` with the same `value`.**
2. **Always give `defaultValue` or `value`.** With neither, no tab is chosen and no panel shows.
3. **Labels are one or two words, in sentence case,** and name what is in the panel.
4. **Two to five tabs.** The row does not wrap or scroll; on a phone, more than about four short labels will not fit.
5. **Set the text colour on what you put inside `TabsContent`.** The panel itself makes its text the muted colour, which is too quiet for real content.
6. **A panel that is not chosen is removed from the page.** Anything typed in it and not saved is lost on switching, so hold that state above the tabs.
7. **Do not restyle with `className`.** Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
