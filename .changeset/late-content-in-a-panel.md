---
"@8gn1/ui": patch
---

Content that loads late, such as a `React.lazy` part, now stays inside its panel. This holds for `HoverCard`, `Tooltip`, `DropdownMenu`, `Popover`, `Dialog`, `ConfirmDialog`, `Toast` and the list of a `Combobox`. Before, your own `Suspense` around the page caught it, and showed its fallback in place of the page until the content had come.

- **Your fallback is no longer shown for it.** Until the content has come, no panel is seen, and a `Toast` is not seen and its time does not run. For a spinner or other words there, put a `Suspense` of your own around the part, inside the panel.
- **While it loads,** the panel counts as open. Escape closes it, and it does not come later. A press elsewhere closes a `DropdownMenu` and a `Popover`. A press elsewhere does not close a `Dialog`.
- **A `Combobox` waits for all its items** before its list opens. Until then the field does not show the words of a chosen value.
- **A part that starts to load while its panel is already there:**
  - an open `Dialog` stays on the screen as it was. What is in it cannot be used until the part has come, apart from the close button of `lg`. Escape, the way back of a phone, a press on the backdrop and that button still close it.
  - an open `Popover` stays as it was, with what was written in it. What is in it cannot be used until the part has come. A press beside it still closes it.
  - an open `DropdownMenu`, `HoverCard` or `Tooltip` is hidden until the part has come.
  - a second `Dialog` written inside the one that starts to load goes away and comes back. What was typed in it is lost. One written beside it stays as it was.
  - Give the part its own `Suspense` to show something in its place, or show it in `startTransition` to keep everything alive.
- **To check, on React 19 with no `Suspense` anywhere:** React kept an open `Dialog` fully alive while its new tab loaded. What is in it now cannot be used until then. The way out is the one above.
- **On React 18.3:** a `Popover` that a server drew open, on a page that sets state as it starts, is drawn anew and React logs an error.
- **A trap in your own tests:** a panel with such content is found only after the content has come.
