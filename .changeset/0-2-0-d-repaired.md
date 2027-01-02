---
"@8gn1/ui": patch
---

**What was wrong in 0.1.1 and is right now.** You change nothing for these.

- `Progress` with `max` draws the right share (`value={100} max={200}` drew a full bar), and a `value` outside 0 to `max` is read as the nearest end.
- `Avatar` is read by its `aria-label` or `alt`, and keeps its letters on one line. The bars of `Progress` are seen with forced colours.
- A server page of an app with server components builds with `ConfirmDialog` and `Switch`.
- On React 18, a closing `Collapse` can no longer be tabbed into, and `ToasterProvider` no longer warns about `useLayoutEffect` on a server.
- A `Dialog` or `ConfirmDialog` opened with `open`, without a trigger, gives the focus back when it closes.
- A date typed with a year one digit too long no longer reaches your `format`, and a date shows that it has the focus, also in Safari.
- A long word breaks and stays inside a dialog, a card and an empty state.
- With large text on a phone, the buttons of a dialog and of a card's foot wrap and no longer leave it.
- The muted words of a table row under the pointer can be read.
- The light theme keeps the browser's own controls light on a device set to dark.
- With forced colours a `Switch`, the chosen tab, segment and page, the buttons, an invalid field and a `Skeleton` can be seen.
