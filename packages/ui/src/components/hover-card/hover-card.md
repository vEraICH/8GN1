# HoverCard

## Purpose

Shows a card of details about a link or an item when the pointer rests on it.

## Use when

- A link or a row names something, and a glance at its details saves opening it: a task, a person, a file.
- The details are extra. The page works without them.

## Do not use when

- A few words are enough. Use `Hint`.
- The card has controls the person must use. Use `Popover`, which opens on a press and works on a phone.
- The details are needed to use the page. Show them on the page.

## Options

<!-- options:start -->

### HoverCard

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `children` | `React.ReactNode` |  |  |
| `closeDelay` | `number` | `120` |  |
| `defaultOpen` | `boolean` |  |  |
| `onOpenChange` | `(open: boolean) => void` |  |  |
| `open` | `boolean` |  |  |
| `openDelay` | `number` | `400` |  |

### HoverCardTrigger

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |

### HoverCardContent

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `align` | `'center' \| 'start' \| 'end'` | `"start"` |  |
| `alignOffset` | `number` |  |  |
| `arrowPadding` | `number` |  |  |
| `asChild` | `boolean` |  |  |
| `avoidCollisions` | `boolean` |  |  |
| `collisionBoundary` | `Boundary \| Boundary[]` |  |  |
| `collisionPadding` | `number \| Partial<Record<Side, number>>` |  |  |
| `forceMount` | `true` |  | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `hideWhenDetached` | `boolean` |  |  |
| `onEscapeKeyDown` | `DismissableLayerProps['onEscapeKeyDown']` |  | Event handler called when the escape key is down. Can be prevented. |
| `onFocusOutside` | `DismissableLayerProps['onFocusOutside']` |  | Event handler called when the focus moves outside of the `HoverCard`. Can be prevented. |
| `onInteractOutside` | `DismissableLayerProps['onInteractOutside']` |  | Event handler called when an interaction happens outside the `HoverCard`. Specifically, when a `pointerdown` event happens outside or focus moves outside of it. Can be prevented. |
| `onPointerDownOutside` | `DismissableLayerProps['onPointerDownOutside']` |  | Event handler called when the a `pointerdown` event happens outside of the `HoverCard`. Can be prevented. |
| `side` | `'top' \| 'right' \| 'bottom' \| 'left'` | `"bottom"` |  |
| `sideOffset` | `number` | `8` |  |
| `sticky` | `'partial' \| 'always'` |  |  |
| `updatePositionStrategy` | `'optimized' \| 'always'` |  |  |

<!-- options:end -->

How the parts fit:

- `HoverCard` is the root. `openDelay` is how long the pointer must rest before the card appears, 400 milliseconds by default, and `closeDelay` how long it stays after the pointer leaves, 120 milliseconds.
- `HoverCardTrigger` wraps the link or item. Use `asChild`.
- `HoverCardContent` is the card: 298 pixels wide, no padding, placed below the trigger and aligned to its start. `side`, `align` and `sideOffset` change the placement.

The card has no padding so that rows can run edge to edge. Add padding to the blocks you put inside.

## Samples

| Sample | Shows |
| --- | --- |
| `details` | A link in a sentence, with a card of details |

Rest the pointer on the link to see the card.

## Rules

1. **The trigger goes somewhere.** It is a link or a control that opens the full item, so a person who cannot hover still reaches the details.
2. **Nothing in the card is the only way to do something.** A hover card never appears on a touch screen.
3. **Keep the default open delay.** A card that appears at once flickers as the pointer crosses the page.
4. **Keep the card short:** a title and a few rows. No scrolling.
5. **Do not change its width.** If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
