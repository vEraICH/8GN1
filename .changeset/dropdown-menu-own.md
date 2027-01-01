---
"@8gn1/ui": minor
---

`DropdownMenu` stands on the browser's own popover and on 8GN1's own code, and moves to the foundations. One dependency fewer. New: `DropdownMenuSwitchItem`, a setting that is on or off, with `checked` and `onCheckedChange`. The menu stays open while it is turned.

Changed for a client:

- **Options that go.** `DropdownMenu`: `modal` and `dir`. `DropdownMenuContent`: `alignOffset`, `arrowPadding`, `asChild`, `avoidCollisions`, `collisionBoundary`, `collisionPadding`, `forceMount`, `hideWhenDetached`, `loop`, `sticky`, `updatePositionStrategy`, and the hooks `onCloseAutoFocus`, `onEscapeKeyDown`, `onFocusOutside`, `onInteractOutside` and `onPointerDownOutside`. `DropdownMenuItemIndicator`: `forceMount`. `asChild` stays on `DropdownMenuTrigger` and `DropdownMenuItem` and goes from the other parts.
- **In place of the hooks.** To keep the menu open after a choice, prevent the event of `onSelect`, as before. To send the focus somewhere else, focus it in `onSelect`: the menu leaves it there. To refuse to close, control it with `open` and `onOpenChange`.
- **CSS variables that go.** Everything that begins with `--radix-dropdown-menu-`.
- **The menu lies in the page beside its trigger,** not at the end of it. Do not put a `DropdownMenu` in a paragraph.
- **The press that opens the menu is a click like any other.** `onClick` on the trigger runs for it, and so does `onClick` on what is around the menu, a `TableRow` for example. Before, only a choice did that. Stopping the click on `DropdownMenuContent` is not enough any more: stop it on the cell around the menu.
- **A `Dialog` written inside the menu closes with it at once.** Put it beside the `DropdownMenu` and open it from `onSelect`.
- **`MENU_PANEL_CLASS`** has the new look too, and its least width goes from 176 to 192 pixels.

What a person can notice:

- **The page behind stays alive.** It scrolls while a menu is open, and the menu follows its trigger. A press outside closes the menu and does its own work too: one press where there were two.
- **It opens when the press ends,** and not when it begins. To press, drag to an item and let go no longer chooses it.
- **Up on the trigger** opens the menu on its last item.
- **After a press on an empty place** outside, the focus does not go back to the trigger, except in a dialog and in the popover around the menu.
- **Tab closes the menu** and goes on from the trigger. It did nothing before.
- **A key that is held down** opens a menu or chooses once.
- **The look.** The lighter border, corners that follow the corner dial, the density of the region its trigger is in, and the switch of `Switch`. On a phone the items are taller and their text is one step larger. A disabled item shows the cursor that says so.
- **The closing movement** plays in Chromium only. Elsewhere the menu is gone at once.
- **In a browser without the popover feature** (iOS before 17, Chrome before 114, Firefox before 125) the menu opens in a plain way: no movement, and a box that cuts off what is in it may cut the menu too.
