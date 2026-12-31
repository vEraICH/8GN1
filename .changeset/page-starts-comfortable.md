---
"@8gn1/ui": minor
---

**A page starts comfortable, at every width.** A page without a `Density` used to be compact, on a phone too. It now has a sixth more room in every gap, padding and height. Text keeps its size. This works differently, without an error.

To keep the tight step, put it around your app. On a phone it is comfortable all the same, as every region is.

```tsx
<Density value="compact">
  <App />
</Density>
```

| Height in pixels, on a page without `Density` | 0.1.x | 0.2.0 | 0.2.0 in a compact region, at a desk |
|---|---|---|---|
| `Button`, `size="sm"` | 18.75 | 26.25 | 22.5 |
| `Button`, no size (`md`) | 22.5 | 35 | 30 |
| `Button`, `size="lg"` | 26.25 | 43.75 | 37.5 |
| `Input` | 32 | 35 | 30 |
| `Select` | 26.25 | 35 | 30 |

**What `Density` around the app does not reach.** A `Dialog` lies at the end of the page and takes the page's step, not the step of the region it is written in. So its buttons and fields are comfortable. A `Toast` in an open dialog is too.

**Other notes of this release.** Where one of them gives a size of room, or a height or width counted in steps, for a compact region or with no word of a region, the same thing on the page is a sixth more.

**Plug-ins.** `@8gn1/plugin-markdown` and `@8gn1/plugin-chart` are drawn with the same theme and have the same room.

**If your app has a step of its own** (`--spacing` in an `@theme` after our theme), the page keeps your step, as before. If that `@theme` stands **before** our theme, or is an `@theme default`, it no longer wins: move it after our theme, as a plain `@theme`.

**With text twice as large on a phone.** The added room would have made the page scroll sideways under a `Pagination`, and cut names in the drawer of `Shell`. At that size the two words of `Pagination` now take less room at their sides, and the strip beside the drawer is narrower. The label of a horizontal `Field` takes at most four tenths of the window, and a longer word in it breaks. At the usual size nothing differs, except that a word longer than its label column no longer lies under the value. `SegmentedControl` with three choices can now be wider than a phone at that size, as longer ones already were.
