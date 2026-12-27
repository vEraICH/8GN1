# ConfirmDialog

## Purpose

Asks the person to confirm one action before it happens.

## Use when

- An action cannot be undone, or is costly to undo: delete, remove a member, send to many people, close an account.

## Do not use when

- The action is easy to undo. Do it, and offer Undo in a toast.
- The person must choose between several options. Build the [Choose and confirm](../../blocks/choose-and-confirm/choose-and-confirm.md) block.
- You need a field or other content in the window. Use `Dialog`.

## Options

<!-- options:start -->

### ConfirmDialog

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `open` (required) | `boolean` |  |  |
| `onOpenChange` (required) | `(open: boolean) => void` |  | Called with false for Cancel, Escape and a click outside. Not called while `busy`: a request already sent is not taken back. |
| `title` (required) | `string` |  | The question, naming what is about to happen: "Remove Ines Ferrer?". |
| `description` (required) | `React.ReactNode` |  | What it does, and what it cannot undo. |
| `confirmLabel` (required) | `string` |  | The verb on the confirming button: "Remove member". |
| `busyLabel` | `string` |  | The confirming button while the request is out; defaults to `confirmLabel`. |
| `destructive` | `boolean` | `true` | The confirming button's look: true (the default) for an action that ends something; false for a plain primary. |
| `busy` | `boolean` | `false` |  |
| `cancelLabel` | `string` | `"Cancel"` |  |
| `onConfirm` (required) | `() => void` |  | Sent only from the confirming button. The caller closes the dialog when its request is done. |

<!-- options:end -->

What each option does:

- `open` and `onOpenChange`: you hold whether the dialog is open. `onOpenChange(false)` is called when the person cancels, presses Escape or presses outside.
- `title`: the question, ending in a question mark.
- `description`: what will happen. A string, or richer content such as a list.
- `confirmLabel`: the words on the confirm button.
- `onConfirm`: called when the person confirms. Close the dialog yourself when the action is done.
- `destructive`: on by default, which makes the confirm button red. Set it to `false` for an action that does not destroy anything.
- `busy` and `busyLabel`: while the action runs, both buttons are disabled, the dialog cannot be dismissed, and the confirm button shows `busyLabel`.
- `cancelLabel`: the words on the cancel button.

## Samples

| Sample | Shows |
| --- | --- |
| `destructive` | The default, for a destructive action |
| `notDestructive` | An action that does not destroy anything |
| `withList` | A description that is a list of what will happen |
| `busy` | The state while the action runs |

## Rules

1. **The title names the action and its object as a question:** "Delete this project?". Not "Are you sure?".
2. **`confirmLabel` repeats the action:** "Delete project". Not "OK" or "Yes". The person should be able to read only the button and know what it does.
3. **The description says what is lost and whether it can be undone.**
4. **Cancel has the focus when the dialog opens,** so pressing Enter by habit does not confirm. Do not move it.
5. **Set `busy` while `onConfirm` is working,** so the action cannot be sent twice.
6. **Leave `destructive` on unless the action destroys nothing.**
