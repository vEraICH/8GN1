# OptionPicker

## Purpose

Lets a person choose one of a few options and then confirm it, so a single tap never commits a decision.

## Use when

- A person must make a decision that is recorded or sent, and a slip would matter: approve a plan, answer a question an agent asked, choose between proposals.
- An agent has recommended an option and you want to show that recommendation without choosing for the person.

## Do not use when

- The choice applies at once and is easy to undo. Use `SegmentedControl` or `Select`.
- The person is confirming one destructive action, with no alternatives. Use `ConfirmDialog`.
- There are more than about six options. Use `Select`.

## Options

<!-- options:start -->

### OptionPicker

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `options` (required) | `readonly PickOption[]` |  |  |
| `marks` | `readonly OptionMark[]` | `[]` |  |
| `onConfirm` (required) | `(index: number) => void \| Promise<void>` |  | Called with the selected option's index, by the Confirm button and nothing else. |
| `busy` | `boolean` | `false` |  |
| `disabled` | `boolean` | `false` |  |
| `confirmVerb` | `string` | `"Confirm"` |  |
| `busyText` | `string` | `"Recording…"` |  |
| `label` | `string` | `"Options"` |  |
| `children` | `React.ReactNode` |  | Shown once an option is selected, above Confirm — e.g. an optional note. |
| `className` | `string` |  |  |

<!-- options:end -->

What each option does:

- `options`: the choices, in the order they are shown. Each has a `label` and an optional `detail` line.
- `onConfirm`: called with the index of the selected option, only when the person presses Confirm.
- `marks`: recommendations to draw on options. Each names an option by `index` and has the chip `text`, an optional `reason`, and a `tone` of `builder` or `reviewer`.
- `label`: the name of the group for a screen reader.
- `confirmVerb`: the first word on the confirm button. The option's label follows it: "Confirm: Ship it this week".
- `busy` and `busyText`: while a confirmation is being recorded, the buttons are disabled and the confirm button shows `busyText`.
- `disabled`: the options cannot be tapped.
- `children`: shown above the Confirm button once an option is selected, for example a field for an optional note.

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | Options with a detail line |
| `withMarks` | Recommendations marked on two options |
| `disabled` | Options that cannot be tapped |

The selected state appears only after a tap, so it is not in the screenshots. Tap an option in the catalogue to see Confirm and Back.

## Rules

1. **Do not pre-select an option.** The component starts with nothing selected on purpose: the person's first tap is their own choice.
2. **Keep the options in the order you were given.** A recommendation is shown with a mark, never by moving an option to the top.
3. **Record the decision only in `onConfirm`.** A tap on an option must not send or save anything.
4. **Set `busy` while `onConfirm` is working,** so the decision cannot be sent twice.
5. **Write each label as the outcome,** because the confirm button repeats it: "Confirm: Ship it this week".
6. **Do not restyle with `className`.** Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
