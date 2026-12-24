# SettingsAction

## Purpose

A row in a `ScreenSettings` menu that opens something: a picker, a dialog, another screen.

## Use when

- A screen setting needs more room than one switch: choosing columns, picking an order, opening a longer form.

## Do not use when

- The setting is on or off. Use `SettingsSwitch`.
- You are outside a `ScreenSettings` menu. Use a `Button` or a link.
- The row would do something at once that cannot be undone, such as delete. Settings menus hold settings.

## Options

<!-- options:start -->

### SettingsAction

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `title` (required) | `string` |  |  |
| `detail` | `string` |  |  |
| `onClick` (required) | `() => void` |  |  |

<!-- options:end -->

What each option does:

- `title`: what the row opens.
- `detail`: an optional second line. Use it for the current choice.
- `onClick`: called when the row is pressed.

The row is always indented by the same amount as a `sub` switch.

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | A row with a title |
| `withDetail` | A row showing the current choice |
| `underSwitch` | A row under a switch |

The samples draw their own bordered box. In an app the rows sit inside `ScreenSettings`.

## Rules

1. **Close the settings menu in `onClick`** before opening what comes next, so two layers are not open together.
2. **Show the current choice in `detail`** when there is one: "5 of 7 shown".
3. **The title names the thing, not the gesture:** "Choose columns", not "Click to choose columns".
4. **Because it is always indented, place it under the switch it relates to,** or group action rows together at the end.
