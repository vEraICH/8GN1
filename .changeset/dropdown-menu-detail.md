---
"@8gn1/ui": minor
---

`DropdownMenuItem`, `DropdownMenuSwitchItem` and `DropdownMenuRadioItem` have a new option, `detail`: one short line under the item's words that says what it does.

- **An item without `detail` is drawn as before.** Nothing to change.
- A screen reader hears it as the item's description, after its name. Typing to find an item goes by its words only. A test that reads the item's `textContent` sees the detail too.
- The item grows by the line: in compact from 31 to 47 pixels, in comfortable from 33 to 49, and on a phone from 53 to 59. A menu with details may be wider, up to its greatest width, where the detail then wraps.
- With an icon, write the icon first and the words right after it, as in `<PencilIcon />Rename`: then the detail starts under the words.
