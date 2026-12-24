# SettingsRow

**Internal. A client cannot import this component:** the package does not export it. In an app, use `SettingsSwitch` or `SettingsAction`.

## Purpose

The shared row shape that `SettingsSwitch` and `SettingsAction` are built from. It is internal.

## Use when

- Almost never. Use `SettingsSwitch` for an on/off row and `SettingsAction` for a row that opens something.
- You are adding a new kind of row to this package, and it must line up with the other two.

## Do not use when

- You are building a screen in an app. These pieces are not exported from the package's main entry, and may change without notice.

## Options

<!-- options:start -->

### SettingsWords

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `title` (required) | `string` |  |  |
| `detail` | `string` |  |  |

<!-- options:end -->

- `SETTINGS_ROW` is the list of classes for a row: its padding, its corners, and its taller size on a phone.
- `SettingsWords` is the left side of a row: `title`, and an optional `detail` line under it.

## Samples

| Sample | Shows |
| --- | --- |
| `words` | Two rows built from the shared pieces, with a plain value on the right |

## Rules

1. **Do not import this from an app.** If a settings menu needs a row that is neither a switch nor an action, ask for a new row component in this package.
2. **A new row kind uses both pieces unchanged,** so every row in a menu has the same height and the same text.
