# DropdownMenu

## Purpose

Shows a list of actions or choices when a button is pressed.

## Use when

- A control has several actions and no room to show them all: the "more" button on a row, an account menu.
- The person picks one of several values from a button, such as a sort order, and the list should not take space until asked for.

## Do not use when

- There are only two or three actions and room for them. Show them as `Button`s.
- The choices are two to four views that should stay visible. Use `SegmentedControl`.
- The panel holds controls that are not menu items, such as checkboxes with an Apply button. Use `Popover`.
- The choice is a field in a form. Use `Select`.

## Options

<!-- options:start -->

### DropdownMenu

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `children` | `React.ReactNode` |  |  |
| `defaultOpen` | `boolean` |  |  |
| `dir` | `Direction` |  |  |
| `modal` | `boolean` |  |  |
| `onOpenChange` | `(open: boolean) => void` |  |  |
| `open` | `boolean` |  |  |

### DropdownMenuTrigger

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |

### DropdownMenuGroup

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |

### DropdownMenuRadioGroup

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |
| `onValueChange` | `(value: string) => void` |  |  |
| `value` | `string` |  |  |

### DropdownMenuContent

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `align` | `'center' \| 'start' \| 'end'` |  |  |
| `alignOffset` | `number` |  |  |
| `arrowPadding` | `number` |  |  |
| `asChild` | `boolean` |  |  |
| `avoidCollisions` | `boolean` |  |  |
| `collisionBoundary` | `Boundary \| Boundary[]` |  |  |
| `collisionPadding` | `number \| Partial<Record<Side, number>>` |  |  |
| `forceMount` | `true` |  | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `hideWhenDetached` | `boolean` |  |  |
| `loop` | `RovingFocusGroupProps['loop']` |  | Whether keyboard navigation should loop around |
| `onCloseAutoFocus` | `FocusScopeProps['onUnmountAutoFocus']` |  | Event handler called when auto-focusing on close. Can be prevented. |
| `onEscapeKeyDown` | `DismissableLayerProps['onEscapeKeyDown']` |  |  |
| `onFocusOutside` | `DismissableLayerProps['onFocusOutside']` |  |  |
| `onInteractOutside` | `DismissableLayerProps['onInteractOutside']` |  |  |
| `onPointerDownOutside` | `DismissableLayerProps['onPointerDownOutside']` |  |  |
| `side` | `'top' \| 'right' \| 'bottom' \| 'left'` |  |  |
| `sideOffset` | `number` | `4` |  |
| `sticky` | `'partial' \| 'always'` |  |  |
| `updatePositionStrategy` | `'optimized' \| 'always'` |  |  |

### DropdownMenuItem

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `variant` | `'destructive' \| 'default'` | `"default"` |  |
| `asChild` | `boolean` |  |  |
| `disabled` | `boolean` |  |  |
| `onSelect` | `(event: Event) => void` |  |  |
| `textValue` | `string` |  |  |

### DropdownMenuRadioItem

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |
| `disabled` | `boolean` |  |  |
| `onSelect` | `(event: Event) => void` |  |  |
| `textValue` | `string` |  |  |
| `value` (required) | `string` |  |  |

### DropdownMenuItemIndicator

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |
| `forceMount` | `true` |  | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |

### DropdownMenuLabel

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |

### DropdownMenuSeparator

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |

<!-- options:end -->

How the parts fit:

- `DropdownMenu` is the root. `DropdownMenuTrigger` wraps the button that opens it; use `asChild`.
- `DropdownMenuContent` is the panel. `side` and `align` place it against the trigger, and `sideOffset` is the gap.
- `DropdownMenuItem` is one action. `onSelect` runs when it is chosen. `variant="destructive"` makes it red. `disabled` greys it out.
- `DropdownMenuSeparator` draws a line between groups. `DropdownMenuLabel` is a small heading for a group. `DropdownMenuGroup` ties items together for a screen reader.
- `DropdownMenuRadioGroup` with `DropdownMenuRadioItem`s picks one of several. Give the group `value` and `onValueChange`. Put a `DropdownMenuItemIndicator` inside each item to show a tick on the current one.

## Samples

| Sample | Shows |
| --- | --- |
| `actions` | Plain items, a disabled item, a separator and a destructive item |
| `pickOne` | A labelled group that picks one of several, with a tick |

Each sample shows a button; the menu opens when it is pressed.

## Rules

1. **Put a destructive item last, after a separator.** It should be the hardest item to hit by accident.
2. **Use `onSelect`, not `onClick`,** so the item also works from the keyboard.
3. **A destructive item still confirms.** Open a `ConfirmDialog` from it.
4. **Label items with a verb:** "Rename", "Duplicate". For a group that picks one, label them with the values.
5. **Keep it to about eight items.** Group longer lists with separators and labels, or rethink the design.
6. **Do not put controls other than menu items inside.** That is a `Popover`.
7. **Do not restyle with `className`,** except `justify-between` on a radio item to push its tick to the right. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
