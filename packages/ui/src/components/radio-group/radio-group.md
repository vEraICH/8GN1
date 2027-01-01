# RadioGroup

## Purpose

A set of round options where exactly one is chosen.

## Use when

- A person picks one of two to about six options, and seeing all of them helps the choice.
- The options need a line of help each, such as who can see a thing.
- The choice is part of a form and applies when the form is saved.

## Do not use when

- Several may be chosen, or one thing is on or off in a form. Use `Checkbox`.
- One setting is on or off and applies at once. Use `Switch`.
- The choice switches a view at once and fits in one row of short words. Use `SegmentedControl`.
- There are more than about six options, or the form is tight. Use `Select`.
- A tap must not commit the choice until it is confirmed. Build the [Choose and confirm](../../blocks/choose-and-confirm/choose-and-confirm.md) block, which has a `RadioGroup` inside.

## Options

<!-- options:start -->

### RadioGroup

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | What is being chosen. It is shown above the options and names the group. |
| `value` | `string \| null` |  | The chosen option, when you keep the state yourself; `null` while nothing is chosen. Use it with `onValueChange`. |
| `defaultValue` | `string` |  | The option chosen at first, when the group keeps the state. |
| `onValueChange` | `(value: string) => void` |  | Called with an option's value when a person chooses it. |
| `name` | `string` |  | The name a form sends the value under. Left out, the group makes one of its own. |
| `error` | `string` |  | What is wrong with the choice. It is shown under the options in the danger colour. |

### Radio

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `value` (required) | `string` |  | What the group's value becomes when this one is chosen. |
| `label` (required) | `React.ReactNode` |  | The words beside the circle. |
| `hint` | `React.ReactNode` |  | A line of help under the label. |

<!-- options:end -->

What each part does:

- `RadioGroup` is the group. `label` is what is being chosen. Keep the state with `value` and `onValueChange`, or let the group keep it with `defaultValue`. `error` says what is wrong, under the options. It also accepts the attributes of a `<fieldset>`: `disabled` switches every option off.
- `Radio` is one option. `value` is what the group's value becomes, `label` the words beside the circle, `hint` a line of help. It also accepts the attributes of a native radio `<input>`, such as `disabled` and `required`.

It has one size. It grows with density, and on a phone each row can be pressed anywhere, over at least 44 pixels of height.

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | One of three, one chosen at first |
| `withHints` | Each option with a line of help |
| `withError` | Nothing chosen yet, with what is wrong |
| `disabled` | One option off, then a whole group off |

## Rules

1. **Always give `label`,** naming what is chosen: "How often", not "Options".
2. **Put only `Radio` inside `RadioGroup`,** and give each one a different `value`.
3. **Choose a sensible option at first with `defaultValue`,** unless picking for the person would be wrong. A radio cannot be cleared once chosen.
4. **With `value`, pass `null` while nothing is chosen,** not `undefined`. `undefined` hands the state to the group.
5. **Keep a label to a few words** and put the explanation in `hint`.
6. **Do not restyle with `className`.** Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
