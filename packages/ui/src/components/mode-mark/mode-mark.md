# ModeMark

## Purpose

A small mark, a drawing and a word, saying whether a screen is in Simple or Advanced mode.

## Use when

- A screen has a simple and an advanced mode and must show which one is on. `ScreenSettings` already shows it beside its gear; use `ModeMark` alone only where the mode is mentioned elsewhere, such as in a list of screens.

## Do not use when

- The mode can be changed by pressing it. `ModeMark` is not a control. Use a `SettingsSwitch` inside `ScreenSettings`.
- The two states are anything other than Simple and Advanced. The words are fixed.
- You already have a `ScreenSettings` on the screen. It includes the mark.

## Options

<!-- options:start -->

### ModeMark

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `advanced` (required) | `boolean` |  |  |
| `className` | `string` |  |  |

<!-- options:end -->

- `advanced`: `true` shows "Advanced", `false` shows "Simple".

## Samples

| Sample | Shows |
| --- | --- |
| `simple` | Simple mode |
| `advanced` | Advanced mode |
| `both` | The two side by side |

## Rules

1. **Show it once per screen.** A screen is one page of the app: everything shown at one address, with its tabs and side panels. A dialog over it is not a new screen. The mark inside `ScreenSettings` counts. In a list of screens, each row may show the mark of the screen it names.
2. **Do not hide the word to save space.** The drawing alone is not enough to tell the modes apart.
3. **The words are English and fixed.** There is no option to change them.
4. **Do not change its colour.** Accent means Advanced. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
