# Toaster

## Purpose

Shows a short message at the bottom right of the window from anywhere in the app, with one function call.

## Use when

- Something the person did has finished, and they should know: saved, copied, created, sent.
- Something failed in the background and there is no better place on the page to say so.
- An action can be undone, and you want to offer Undo for a few seconds.

## Do not use when

- The person must read or answer the message. A toast leaves after four seconds. Use `ConfirmDialog`, or put the message on the page.
- The message is about one field in a form. Use `Field`'s `error`.
- Nothing happened that the person cannot already see. Do not confirm the obvious.

## Options

<!-- options:start -->

### ToasterProvider

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `children` (required) | `React.ReactNode` |  |  |

<!-- options:end -->

How to use it:

- Mount `ToasterProvider` once, around the app, above anything that might show a toast.
- In a component, call `const toast = useToast()`, then `toast({ title: "Link copied" })`.

What you can pass to `toast`:

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `title` (required) | `string` |  | The message |
| `description` | `string` |  | An optional second line |
| `variant` | `'default' \| 'ok' \| 'warn' \| 'danger'` | `'default'` | The tone |
| `action` | `{ label: string; onClick: () => void }` |  | One optional action. Pressing it runs `onClick` and closes the toast |

- **A toast stays four seconds,** and ten with an `action` (`ACTION_TOAST_MS`). The clock waits while a person points at it, has the focus in it or has left the window. Every toast has a close button, and a finger can push it away to the right.
- **Several toasts stand in a pile:** the newest is whole, the others show an edge. The pile opens into a list when a person points at it, taps it or presses F8. There are at most three; a further one sends the oldest away.
- **A `danger` toast is never hidden.** It stands whole above the pile and does not count. Many of them can be higher than a low window: show one that counts them.
- **It works over an open dialog.** Nothing to set.

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | A title only |
| `ok` | Something worked |
| `warn` | Something to know about, with a second line |
| `danger` | Something failed, with a second line |
| `withAction` | An Undo action |
| `several` | Three toasts in a pile. Point at it to open it |
| `failureStays` | A failure that stays whole above the pile |

Each sample shows a button; the toast appears at the bottom right of the window when it is pressed.

## Rules

1. **Mount `ToasterProvider` once,** at a level that outlives the screens that fire toasts. A toast fired just before a page change must still be seen.
2. **The title is one short sentence saying what happened:** "Project created". No full stop.
3. **Tone follows meaning:** `ok` for something that worked, `warn` for something to know about, `danger` for something that failed.
4. **Never put the only way to do something in a toast.** It may leave before the person reads it. An `action` is a shortcut, such as Undo.
5. **A failure toast says what to do next** in `description`.
6. **One toast per event.** Do not fire a toast for each item in a batch; fire one that counts them.
7. **`useToast` outside a `ToasterProvider` does nothing and gives no error.** If a toast does not appear, check the provider first.
