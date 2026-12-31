# Forced colours

A person who cannot read low contrast can tell their system to use a few colours of their own for everything: Windows calls it a contrast theme. The browser then takes our fills and shadows away, every colour becomes one of the system's, and a see-through border turns solid.

**In forced colours, a state and a kind are said by something other than our colours: an edge, a shape, a weight, or the system's own pair of colours for it.**

Each part of the rule has one class in the theme. A class does nothing without forced colours, and `cn()` knows them.

| What must still be seen | How | Class |
|---|---|---|
| What is chosen, current, pressed, or where the keyboard is in a list | The system's pair for that: `Highlight` behind, `HighlightText` for the words | `forced-chosen` |
| That a control is a control | An edge | `forced-edge`; `forced-edge-2` for the main button and for an invalid field |
| A border that is only there for room | It takes the background's colour | `forced-no-edge` |
| A line or a mark that is a fill | It is drawn in the text's colour | `forced-line` |
| That something is not there yet | A dashed outline | `forced-waiting` |
| That something is disabled | The system's grey for the words, never fading | `forced-off`, written behind the state: `disabled:forced-off` |

And:

- **A tone is said by the words.** Where a part draws a mark for the tone, the mark has a shape for each tone and not only a colour. `Banner` and `Toast` draw theirs from one file, `packages/ui/src/lib/tone-sign.tsx`: a circle with "i", a circle with a tick, a triangle for a warning and an octagon for a danger.
- **A link and an `inline` button stay words.**
- **`forced-off` stands on the control, never on a group,** since all that is inside turns grey. Never `aria-disabled:forced-off` beside `forced-chosen`: the fill stays, and grey words on it cannot be read.
- **The focus ring is an outline,** never a shadow.
- **Hover is not asked,** except where the pointer and the keyboard move one mark in a list.
- **Nothing changes without forced colours.**

## How it is checked

`toldApart` in `packages/ui/screenshots/told-apart.ts` says whether a person could tell two things apart: ask it about the one with the state and one without, and about two that should look the same. It does not count a mark under 2 pixels, nor compare shapes: there, compare pictures, again with a control. The tests are `forced-chosen.spec.ts` and `forced-kinds.spec.ts`.

Safari has no forced colours. Chromium and Firefox only stand in for them: **nobody has looked at a contrast theme on Windows.**

The design and its reasons: [forced colours](../design/0.2.0-forced-colours.md).
