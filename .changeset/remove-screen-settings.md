---
"@8gn1/ui": minor
---

**Removed: `ScreenSettings`, `SettingsSwitch`, `SettingsAction` and `ModeMark`** (and the internal `SettingsRow`). Also their docs, `docs/screen-settings.md`, `docs/settings-switch.md`, `docs/settings-action.md`, `docs/settings-row.md` and `docs/mode-mark.md`, and their import paths under `components/`.

Build the **A screen's settings** block in their place, from `Button`, `DropdownMenu` and `Dialog`: `blocks/screen-settings/screen-settings.md` in the package. It is a recipe, so there is nothing to import.

| Old | New |
|---|---|
| `ScreenSettings` with `label` | The block: a gear `Button` with `aria-label`, a `DropdownMenu` |
| `open` and `onOpenChange` on `ScreenSettings` | Leave them out: the menu keeps this itself. `DropdownMenu` takes both, if you need them |
| `SettingsSwitch` with `title` and `detail` | `DropdownMenuSwitchItem` with its words and `detail` |
| `onChange` on `SettingsSwitch` | `onCheckedChange` |
| `SettingsSwitch sub` | Gone. Settings are flat |
| `SettingsAction` with `title`, `detail` and `onClick` | `DropdownMenuItem` with its words, `detail` and `onSelect`, which opens a `Dialog` beside the menu. The menu closes by itself |
| `advanced`, and `ModeMark` | Gone. A switch named for what it shows |
| `footer` | Gone |
| A sheet from the bottom on a phone, with Done | A menu with taller rows |

**What you have today and do not get from the block:** a sub-setting (`sub`), a note under the rows (`footer`), a mode and its mark beside the gear (`advanced`, `ModeMark`), the sheet from the bottom of a phone with its Done button, and the panel's own title ("Board settings" is now only the gear's name). The gear has no tooltip unless you add one. An item that opens something has no arrow at its end: say it in the words, such as "Choose columns".

**What looks different:** the gear is a square with only the drawing. On a phone it is drawn 30 pixels high, or 35 in a comfortable region, where it was 44. A finger still has 44: a small button reaches past its drawing. The menu is as wide as its words, where the panel was 304 pixels.

**What changes without an error:** a `detail` must now be one short line about what the item does, never a state such as "5 of 7 shown": a closed menu hides it. A screen that hydrates on a phone draws the same gear as at a desk. By keyboard, Up and Down go from one setting to the next, where it was Tab; Tab now closes the menu.

**What your tests notice:** the gear is a button with the name you give it, such as "Board settings", and no longer "Board settings. Simple mode". It opens a `menu`, not a `dialog`, and a setting is a `menuitemcheckbox`, not a `switch`. There is no "Done" button.

The lint settings no longer name `ModeMark`.
