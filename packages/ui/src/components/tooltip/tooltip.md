# Tooltip

## Purpose

Shows a few words naming or explaining a control when the pointer rests on it or it takes the keyboard focus.

## Use when

- An icon-only button needs its name shown: use `Hint`.
- A control's label is short and a few more words would help.

## Do not use when

- The person must read it to use the page. A tooltip is hidden until asked for and never appears on a touch screen. Put the words on the page.
- The content is more than a short line, or has anything to press. Use `HoverCard` or `Popover`.
- The thing it would sit on is not a control: plain text or an icon that cannot take focus. Make it a control first, or show the words.

## Options

<!-- options:start -->

### TooltipProvider

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `children` (required) | `React.ReactNode` |  |  |
| `delayDuration` | `number` | `250` | The duration from when the pointer enters the trigger until the tooltip gets opened. |
| `disableHoverableContent` | `boolean` |  | When `true`, trying to hover the content will result in the tooltip closing as the pointer leaves the trigger. |
| `skipDelayDuration` | `number` | `400` | How much time a user has to enter another trigger without incurring a delay again. |

### Hint

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `label` (required) | `React.ReactNode` |  |  |
| `children` (required) | `React.ReactNode` |  |  |
| `align` | `'center' \| 'start' \| 'end'` | `"center"` |  |
| `alignOffset` | `number` |  |  |
| `aria-label` | `string` |  | A more descriptive label for accessibility purpose |
| `arrowPadding` | `number` |  |  |
| `asChild` | `boolean` |  |  |
| `avoidCollisions` | `boolean` |  |  |
| `collisionBoundary` | `Boundary \| Boundary[]` |  |  |
| `collisionPadding` | `number \| Partial<Record<Side, number>>` |  |  |
| `forceMount` | `true` |  | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `hideWhenDetached` | `boolean` |  |  |
| `onEscapeKeyDown` | `DismissableLayerProps['onEscapeKeyDown']` |  | Event handler called when the escape key is down. Can be prevented. |
| `onPointerDownOutside` | `DismissableLayerProps['onPointerDownOutside']` |  | Event handler called when the a `pointerdown` event happens outside of the `Tooltip`. Can be prevented. |
| `side` | `'top' \| 'right' \| 'bottom' \| 'left'` | `"top"` |  |
| `sideOffset` | `number` | `6` |  |
| `sticky` | `'partial' \| 'always'` |  |  |
| `updatePositionStrategy` | `'optimized' \| 'always'` |  |  |

### Tooltip

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `children` | `React.ReactNode` |  |  |
| `defaultOpen` | `boolean` |  |  |
| `delayDuration` | `number` | `250` | The duration from when the pointer enters the trigger until the tooltip gets opened. This will override the prop with the same name passed to Provider. |
| `disableHoverableContent` | `boolean` |  | When `true`, trying to hover the content will result in the tooltip closing as the pointer leaves the trigger. |
| `onOpenChange` | `(open: boolean) => void` |  |  |
| `open` | `boolean` |  |  |

### TooltipTrigger

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |

### TooltipContent

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `align` | `'center' \| 'start' \| 'end'` | `"center"` |  |
| `alignOffset` | `number` |  |  |
| `aria-label` | `string` |  | A more descriptive label for accessibility purpose |
| `arrowPadding` | `number` |  |  |
| `asChild` | `boolean` |  |  |
| `avoidCollisions` | `boolean` |  |  |
| `collisionBoundary` | `Boundary \| Boundary[]` |  |  |
| `collisionPadding` | `number \| Partial<Record<Side, number>>` |  |  |
| `forceMount` | `true` |  | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `hideWhenDetached` | `boolean` |  |  |
| `onEscapeKeyDown` | `DismissableLayerProps['onEscapeKeyDown']` |  | Event handler called when the escape key is down. Can be prevented. |
| `onPointerDownOutside` | `DismissableLayerProps['onPointerDownOutside']` |  | Event handler called when the a `pointerdown` event happens outside of the `Tooltip`. Can be prevented. |
| `side` | `'top' \| 'right' \| 'bottom' \| 'left'` | `"top"` |  |
| `sideOffset` | `number` | `6` |  |
| `sticky` | `'partial' \| 'always'` |  |  |
| `updatePositionStrategy` | `'optimized' \| 'always'` |  |  |

<!-- options:end -->

How the parts fit:

- `Hint` is the usual way. Wrap one control and pass `label`. `side` (`top` by default) and `align` place it. If `label` is empty, `Hint` shows the control alone, so a label that is sometimes missing needs no extra code.
- `TooltipProvider` must be somewhere above every tooltip, once, near the top of the app. It sets the delay before a tooltip appears: 250 milliseconds.
- `Tooltip`, `TooltipTrigger` and `TooltipContent` are the parts `Hint` is made of, for the rare case where you need them separately.

## Samples

| Sample | Shows |
| --- | --- |
| `hint` | `Hint` on an icon-only button |
| `below` | A tooltip placed below its control |
| `parts` | The three parts used directly |

Rest the pointer on a button, or move to it with the Tab key, to see its tooltip.

## Rules

1. **A tooltip adds to a control's name; it does not replace it.** An icon-only button still needs `aria-label`.
2. **Mount `TooltipProvider` once, near the top of the app.** A tooltip with no provider above it throws an error.
3. **Keep it to one short line,** a few words. No full stop.
4. **Wrap exactly one control,** and it must be able to take focus: a `Button`, a link, an input.
5. **Never put the only copy of important information in a tooltip.** People on phones will not see it.
6. **Do not restyle with `className`.** Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
