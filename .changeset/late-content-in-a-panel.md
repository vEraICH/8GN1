---
"@8gn1/ui": patch
---

Content that loads late, such as a `React.lazy` part, now stays inside its panel. This holds for `HoverCard`, `Tooltip`, `DropdownMenu`, `Popover`, `Dialog`, `ConfirmDialog`, `Toast` and the list of a `Combobox`. Before, your own `Suspense` around the page caught it, and showed its fallback in place of the page until the content had come.

- **Your fallback is no longer shown for it.** Until the content has come, no panel is seen, and a `Toast` is not seen and its time does not run. For a spinner or other words there, put a `Suspense` of your own around the part, inside the panel.
- **While it loads,** the panel counts as open. Escape closes it, and it does not come later. A press elsewhere closes a `DropdownMenu` and a `Popover`. A press elsewhere does not close a `Dialog`.
- **A `Combobox` waits for all its items** before its list opens. Until then the field does not show the words of a chosen value.
- **A part that starts to load while its panel is already there** hides the whole panel until it has come. The focus then goes back to where it was. Give such a part its own `Suspense`, or show it in `startTransition`, and the panel stays.
- **A change to check, on React 19 with no `Suspense` anywhere:** an open `Dialog` whose new tab or section loads late was kept as it was until the new part came. It is now hidden until then. The same holds for every panel above. The way out is the same: a `Suspense` around the part, or `startTransition`.
- **A trap in your own tests:** a panel with such content is found only after the content has come.
