---
"@8gn1/ui": minor
---

`Dialog` and `ConfirmDialog` stand on the browser's own `<dialog>` and on 8GN1's own code. `Modal` is now the large size of `Dialog`. The package no longer installs anything from Radix, nor `class-variance-authority`.

**`Modal` goes.** Its six names have one place each in `Dialog`:

| Before | Now |
| --- | --- |
| `Modal` | `Dialog` |
| `ModalTrigger` | `DialogTrigger` |
| `ModalContent` | `DialogContent size="lg"` |
| `ModalTitle` | `DialogTitle` |
| `ModalDescription` | `DialogDescription` |
| `ModalClose` | `DialogClose` |

Before:

```tsx
<Modal open={open} onOpenChange={setOpen}>
  <ModalContent>
    <div className="flex items-start justify-between border-b border-border p-5">
      <div>
        <ModalTitle>Redraw the harbour map</ModalTitle>
        <ModalDescription>Task 18</ModalDescription>
      </div>
      <ModalClose asChild>
        <Button variant="ghost">Close</Button>
      </ModalClose>
    </div>
    <div className="min-h-0 flex-1 overflow-y-auto p-5">…</div>
    <div className="flex justify-end border-t border-border p-3">…</div>
  </ModalContent>
</Modal>
```

Now:

```tsx
<Dialog open={open} onOpenChange={setOpen}>
  <DialogContent size="lg">
    <DialogHeader>
      <DialogTitle>Redraw the harbour map</DialogTitle>
      <DialogDescription>Task 18</DialogDescription>
    </DialogHeader>
    <div className="min-h-0 flex-1 overflow-y-auto p-5">…</div>
    <DialogFooter>…</DialogFooter>
  </DialogContent>
</Dialog>
```

`lg` has its own close button in the corner, so take yours out of the header. `closeLabel` is what a screen reader calls it.

New: `size` on `DialogContent`: `sm` for a short question, `md` (the default, today's Dialog) and `lg`.

Changed for a client:

- **Options that go.** `Dialog`: `modal`. A dialog always stops the page behind it. `DialogContent`: `asChild`, `deferPointerDownOutside`, `forceMount`, `onFocusOutside`, `onInteractOutside` and `onPointerDownOutside`.
- **In place of the hooks.** To refuse to close, control the dialog with `open` and `onOpenChange`, and leave `open` as it is. `onEscapeKeyDown`, `onOpenAutoFocus` and `onCloseAutoFocus` stay.
- **`DialogContent` draws a `<dialog>`,** so its ref is an `HTMLDialogElement`. The backdrop is a part of it (`::backdrop`), not an element beside it.
- **The dialog lies at the end of the page** and takes the density and the theme of the page, also when it is written in a region with its own.
- **A missing `DialogTitle` no longer gives a warning in the console.** The checker reports it, as before.
- **Your tests** find what they found: `role="dialog"`, its name and its description. In a test browser without `showModal()`, such as jsdom, everything beside the dialog gets `aria-hidden`, as before.

What a person can notice:

- **A line above the buttons** in every dialog, `ConfirmDialog` too. It goes from edge to edge.
- **The rest of the look.** Corners that follow the corner dial, the dialog border of the foundations and no shadow, and the title in the typeface of the text.
- **It closes with a short movement.** Before, it was gone at once. While it moves it takes no press. With reduced motion there is none.
- **The Tab key** goes on from the last control to the browser's own bar and then back into the dialog. It never reaches the page behind.
- **One press or one Escape closes one thing:** first the menu or the popover that is open in the dialog, then the dialog.
- **A press on the backdrop** closes when it ends, not when it begins, and only when it also began there. Marking text and letting go beside the dialog no longer closes it.
- **On a phone** the dialog moves up and becomes lower while the keyboard is there, and the page behind stays still under a finger. The back gesture on Android closes the dialog.
- **The width follows the density:** 420 pixels compact, as before, and 490 comfortable.
