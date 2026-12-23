# SettingsSwitch

## Purpose

One on/off row in a `ScreenSettings` menu.

## Use when

- A screen setting is either on or off, and takes effect at once.

## Do not use when

- You are outside a `ScreenSettings` menu. Use `Switch` with your own label.
- The row opens something else. Use `SettingsAction`.
- The setting has more than two values. Use a `SettingsAction` that opens a picker.

## Options

<!-- options:start -->

### SettingsSwitch

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `title` (required) | `string` |  |  |
| `detail` | `string` |  |  |
| `checked` (required) | `boolean` |  |  |
| `onChange` (required) | `(next: boolean) => void` |  |  |
| `sub` | `boolean` |  |  |

<!-- options:end -->

What each option does:

- `title`: what the setting is. Also the switch's name for screen readers.
- `detail`: an optional second line saying what it does.
- `checked` and `onChange`: you hold the value. `onChange` is called with the new value.
- `sub`: indents the row, to show it depends on the row above.

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | Two rows, one on and one off |
| `withDetail` | A row with a second line |
| `sub` | A row indented under another |

The samples draw their own bordered box. In an app the rows sit inside `ScreenSettings`.

## Rules

1. **Write the title as the thing that is true when the switch is on:** "Show finished tasks". Not "Hide finished tasks", and not a question.
2. **The change takes effect at once.** Do not wait for a Save.
3. **Use `sub` only directly under the row it depends on,** and one level deep.
4. **Keep `detail` to one short line.**
