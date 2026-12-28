---
"@8gn1/ui": minor
---

`HoverCard`, `Tooltip` and `Hint` stand on the browser's own popover and on 8GN1's own code, and move to the foundations. Two dependencies fewer. Corners follow the corner dial, the text has a size from the theme, and both take the density of the region their control is in.

Changed for a client:

- **Options that go.** `HoverCardContent` and `TooltipContent` (and so `Hint`): `alignOffset`, `arrowPadding`, `asChild`, `avoidCollisions`, `collisionBoundary`, `collisionPadding`, `forceMount`, `hideWhenDetached`, `sticky`, `updatePositionStrategy`, and the hooks `onEscapeKeyDown` and `onPointerDownOutside`. `HoverCardContent` also: `onFocusOutside` and `onInteractOutside`. `TooltipProvider` and `Tooltip`: `disableHoverableContent`. To keep one open, control it with `open`.
- **CSS variables that go.** Everything that begins with `--radix-hover-card-` or `--radix-tooltip-`.
- **Sizes.** A hover card is 80 steps wide: 300 pixels in compact, 350 in comfortable. It was 298. A tooltip is at most 64 steps wide: 240 or 280. It was 248.
- **A finger opens neither,** in every browser. In some, a tap opened them before.
- **A tooltip stays for 120 milliseconds when the pointer leaves,** so that it can be reached. Another tooltip closes it sooner.
- **One press of Escape closes only the tooltip or the card,** and leaves a dialog around it open.
- **The pointer opens them when it moves on the control,** not when the control scrolls under a pointer that is still.
- **In our dialogs** they are drawn whole, and the pointer can go onto the card.
- **The closing movement** plays in Chromium only. Elsewhere they are gone at once.
- **In a browser without the popover feature** (iOS before 17, Chrome before 114, Firefox before 125) they open in a plain way: no movement, the density of the page, and in a dialog the pointer cannot go onto them.
