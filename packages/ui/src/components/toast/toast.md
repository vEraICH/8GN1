# Toast

## Purpose

The parts a toast is built from: a short message that appears at the edge of the window and leaves by itself.

## Use when

- You are building your own toast host and need the parts.

Almost always you want `ToasterProvider` and `useToast` from `toaster` instead. They are these parts already assembled, with the queue, the timing, the close button and the motion done.

## Do not use when

- You only want to show a toast. Use `useToast`.
- The message must stay until the person has dealt with it. Show it on the page, or use `ConfirmDialog`.
- The message belongs to one field. Use `Field`'s `error`.

## Options

<!-- options:start -->

### ToastProvider

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `announcerContainer` | `Element \| DocumentFragment` |  | An optional container where the toast announcements should be appended. This is useful when working with focus traps or modal dialogs that make other elements inert. |
| `children` | `React.ReactNode` |  |  |
| `duration` | `number` |  | Time in milliseconds that each toast should remain visible for. |
| `label` | `string` |  | An author-localized label for each toast. Used to help screen reader users associate the interruption with a toast. |
| `swipeDirection` | `SwipeDirection` |  | Direction of pointer swipe that should close the toast. |
| `swipeThreshold` | `number` |  | Distance in pixels that the swipe must pass before a close is triggered. |

### ToastClose

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |

### ToastAction

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `altText` (required) | `string` |  | A short description for an alternate way to carry out the action. For screen reader users who will not be able to navigate to the button easily/quickly. |
| `asChild` | `boolean` |  |  |

### ToastViewport

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |
| `hotkey` | `string[]` |  | The keys to use as the keyboard shortcut that will move focus to the toast viewport. |
| `label` | `string` |  | An author-localized label for the toast viewport to provide context for screen reader users when navigating page landmarks. The available `{hotkey}` placeholder will be replaced for you. |

### Toast

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `variant` | `'default' \| 'ok' \| 'warn' \| 'danger'` | `"default"` |  |
| `asChild` | `boolean` |  |  |
| `defaultOpen` | `boolean` |  |  |
| `duration` | `number` |  | Time in milliseconds that toast should remain visible for. Overrides value given to `ToastProvider`. |
| `forceMount` | `true` |  | Used to force mounting when more control is needed. Useful when controlling animation with React animation libraries. |
| `onEscapeKeyDown` | `DismissableLayerProps['onEscapeKeyDown']` |  |  |
| `onOpenChange` | `(open: boolean) => void` |  |  |
| `onPause` | `() => void` |  |  |
| `onResume` | `() => void` |  |  |
| `onSwipeCancel` | `(event: SwipeEvent) => void` |  |  |
| `onSwipeEnd` | `(event: SwipeEvent) => void` |  |  |
| `onSwipeMove` | `(event: SwipeEvent) => void` |  |  |
| `onSwipeStart` | `(event: SwipeEvent) => void` |  |  |
| `open` | `boolean` |  |  |
| `type` | `'foreground' \| 'background'` |  |  |

### ToastTitle

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |

### ToastDescription

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  |  |

<!-- options:end -->

How the parts fit:

- `ToastProvider` goes around everything. `duration` is how long a toast stays, in milliseconds; `swipeDirection` is which way a swipe dismisses it.
- `ToastViewport` is where toasts appear: fixed to the bottom right of the window, 320 pixels wide. Render it once, inside the provider.
- `Toast` is one message. `variant` is its tone: `default`, `ok`, `warn` or `danger`. Control it with `open` and `onOpenChange`.
- `ToastTitle` is the message. `ToastDescription` is an optional second line.
- `ToastAction` is the one optional action. `altText` is required: it tells a screen reader user how to do the same thing another way.
- `ToastClose` wraps a control that dismisses the toast. It has no look of its own.

## Samples

| Sample | Shows |
| --- | --- |
| `tones` | The four tones |
| `withDescription` | A title and a second line |
| `withAction` | One action |
| `withClose` | A close button |

The samples set the viewport in the page flow so they can be read one under another. In an app it is fixed to the bottom right.

## Rules

1. **Reach for `useToast` first.** Use these parts only when the ready-made host cannot do what you need.
2. **One `ToastViewport` in the app.**
3. **The title is one short sentence saying what happened:** "Project created". No full stop.
4. **Tone follows meaning:** `ok` for something that worked, `warn` for something to know about, `danger` for something that failed, `default` for the rest. Never use tone for decoration.
5. **At most one action,** and nothing the person cannot do some other way. A toast leaves by itself and may be missed.
6. **Do not restyle `Toast` with `className`.** Keep the `data-8gn1-toast` attribute it sets; the entrance and exit motion hang on it. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
