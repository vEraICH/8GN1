---
"@8gn1/ui": minor
---

`Popover` stands on the browser's own popover and on 8GN1's own code, and moves to the foundations. One dependency fewer. Its border is the lighter one, its corners follow the corner dial, and its panel has the density of the region its trigger is in.

Changed for a client:

- **Options that go.** `Popover`: `modal`. `PopoverAnchor`: `virtualRef`. `PopoverContent`: `alignOffset`, `arrowPadding`, `asChild`, `avoidCollisions`, `collisionBoundary`, `collisionPadding`, `deferPointerDownOutside`, `forceMount`, `hideWhenDetached`, `sticky`, `updatePositionStrategy`, and the hooks `onCloseAutoFocus`, `onEscapeKeyDown`, `onFocusOutside`, `onInteractOutside` and `onPointerDownOutside`. To keep a panel open, control it with `open` and refuse in `onOpenChange`.
- **CSS variables that go.** Everything that begins with `--radix-popover-`.
- **The panel lies in the page beside its trigger,** not at the end of it. Do not put a `Popover` in a paragraph. A field in the panel belongs to the form around it and is sent with it.
- **Tab past the last control** leaves the panel and closes it. It went round to the first before.
- **The closing movement** plays in Chromium only. Elsewhere the panel is gone at once.
- **In a browser without the popover feature** (iOS before 17, Chrome before 114, Firefox before 125) the panel opens in a plain way: no movement, and a box that cuts off what is in it may cut the panel too.
