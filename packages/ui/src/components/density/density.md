# Density

## Purpose

Makes the region inside it comfortable or compact. It draws nothing of its own.

A page starts comfortable without it, so `compact` is what you usually write.

## Use when

- One region of a screen holds dense work, such as a long table or a list of many rows, and needs less room than the page around it. Wrap that region with `value="compact"`.
- A person can switch the density of a screen. Wrap the screen and pass their choice as `value`.

## Do not use when

- You want one control smaller or larger. Use that control's `size`. Density is for a region, never for a single control.
- You want smaller text. Density changes spacing and the height of controls only. Text keeps one size.
- The screen is for a phone only. A phone always gets comfortable, so `compact` does nothing there.

## Options

<!-- options:start -->

### Density

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `value` (required) | `'comfortable' \| 'compact'` |  | How much room the region inside gets. `comfortable` has a sixth more room than `compact`. |
| `asChild` | `boolean` | `false` | Put the density on the one child element instead of adding a wrapper. |
| `children` (required) | `React.ReactNode` |  |  |

<!-- options:end -->

## Samples

| Sample | Shows |
| --- | --- |
| `both` | The same form, comfortable and compact |
| `nested` | A compact region inside a comfortable one |
| `onYourElement` | `asChild`: the density on your own element, with no wrapper |

## Rules

1. **Wrap a region, not a control.** A region is a table, a list, a panel, a form or a whole screen. One button or one field inside a `Density` of its own is a mistake.
2. **Compact is for work a person does all day at a desk.** Start from comfortable. Choose compact only where the amount of data needs it.
3. **Do not write code for a phone.** At phone width the theme makes every region comfortable, whatever `value` says. Do not switch `value` by screen width yourself.
4. **The wrapper takes no box.** It does not change the layout around it, so a `Density` can go between a grid and its cells. If you need the density on an element of your own, use `asChild` with exactly one child element.
5. **A part that must stay comfortable inside a compact region** stands in a `Density` of its own, with `value="comfortable"`.
6. **Do not set the spacing step yourself** with `style` or a class. `Density` is the one way to change it.
