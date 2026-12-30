# Switch

## Purpose

Turns one setting on or off, taking effect at once.

## Use when

- A setting has two states and changing it applies immediately: show completed items, enable a feature, mute notifications.

## Do not use when

- The change only applies when a form is saved. Use `Checkbox`.
- There are more than two choices. Use `SegmentedControl` or `Select`.
- The control starts an action, such as "Send" or "Delete". Use `Button`.
- It is a setting for how a screen is shown. Build the [A screen's settings](../../blocks/screen-settings/screen-settings.md) block: a `DropdownMenuSwitchItem`, with its words and `detail`, lays those out for you.

## Options

<!-- options:start -->

### Switch

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `checked` (required) | `boolean` |  | Whether the switch is on. Controlled — there is no internal state. |
| `onCheckedChange` (required) | `(next: boolean) => void` |  | Called with the NEXT value. |
| `label` | `string` |  | Accessible name. Pass this, or wire `aria-labelledby` to a visible label. |

<!-- options:end -->

What each option does:

- `checked`: whether the switch is on. The switch keeps no state of its own; you hold the value.
- `onCheckedChange`: called with the next value when the person presses the switch. Store it and pass it back as `checked`.
- `label`: the name a screen reader announces. Use it when there is no visible label.

`Switch` also accepts the attributes of a native `<button>`, such as `disabled` and `aria-labelledby`.

It has one size. It grows with density, and on a phone the area that can be pressed is at least 44 by 44 pixels.

With forced colours (Windows' contrast themes) the track and the thumb are drawn as lines, in the system's colours, and where the thumb stands says on or off.

## Samples

| Sample | Shows |
| --- | --- |
| `offAndOn` | Off and on |
| `disabled` | Disabled, off and on |
| `withVisibleLabel` | A visible label tied to the switch |

## Rules

1. **Always pass both `checked` and `onCheckedChange`.** Without the handler the switch cannot change.
2. **Every switch has a name:** `label`, or `aria-labelledby` pointing at visible text. Without one a screen reader says only "switch, on".
3. **Name the setting, not the action:** "Show completed items", not "Toggle completed". The switch itself says on or off.
4. **Apply the change at once.** If it needs a Save button, it is a `Checkbox`.
5. **Do not restyle with `className`.** Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
