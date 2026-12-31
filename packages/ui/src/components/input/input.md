# Input

## Purpose

Lets a person type or choose a value in a form: `Input`, `Textarea`, `Select` and `Checkbox`, with `Field` to label them.

## Use when

- A person types one line of text, a number, a date or a time: `Input`, with the `type` that fits. For a day shown the way your app writes dates, use `DateField`.
- A person types several lines: `Textarea`.
- A person picks one value from a short, fixed list: `Select`.
- A person ticks an option that takes effect when the form is saved: `Checkbox`.
- Any of these needs a visible label, a hint or an error message: wrap it in `Field`.
- You are listing the properties of one item in a side panel or a narrow column, such as owner, status and dates: `Field orientation="horizontal"`, the label on the left.

## Do not use when

- The setting takes effect at once, with no Save. Use `Switch`, not `Checkbox`.
- The choice is between two to four views or modes that are always visible. Use `SegmentedControl`, not `Select`.
- The person picks a teammate. Use `PeoplePicker`.
- The text is Markdown. Use `MarkdownEditor`, from the plug-in `@8gn1/plugin-markdown`.
- You are showing many items with the same properties. Use `Table`.
- The value is edited in place inside a row of read-only values. Use `Button variant="inline"` or `DateField inline`.

## Options

<!-- options:start -->

### Field

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `htmlFor` | `string` |  | The `id` of the control inside, to tie the label to it. Leave it out where the value is plain text or a button. |
| `label` | `string` |  |  |
| `orientation` | `'vertical' \| 'horizontal'` | `"vertical"` | `vertical` puts the label above; `horizontal` puts it on the left, as in a panel of details. |
| `hint` | `string` |  |  |
| `error` | `string` |  |  |
| `children` (required) | `React.ReactNode` |  |  |

### Input

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` | `"md"` | Its height, the same name and height as every other control. |

### Textarea

No options of its own. It accepts the attributes of the element it renders.

### Select

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` | `"md"` | Its height, the same name and height as every other control. |

### Checkbox

No options of its own. It accepts the attributes of the element it renders.

<!-- options:end -->

What each part does:

- `Input` and `Select` have `size`: `xs`, `sm`, `md` (the default) and `lg`, the same four names and heights as every control. The native `size` attribute, a number, is not accepted. `Textarea` and `Checkbox` have no options of their own. Each accepts every attribute of its native element: `value`, `defaultValue`, `onChange`, `placeholder`, `disabled`, `type` and so on.
- On a phone the text of `Input`, `Textarea` and `Select` is one step larger, so that iOS does not zoom the page. A field has no larger touch area than its box: use `size="lg"` where a finger needs 44 pixels. On a phone `sm` is the smallest size for a `Select`, because the browser cuts the letters at `xs`.
- `Select` is the platform's own picker. Give it `<option>` children.
- A `disabled` field fades, a disabled `Checkbox` is greyed by the browser, and the pointer says neither can be used. The words of a label do not fade. It cannot be focused. Where the person should still read and copy the value, use `readOnly` on `Input` or `Textarea`, which does not fade.
- With forced colours (Windows' contrast themes) an invalid `Input`, `Textarea` or `Select` has an edge of 2 pixels, and a disabled one is in the system's grey, not faded. You add nothing.
- `Checkbox` is always `type="checkbox"`; that attribute cannot be changed.
- `Field` takes `htmlFor` (the `id` of the control inside it), and optionally `label`, `hint` and `error`. When `error` is set it is shown in place of the hint.
- With `htmlFor`, the control with that `id` names the error or the hint in `aria-describedby` by itself, so a screen reader says it: `Input`, `Textarea`, `Select`, `Checkbox`, `NumberInput`, `DateField`, `ComboboxInput`, `PeoplePicker` and `MarkdownEditor`, from the plug-in `@8gn1/plugin-markdown`. What you write in `aria-describedby` yourself stays, and comes first. A `Switch` or a control of your own does not do this: give it `aria-describedby="<its id>-message"`, only while there is a message.
- `orientation` is `vertical` (the default, the label above) or `horizontal` (the label on the left, the value on the right). In `horizontal` the label column is narrow, rows are at least 9 steps tall (12 on a phone, with a line under each), and `hint` and `error` stand under the value. The value may be a control or plain text, and plain text needs no class.

## Samples

| Sample | Shows |
| --- | --- |
| `textInput` | A text input, empty with a placeholder and filled |
| `sizes` | The four heights, each as an input beside a select |
| `inputStates` | Disabled, read-only and invalid |
| `disabled` | Each control disabled, beside the same one that can be used |
| `textarea` | A multi-line text area |
| `select` | The native select, and a disabled one |
| `checkbox` | Unchecked, checked and disabled, each with a label |
| `fieldWithHint` | A field with a label and a hint |
| `fieldWithError` | A field with an error |
| `horizontal` | Labels on the left: plain text, a select, and an error |

## Rules

1. **Every control has a name.** Wrap it in `Field` with a `label`, wrap it in a `<label>`, or give it `aria-label`. A placeholder is not a label: it disappears when the person types.
2. **`Field`'s `htmlFor` matches the control's `id`.** That is what ties the label to the control, so a click on the label focuses it and a screen reader reads them together.
3. **Mark an invalid control with `aria-invalid="true"`** and pass the message to `Field` as `error`. The red border comes from the attribute, not from a class, and not from `error`. This is so for `DateField`, `NumberInput` and `ComboboxInput` too.
4. **Write the error as what to do next:** "Enter an email address, such as name@example.com." Not "Invalid input".
5. **`Select` is for short, fixed lists: up to about 15 options.** For a long or searchable list, say so and propose a new component. A time of day is not a list: use `<Input type="time">`, not a `Select` of half hours.
6. **A `Select` owns the Escape key while it is open.** A window-level Escape handler must ignore the key when a `<select>` or a date input has focus.
7. **Do not restyle with `className`,** except to set a width. For a height, pick a `size`. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).

### The horizontal field

For `Field orientation="horizontal"`.

8. **Keep labels to one short word or two.** The label column is narrow and does not wrap well.
9. **Where nothing ties the label to the value, name the value itself,** label and value together: "Owner: Robin Stone". `htmlFor` ties a label to a control with that `id`; plain text and a button are not tied.
10. **Stack rows directly, with nothing between them.** The rows carry their own spacing.
11. **One value per row.**
