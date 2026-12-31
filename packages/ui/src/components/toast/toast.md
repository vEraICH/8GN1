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
| `children` | `React.ReactNode` |  |  |
| `duration` | `number` | `4000` | How long a toast stays, in milliseconds. |

### ToastViewport

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `hotkey` | `string[]` | `["F8"]` | The keys that bring the focus to the toasts, as `event.code` or as `altKey`, `ctrlKey`, `metaKey`, `shiftKey`. |
| `label` | `string` | `"Notifications ({hotkey})"` | What a screen reader calls the place of the toasts. `{hotkey}` becomes the keys. |

### Toast

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `variant` | `'default' \| 'ok' \| 'warn' \| 'danger'` | `"default"` | What kind of message it is. `danger` is said at once, and is never hidden behind another. |
| `open` | `boolean` |  | Whether it is there, when you keep the state yourself. Use it with `onOpenChange`. |
| `defaultOpen` | `boolean` | `true` | Whether it is there at first, when `Toast` keeps the state. |
| `onOpenChange` | `(open: boolean) => void` |  | Called when it leaves: its time is over, or a person sent it away. |
| `duration` | `number` | `4000` | How long this one stays, in milliseconds. `Infinity` is until it is closed. |

### ToastTitle

No options of its own. It accepts the attributes of the element it renders.

### ToastDescription

No options of its own. It accepts the attributes of the element it renders.

### ToastAction

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `altText` (required) | `string` |  | What a screen reader says in place of the button's words: how to do the same in another way. |
| `asChild` | `boolean` |  | Put the button's look on the one element inside it, such as a link. |

### ToastClose

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` |  | Use the one child element as the button that closes, instead of a plain button around it. |

<!-- options:end -->

## Composition

```
ToastProvider                  once, around everything
├── Toast                      one message, as many as there are, anywhere in the provider
│   ├── ToastTitle             what happened, one
│   ├── ToastDescription       a second line, none or one
│   ├── ToastAction            the one thing it offers to do, none or one
│   └── ToastClose             around a button that closes it, one, with `asChild`
└── ToastViewport              where they appear, one
```

How the parts fit:

- `ToastProvider` goes around everything. `duration` is how long a toast stays, in milliseconds.
- `ToastViewport` is where toasts appear: at the bottom right of the window, 420 pixels wide (360 in a compact region), and over the whole width on a phone. The browser draws it above everything else. While a dialog is open it goes into that dialog by itself, so that a toast can be seen and pressed there.
- `Toast` is one message. `variant` is its tone: `default`, `ok`, `warn` or `danger`. Control it with `open` and `onOpenChange`.
- With forced colours (Windows' contrast themes) the dot's colour says nothing, so the tone's drawing stands in its place, the same as a `Banner`'s: a circle with "i" for `default`, a circle with a tick for `ok`, a triangle for `warn`, an octagon for `danger`.
- `ToastTitle` is the message. `ToastDescription` is an optional second line.
- `ToastAction` is the one optional action, on the right in the row of the title. On a phone it goes below when the title is too long to stand beside it. `altText` is required: it tells a screen reader user how to do the same thing another way.
- `ToastClose` wraps a control that dismisses the toast. It has no look of its own: put a small `Button` with `variant="ghost"` and `iconOnly` in it.

## Several toasts

- **They stand in a pile.** The newest is whole and in front. The others show only an edge behind it, two edges at most.
- **The pile opens into a list** when a person points at it, taps it or brings the focus to it with a key. It closes when they leave it, tap beside it or press Escape. A tap on a button of the front one does only what the button does.
- **A `danger` toast is never in the pile.** It stands whole, just above, until it leaves.
- **These parts have no limit.** The three at most belong to `ToasterProvider`. In a host of your own, close the oldest yourself.
- **Many failures can be higher than a low window,** and then the first ones are cut off at the top. Show one toast that counts them.
- **The clock** of each toast waits while the pile is open, while a person points at it or has the focus in it, and while they have left the window.

## Keys and screen readers

- F8 brings the focus to the toasts. Another key: `hotkey` on `ToastViewport`.
- Escape closes the toast that has the focus. With the focus on the pile itself it closes the pile and gives the focus back. It does not close a dialog behind it at the same time.
- A screen reader says each toast once, when it comes, also one that stands behind. `danger` interrupts; the others wait for a pause. One that becomes `danger`, or stops being it, is said again.
- When the toast with the focus closes, the focus goes back to where it was.
- A finger pushes a toast away to the right. A mouse does not: it can mark the words.

## Samples

| Sample | Shows |
| --- | --- |
| `tones` | The four tones |
| `withDescription` | A title and a second line |
| `withAction` | One action |
| `longTitle` | A title too long to stand beside the action |

Each sample has a viewport of its own in the page flow, so that they can be read one under another. In an app there is one. For several toasts together, see the samples of `toaster`.

## Rules

1. **Reach for `useToast` first.** Use these parts only when the ready-made host cannot do what you need.
2. **One `ToastViewport` in the app.**
3. **The title is one short sentence saying what happened:** "Project created". No full stop.
4. **Tone follows meaning:** `ok` for something that worked, `warn` for something to know about, `danger` for something that failed, `default` for the rest. Never use tone for decoration.
5. **At most one action,** and nothing the person cannot do some other way. A toast leaves by itself and may be missed.
6. **Do not restyle `Toast` with `className`.** Keep the `data-8gn1-toast` attribute it sets; its movement hangs on it. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
7. **Use `danger` only for a failure.** It is never hidden behind another toast and it interrupts a screen reader. Many of them cover the page.
