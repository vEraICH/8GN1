# Modal

## Purpose

Shows a large window over the page for a whole record or a long piece of content, close to the full screen.

## Use when

- The person opens one item to read or edit all of it without leaving the list behind it: a task, a document, a detailed form.
- The content needs width: several columns, a table, an editor.

## Do not use when

- The task is short and fits a narrow window. Use `Dialog`.
- You are asking for confirmation. Use `ConfirmDialog`.
- The content deserves its own address that can be shared or bookmarked. Make it a page.

## Options

<!-- options:start -->

### Modal

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `children` | `React.ReactNode` |  |  |
| `defaultOpen` | `boolean` |  |  |
| `modal` | `boolean` |  |  |
| `onOpenChange` | `(open: boolean) => void` |  |  |
| `open` | `boolean` |  |  |

### ModalTrigger

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |

### ModalClose

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |

### ModalContent

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |
| `deferPointerDownOutside` | `boolean` |  | When `true`, a `'pointerdown'` event outside of the layered element will wait for the interaction's click event before dispatching, allowing third-party code to stop propagation of later events and cancel dismissal. |
| `forceMount` | `true` |  | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `onCloseAutoFocus` | `FocusScopeProps['onUnmountAutoFocus']` |  | Event handler called when auto-focusing on close. Can be prevented. |
| `onEscapeKeyDown` | `(event: KeyboardEvent) => void` |  | Event handler called when the escape key is down. Can be prevented. |
| `onFocusOutside` | `(event: FocusOutsideEvent) => void` |  | Event handler called when the focus moves outside of the `DismissableLayer`. Can be prevented. |
| `onInteractOutside` | `(event: PointerDownOutsideEvent \| FocusOutsideEvent) => void` |  | Event handler called when an interaction happens outside the `DismissableLayer`. Specifically, when a `pointerdown` event happens outside or focus moves outside of it. Can be prevented. |
| `onOpenAutoFocus` | `FocusScopeProps['onMountAutoFocus']` |  | Event handler called when auto-focusing on open. Can be prevented. |
| `onPointerDownOutside` | `(event: PointerDownOutsideEvent) => void` |  | Event handler called when the a `pointerdown` event happens outside of the `DismissableLayer`. Can be prevented. |

### ModalTitle

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |

### ModalDescription

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |

<!-- options:end -->

How the parts fit:

- `Modal` is the root. Leave it alone to let it manage itself, or control it with `open` and `onOpenChange`.
- `ModalTrigger` wraps the control that opens it. Use `asChild`.
- `ModalContent` is the window: up to 1100 pixels wide and 88% of the screen tall. It is a column that does not scroll itself.
- `ModalTitle` and `ModalDescription` name the content.
- `ModalClose` wraps any control that should close it. Use `asChild`.

You lay out the inside. The `record` sample shows the usual three parts: a header with the title and a close button, a body that scrolls, and a footer.

## Samples

| Sample | Shows |
| --- | --- |
| `record` | A header, a scrolling body and a footer |

The sample shows a button; the modal opens when it is pressed.

## Rules

1. **Every modal has a `ModalTitle`.** It is what a screen reader announces when the modal opens.
2. **Give it a visible way to close,** a button wrapped in `ModalClose`. Escape and a press outside also close it, but a person on a phone needs a button.
3. **Make the body scroll, not the window.** Put `min-h-0 flex-1 overflow-y-auto` on the body so the header and footer stay in place.
4. **Do not open a modal from inside a modal.** A `ConfirmDialog` over a modal is the one exception.
5. **Do not set a width or height.** The modal sizes itself to the screen, including on a phone. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
