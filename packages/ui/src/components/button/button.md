# Button

## Purpose

Starts an action when pressed.

## Use when

- The person does something: save, create, delete, open a dialog, submit a form.
- A details panel shows a property that is changed by picking, such as an owner or a status. Use `variant="inline"`, in a `Field orientation="horizontal"`, as the trigger of a `Popover` or a `DropdownMenu`.
- One action on the screen matters most. Give that one `variant="primary"` and keep the others quieter.
- A tool in a toolbar stays on or off, such as a preview or a ruler. Use `pressed`.
- The action destroys something. Use `variant="destructive"`, and confirm first with a `ConfirmDialog`.

## Do not use when

- The press only takes the person to another page. Use `Link`. If it must look like a button, wrap the link with `asChild` (see the `asLink` sample).
- The control switches a setting on or off. Use `Switch`. A tool in a toolbar is not a setting: there a `Button` with `pressed` is right.
- The control picks one of a few views or modes. Use `SegmentedControl`.
- The control opens a list of actions. Use `DropdownMenu` with a `Button` as its trigger.
- A value is typed, not picked: use `Input`. In a form that is submitted, use `Select`. A value that cannot be changed is plain text.

## Options

<!-- options:start -->

### Button

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `variant` | `'primary' \| 'secondary' \| 'outline' \| 'ghost' \| 'destructive' \| 'inline'` | `"primary"` | How much the button stands out. `inline` is a value that reads as text and opens a picker. |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` | `"md"` | Its height, the same name and height as every other control. |
| `iconOnly` | `boolean` | `false` | A square button for one icon and no text. Give it an `aria-label`. |
| `asChild` | `boolean` | `false` | Put the button's look on the one element inside it, such as a link. |
| `loading` | `boolean` | `false` | The action is running: a spinner takes the place of the words, the width stays, and presses do nothing. Not with `asChild`. |
| `pressed` | `boolean` |  | Given, the button is a switch that is on or off: it says so, and on it looks pressed. Only `ghost`, `secondary` and `outline` show it, so name one of them: the default does not. Not on a link. |

<!-- options:end -->

What each option does:

- `variant`: how much the button stands out. `primary` for the main action, `secondary` and `outline` for others, `ghost` for the quietest, `destructive` for an action that deletes, `inline` for a value that reads as text and opens a picker. An `inline` button takes the whole width it is given, its words start at the left and line up with plain text above and below, and it shows its frame only under the pointer, with keyboard focus and while what it opened is open. It is `type="button"`.
- `size`: `xs`, `sm`, `md` and `lg`. Every control in 8GN1 has the same four names, and one name is one height on all of them, so a `md` button beside a `md` field is the same height. The heights follow the density of the region: 21.875, 26.25, 35 and 43.75 pixels in comfortable, which is where a page starts, and 18.75, 22.5, 30 and 37.5 in compact at a desk.
- `iconOnly`: a square button for one icon and no text, as tall as its `size`.
- `asChild`: apply the button's look to the single element inside it, such as a link, and render that element in place of a `<button>`.
- `loading`: the action is running. A `Spinner` takes the place of the words, the button keeps its width and its name, and presses do nothing, so a form is not sent twice. It keeps the keyboard focus. It does nothing with `asChild`.
- `pressed`: the button is a switch, on with `true` and off with `false`. It sets `aria-pressed`, over one you write yourself. On, it has a border and a light background in the brand colour, in `ghost`, `secondary` and `outline`; where the system forces its own colours, it takes those for a chosen thing. `primary`, `destructive` and `inline` look the same on and off, so do not give it to them; the default is `primary`, so name the variant. A link cannot be pressed: with `asChild` around one (an `<a>`, or an element with `href` or `to`), `pressed` does nothing. The button does not change `pressed` itself: your `onClick` does. Without `pressed` it is no switch.
- With forced colours (Windows' contrast themes) our fills are gone, so `primary`, `destructive` and `ghost` have an edge there, the main one of 2 pixels, `inline` stays words, and a disabled button is in the system's grey and not faded. A button with `aria-disabled="true"` that is `pressed` looks disabled too; one that is `loading` keeps its look. You add nothing.

`Button` also accepts every attribute of a native `<button>`, such as `disabled`, `type` and `onClick`.

## Samples

| Sample | Shows |
| --- | --- |
| `variants` | Every variant at the default size |
| `sizes` | The four sizes |
| `disabled` | The disabled state in every variant |
| `withIcon` | An icon beside the label, and an icon-only button |
| `iconOnly` | The icon-only button at every size |
| `loading` | The loading state in every variant, and on an icon-only button |
| `inline` | Values in horizontal fields, beside plain text |
| `asLink` | A link styled as a button with `asChild` |
| `pressed` | Switches off and on, with a word and with an icon only, in the three variants that show it |

Start from the sample closest to what you need and change only the text and the handler.

## Rules

1. **At most one primary button in a view.** Two primary buttons leave the person guessing which matters. A view is what the person works in at one time: a page, or a dialog or popover open over it. Each is its own view, so a page and the dialog over it may have one each.
2. **An icon-only button has an `aria-label`.** Without it a screen reader announces only "button".
3. **Use `iconOnly` only for a button with no text.** It is a square and will clip a label. Give it the same `size` as the controls beside it.
4. **Set `type="button"` inside a form unless the button submits it.** A native button submits by default.
5. **Do not restyle with `className`.** Pick a variant and a size. If none fits, say so and propose a new variant. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
6. **Label a button that carries out an action with a verb that names the result:** "Save changes", "Delete project". Not "OK" or "Yes". A button that sets a format or a mode is named after it: "Bold", "Italic", "Bulleted list".
7. **Do not size an icon yourself.** An icon inside a Button is sized by the Button, so that it grows with density. Pass the SVG without `width` and `height`.
8. **Set `loading` while the action runs, and take it off when it ends,** also when it fails. Do not swap the label for "Saving…": the width would jump.

### The inline value

For `variant="inline"`.

9. **Give it an `aria-label` that says the property and the value:** "Owner: Robin Stone". The visible text is only the value, which means nothing alone to a screen reader.
10. **Use it as the trigger of a picker** with `asChild` on the trigger: `<PopoverTrigger asChild><Button variant="inline" …>`. The trigger sets the open look for you.
11. **When there is no value, say so in words** such as "Nobody" or "None", with `className="text-placeholder"`, the one class it takes beside layout and width. Never leave it blank.
12. **On a touch screen there is no pointing,** so nothing shows it can be pressed. Use it only where every value in the panel can be pressed.
13. **In a horizontal `Field`, set `size="sm"`,** so its words are the size of the plain text in the rows around it.

### The pressed button

For `pressed`.

14. **With `pressed`, always write the `variant`: `ghost`, `secondary` or `outline`.** `<Button pressed>` alone is `primary`, which looks the same on and off, and nothing warns you.
15. **A pressed button says that a state is on, and its words do not change with it:** "Preview", on or off. Not "Show preview" that turns into "Hide preview": a screen reader says the name and then "pressed", and "Hide preview, pressed" means nothing. The same holds for an icon's `aria-label`.

### On a phone

A button is pressed over at least 44 by 44 pixels in every size, more than what is drawn. There is nothing to set. **A row that holds small buttons is 40 pixels high or more;** a `Table` with its own padding is.

16. **Put buttons that stand close straight in one parent.** Then a tap on a button presses that button, and a tap in the room around it presses one of them. Words or a spacer in the same parent take the part of an area that lies over them. In these cases the later button's area still lies over the edge of the one before it, and a tap there presses the later one:
    - each button is in a wrapper of its own;
    - the buttons stand in two rows, one under the other, that are less than 40 pixels high: each row is a parent of its own;
    - the parent has no box, such as a `Density` without `asChild` straight around the buttons. Put a `<div>` inside it.

A panel or a window of your own with a `z-index`, inside such a parent, is on top only of what is in that parent, also with `position: fixed`: the header of your app may lie over it. Open it with `Popover`, `DropdownMenu` or `Dialog`, or write it outside that parent.
