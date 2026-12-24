# Popover

## Purpose

Shows a small panel next to the control that opened it, for content that is not a list of actions.

## Use when

- A control opens a few related settings or a small picker: filters, a colour choice, a date range.
- The page behind should stay visible, and pressing outside should simply close the panel.

## Do not use when

- The panel is a list of actions or choices. Use `DropdownMenu`, which adds the keyboard behaviour a menu needs.
- The panel only explains the control in a few words. Use `Hint`.
- The panel shows details when the pointer rests on something. Use `HoverCard`.
- The task must be finished or cancelled before going on. Use `Dialog`.

## Options

<!-- options:start -->

### Popover

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `children` | `React.ReactNode` |  |  |
| `defaultOpen` | `boolean` |  |  |
| `modal` | `boolean` |  |  |
| `onOpenChange` | `(open: boolean) => void` |  |  |
| `open` | `boolean` |  |  |

### PopoverTrigger

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |

### PopoverAnchor

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |
| `virtualRef` | `React.RefObject<Measurable>` |  |  |

### PopoverClose

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |

### PopoverContent

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `align` | `'center' \| 'start' \| 'end'` |  |  |
| `alignOffset` | `number` |  |  |
| `arrowPadding` | `number` |  |  |
| `asChild` | `boolean` |  |  |
| `avoidCollisions` | `boolean` |  |  |
| `collisionBoundary` | `Boundary \| Boundary[]` |  |  |
| `collisionPadding` | `number \| Partial<Record<Side, number>>` |  |  |
| `deferPointerDownOutside` | `boolean` |  | When `true`, a `'pointerdown'` event outside of the layered element will wait for the interaction's click event before dispatching, allowing third-party code to stop propagation of later events and cancel dismissal. |
| `forceMount` | `true` |  | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `hideWhenDetached` | `boolean` |  |  |
| `onCloseAutoFocus` | `FocusScopeProps['onUnmountAutoFocus']` |  | Event handler called when auto-focusing on close. Can be prevented. |
| `onEscapeKeyDown` | `(event: KeyboardEvent) => void` |  | Event handler called when the escape key is down. Can be prevented. |
| `onFocusOutside` | `(event: FocusOutsideEvent) => void` |  | Event handler called when the focus moves outside of the `DismissableLayer`. Can be prevented. |
| `onInteractOutside` | `(event: PointerDownOutsideEvent \| FocusOutsideEvent) => void` |  | Event handler called when an interaction happens outside the `DismissableLayer`. Specifically, when a `pointerdown` event happens outside or focus moves outside of it. Can be prevented. |
| `onOpenAutoFocus` | `FocusScopeProps['onMountAutoFocus']` |  | Event handler called when auto-focusing on open. Can be prevented. |
| `onPointerDownOutside` | `(event: PointerDownOutsideEvent) => void` |  | Event handler called when the a `pointerdown` event happens outside of the `DismissableLayer`. Can be prevented. |
| `side` | `'top' \| 'right' \| 'bottom' \| 'left'` |  |  |
| `sideOffset` | `number` | `4` |  |
| `sticky` | `'partial' \| 'always'` |  |  |
| `updatePositionStrategy` | `'optimized' \| 'always'` |  |  |

<!-- options:end -->

How the parts fit:

- `Popover` is the root. Leave it alone to let it manage itself, or control it with `open` and `onOpenChange`.
- `PopoverTrigger` wraps the control that opens it. Use `asChild`.
- `PopoverContent` is the panel. `side` (`top`, `right`, `bottom`, `left`) and `align` (`start`, `center`, `end`) place it against the trigger; it moves by itself to stay on screen. `sideOffset` is the gap, 4 pixels by default.
- `PopoverAnchor` places the panel against a different element than the trigger.
- `PopoverClose` wraps any control inside that should close the panel.

The panel has a 4 pixel inset and no size of its own. Setting a width and padding with `className` is expected here; it is the one styling the panel leaves to you.

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | A filter panel with three checkboxes and an Apply button |

The sample shows a button; the panel opens when it is pressed.

## Rules

1. **The trigger is a real control,** a `Button` through `asChild`, so the keyboard can open the panel.
2. **Keep the panel small.** If it needs a title, several sections or a scroll bar, it is a `Dialog`.
3. **Apply changes as they are made, or give one clear Apply button.** Do not leave the person guessing whether closing the panel saved anything.
4. **Give the panel a width and padding with `className`,** such as `w-56 p-3`. Change nothing else about its look. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
