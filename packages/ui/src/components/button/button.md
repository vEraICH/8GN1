# Button

## Purpose

Starts an action when pressed.

## Use when

- The person does something: save, create, delete, open a dialog, submit a form.
- One action on the screen matters most. Give that one `variant="primary"` and keep the others quieter.
- The action destroys something. Use `variant="destructive"`, and confirm first with a `ConfirmDialog`.

## Do not use when

- The press only takes the person to another page. Use a link. If it must look like a button, wrap the link with `asChild` (see the `asLink` sample).
- The control switches a setting on or off. Use `Switch`.
- The control picks one of a few views or modes. Use `SegmentedControl`.
- The control opens a list of actions. Use `DropdownMenu` with a `Button` as its trigger.

## Options

<!-- options:start -->

### Button

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `variant` | `'primary' \| 'secondary' \| 'outline' \| 'ghost' \| 'destructive'` | `"primary"` |  |
| `size` | `'sm' \| 'md' \| 'lg' \| 'icon'` | `"md"` |  |
| `asChild` | `boolean` | `false` |  |

<!-- options:end -->

What each option does:

- `variant`: how much the button stands out. `primary` for the main action, `secondary` and `outline` for others, `ghost` for the quietest, `destructive` for an action that deletes.
- `size`: `sm`, `md` and `lg` are 20, 24 and 28 pixels tall at the default root size. `icon` is a 28 pixel square for a button with no text.
- `asChild`: apply the button's look to the single element inside it, such as a link, and render that element in place of a `<button>`.

`Button` also accepts every attribute of a native `<button>`, such as `disabled`, `type` and `onClick`.

## Samples

| Sample | Shows |
| --- | --- |
| `variants` | Every variant at the default size |
| `sizes` | The three text sizes |
| `disabled` | The disabled state in every variant |
| `withIcon` | An icon beside the label, and an icon-only button |
| `asLink` | A link styled as a button with `asChild` |

Start from the sample closest to what you need and change only the text and the handler.

## Rules

1. **At most one primary button in a view.** Two primary buttons leave the person guessing which matters. A view is what the person works in at one time: a page, or a dialog, modal or popover open over it. Each is its own view, so a page and the dialog over it may have one each.
2. **An icon-only button has an `aria-label`.** Without it a screen reader announces only "button".
3. **Use `size="icon"` only for a button with no text.** It is a fixed square and will clip a label.
4. **Set `type="button"` inside a form unless the button submits it.** A native button submits by default.
5. **Do not restyle with `className`.** Pick a variant and a size. If none fits, say so and propose a new variant. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
6. **Label a button that carries out an action with a verb that names the result:** "Save changes", "Delete project". Not "OK" or "Yes". A button that sets a format or a mode is named after it: "Bold", "Italic", "Bulleted list".
