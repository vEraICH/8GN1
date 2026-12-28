---
"@8gn1/ui": minor
---

`Avatar`, `AvatarStack` and the three bars of `Progress` stand on 8GN1's own code, and move to the foundations. Two dependencies fewer.

**Search your code for `capacityTone` first.** Its answers have new names, the names of the theme's tones. TypeScript reports an old name; plain JavaScript says nothing, and the comparison is simply never true. Search for `"ok"`, `"warn"` and `"over"` beside it.

| Old | New |
|---|---|
| `capacityTone(…)` answers `"ok"` | `"success"` |
| `capacityTone(…)` answers `"warn"` | `"warning"` |
| `capacityTone(…)` answers `"over"` | `"danger"` |
| The colour `overload`: `bg-overload`, `text-overload`, `var(--overload)` | `danger`: `bg-danger`, `text-danger`, `var(--danger)`. It is the same colour in both themes. If your brand sets `--overload`, set `--danger` |
| The colour `overload-bg` | `danger-bg`, the same colour |
| `AvatarStack` has the role `group`, and its letters are read after its names | The role `img`, read once. A test that looks for the `group` must change |
| `AvatarStack label="6 people are watching"` beside the same words | `label=""`: nothing is read twice |
| `asChild` of `Avatar` and of `Progress` | Gone. It never worked: `Avatar` threw an error, and `Progress` drew a broken bar |
| `avatarVariants({ className })` | `cn(avatarVariants(), className)` |
| An agent's corner, 5 pixels | 3.75, and it follows the corner dial |
| Letters of 8, 9 and 11.25 pixels everywhere | The same in compact or with no region. In a comfortable region 9.33, 10.5 and 13.125: they grow with their disc |

**Put right**

- `Progress` with `max` draws the right share. `value={100} max={200}` said 50% and drew a full bar.
- A `value` outside 0 to `max` is read as the nearest end, as it is drawn. A screen reader was told that the amount is unknown.
- `Avatar` with `aria-label` is a picture with that name to a screen reader. The name stood on a plain element, where it may not be read.
- `Avatar` with a picture is read by its `alt` while the letters stand too, and not as two letters.
- The bars can be seen where the system forces its own colours. They were empty there.

**New for the checker:** `8gn1/avatar-letters` reports the classes `letters-sm`, `letters-md` and `letters-lg` on anything of yours. They are for the letters in an avatar and are no text size.

Each part writes its name on its element: `data-8gn1-avatar`, `data-8gn1-avatar-stack`, `data-8gn1-progress`, `data-8gn1-loading-bar`, `data-8gn1-workload`.
