# Dialog

## Purpose

Shows a small window over the page for one focused task, and holds the person there until they finish or dismiss it.

## Use when

- A short task needs the person's full attention and must be finished or cancelled: create something with one or two fields, rename, pick an option.
- The content fits in a narrow window, at most about 450 pixels wide.

## Do not use when

- You are asking "are you sure?" before one action. Use `ConfirmDialog`, which is this dialog already laid out.
- The content is large: a whole record, a long form, a document. Use `Modal`.
- The content is a small panel tied to the control that opened it, and the page behind can stay usable. Use `Popover`.
- You are telling the person something happened. Use a toast.

## Options

<!-- options:start -->

### DialogHeader

No options of its own. It accepts the attributes of the element it renders.

### DialogFooter

No options of its own. It accepts the attributes of the element it renders.

### Dialog

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `children` | `React.ReactNode` |  |  |
| `defaultOpen` | `boolean` |  |  |
| `modal` | `boolean` |  |  |
| `onOpenChange` | `(open: boolean) => void` |  |  |
| `open` | `boolean` |  |  |

### DialogTrigger

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |

### DialogClose

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |

### DialogContent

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

### DialogTitle

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |

### DialogDescription

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |

<!-- options:end -->

How the parts fit:

- `Dialog` is the root. Leave it alone to let it manage itself, or control it with `open` and `onOpenChange`.
- `DialogTrigger` wraps the control that opens it. Use `asChild` so your own `Button` is the trigger.
- `DialogContent` is the window. It puts itself over the page with a dimmed backdrop.
- `DialogHeader` holds `DialogTitle` and `DialogDescription`.
- `DialogFooter` holds the actions, right-aligned.
- `DialogClose` wraps any control that should close the dialog. Use `asChild` here too.

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | A title, a description and two actions |
| `withForm` | A dialog holding a short form |

Each sample shows a button; the dialog opens when it is pressed.

## Rules

1. **Every dialog has a `DialogTitle`.** It is what a screen reader announces when the dialog opens. If the design shows no title, still include one and hide it visually.
2. **Put the main action last in `DialogFooter`,** with Cancel before it. Cancel is `variant="ghost"`.
3. **One main action.** Follow `Button`'s rule: at most one primary button.
4. **Escape and a press outside close the dialog.** Do not disable that unless work would be lost; if work would be lost, ask before closing.
5. **Do not open a dialog from inside a dialog.** Replace the content, or finish the first task first.
6. **Do not set a height.** A dialog taller than the screen scrolls inside itself, so its footer stays reachable on a phone. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
7. **Do not restyle with `className`.** Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
