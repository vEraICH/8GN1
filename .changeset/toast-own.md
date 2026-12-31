---
"@8gn1/ui": minor
---

`Toast` and `ToasterProvider` stand on the browser's own popover and on 8GN1's own code, and move to the foundations. One dependency fewer. A toast can be seen and pressed above an open dialog. Several stand in a pile that opens into a list.

Changed for a client:

- **`useToast` and `ToasterProvider`** are called as before.
- **Options that go.** `ToastProvider`: `announcerContainer`, `label`, `swipeDirection` and `swipeThreshold`. `Toast`: `asChild`, `forceMount`, `type`, and the hooks `onEscapeKeyDown`, `onPause`, `onResume`, `onSwipeStart`, `onSwipeMove`, `onSwipeCancel` and `onSwipeEnd`. `ToastViewport`, `ToastTitle` and `ToastDescription`: `asChild`.
- **In place of `type`:** a `danger` toast is said at once, every other one when the screen reader pauses. Before, every toast interrupted.
- **`ToastViewport` lies in the browser's top layer.** To set it in the page flow, write `popover={undefined}` and `className="static"`.
- **The `ref` of `ToastViewport`** is a `div`, the region around both lists. Before, it was the `ol`.
- **Nothing has `role="status"` any more.** A toast is a plain `li`, and its words are said by a live region of their own. Find it in a test by its text or by `[data-8gn1-toast]`.
- **`ToastClose` has its place in the row of the title.** Take away classes that placed it in a corner, such as `absolute right-2 top-2`, and put a small `Button` in it with `asChild`.
- **Attributes that go:** everything that begins with `data-radix-toast-`, `data-swipe-direction`, and the CSS variables that begin with `--radix-toast-`.

What a person can notice:

- **Several toasts stand in a pile.** The newest is whole, the others show an edge. It opens for a pointer, a tap or F8, and no clock runs while it is open. There are at most three; a further one sends the oldest away.
- **A failure is never hidden.** It stands whole above the pile until it leaves.
- **The action stands on the right,** in the row of the title. On a phone it goes below when the title is too long.
- **The look.** 420 pixels wide in place of 300 (360 where the viewport stands in a compact region), and the whole width on a phone. The title and the second line are one size larger. The close button is a small `Button`.
- **Escape closes a toast only when the focus is in it.** Before, it closed one from anywhere. It does not close the dialog behind it in the same press.
- **A toast itself is no stop for the Tab key any more.** Its buttons are, and F8 brings the focus to all of them.
- **A mouse can mark the words.** Only a finger pushes a toast away.
- **When the last toast that had the focus closes,** the focus goes back to where it was. If that was in a menu or a popover, it goes to the button that opened it.
- **In a browser without the popover feature** (iOS before 17, Chrome before 114, Firefox before 125) a toast over a dialog stands at the edge of the dialog and not of the window.
