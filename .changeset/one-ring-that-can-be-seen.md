---
"@8gn1/ui": minor
"@8gn1/plugin-markdown": minor
---

The ring that shows where the keyboard is can be seen. It was the brand's colour at a third of its strength, about 1.6 to 1 on white and 1.5 to 1 in dark. Now it is 6 to 1 or better on the theme's own surfaces.

| | Before | Now |
|---|---|---|
| Colour, `--ring` | `#6E4FD455`, dark `#7C5CE055` | `var(--accent-text)`, which follows `--brand-accent` |
| Around a part | 2px, touching it | 2px, standing 2px off it: 4px of room |
| A part that is not valid | `danger` at 30% | `--danger-text` |
| The edge of a field with the focus (`Input`, `DateField`, `Combobox`, the Markdown editor) | turned to the brand's colour | stays grey; the red edge of an invalid field stays |
| In a menu and in the list of a `Combobox` or a `PeoplePicker`, the entry where the keyboard is | a fill of 4% | the fill, and a 2px ring inside the entry (red on a red entry). The pointer gives the fill alone, as before |
| The entry in the editor's list of `/` | a fill | the fill and the same ring |

**What you may need to do**

- **If you set `--ring` yourself, delete it.** Your value still wins, and with the old third your ring stays faint. It is then all that a field shows, because its edge no longer changes. Set `--brand-accent` and nothing more.
- If a box of yours cuts what is inside it (`overflow: hidden` or `auto`), the ring of a part within 4px of its edge is cut, where 2px were enough before. Give it 4px of room, or put `focus-ring-inside` on the part.
- A very light brand colour, such as a yellow or a pale blue, still gives a ring under 3 to 1 on the light theme. Set `--ring` to a darker shade of it there.

A `Collapse` that is open leaves 4px more around what is in it while the keyboard is there, so that the ring of a part at its edge is whole; nothing moves. In the shell's side list, a place and a section have the ring inside their edge. On a phone, a link in the shell's top bar is as high as its words while the keyboard is on it; nothing moves. The side navigation in Firefox, while it scrolls, the phone's drawer in Safari, the content of a `Tabs` and a link in written Markdown showed the browser's own ring; now they show ours. With forced colours the ring takes the system's colour as before, and now stands off the part.

Pictures of your own that show a focus change.
