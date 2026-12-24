# ScreenSettings

## Purpose

One gear button that holds a screen's display settings, with a mark beside it showing whether the screen is in Simple or Advanced mode.

## Use when

- A screen has settings for how it is shown: which columns, what is hidden, simple or advanced. Put them all behind this one button, in the screen's header.

## Do not use when

- The settings belong to the account, the project or the app. Those go on a settings page.
- The control is something people change many times a session, such as a filter or a sort. Keep it on the screen.
- The screen has no simple and advanced modes. The mode mark is always shown; this component assumes the two modes exist.
- You need to warn the person about something. A closed gear hides it. Put warnings on the screen.

## Options

<!-- options:start -->

### ScreenSettings

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `label` (required) | `string` |  |  |
| `advanced` (required) | `boolean` |  |  |
| `open` (required) | `boolean` |  |  |
| `onOpenChange` (required) | `(open: boolean) => void` |  |  |
| `children` (required) | `React.ReactNode` |  |  |
| `footer` | `React.ReactNode` |  |  |

<!-- options:end -->

What each option does:

- `label`: the name of the menu, such as "Board settings". It is the heading of the panel and part of the gear's name for screen readers.
- `advanced`: which mode the screen is in. It sets the mark beside the gear.
- `open` and `onOpenChange`: you hold whether the menu is open.
- `children`: the rows. Use `SettingsSwitch` and `SettingsAction`.
- `footer`: optional content under the rows, such as a short note.

On a screen 640 pixels wide or more, the menu is a panel 304 pixels wide under the gear. Below that it is a sheet across the bottom of the screen with a Done button.

## Samples

| Sample | Shows |
| --- | --- |
| `simple` | A screen in Simple mode, with three switches, one action and a footer |
| `advanced` | The same screen in Advanced mode |

Press the gear to open the menu. Change the catalogue to phone width to see the sheet.

## Rules

1. **One gear per screen,** at the end of the screen's header. A screen is one page of the app: everything shown at one address, with its tabs and side panels. A dialog over it is not a new screen.
2. **Fill it only with `SettingsSwitch` and `SettingsAction` rows.** Other controls will not line up, and will be too small on a phone.
3. **`advanced` shows the mode; it does not change it.** Put a `SettingsSwitch` for the mode inside the menu, as the samples do.
4. **Settings take effect at once.** There is no Save. The Done button on a phone only closes the sheet.
5. **A `TooltipProvider` must be above it.** The gear has a tooltip on wide screens.
6. **Name it for the screen:** "Board settings", not "Settings".
7. **Never put a warning, an error or anything the person must see inside.**
