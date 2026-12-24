# Badge

## Purpose

A small label showing the state or the priority of a piece of work.

## Use when

- A row, card or header shows which state an item is in: backlog, to do, in progress, in review, done or cancelled.
- It shows how urgent an item is: urgent, high, medium or low.

## Do not use when

- The label is anything other than a work state or a priority. This badge has no neutral or general-purpose look; its ten variants each carry a fixed meaning.
- The label can be pressed. A badge is not a control. Use a `Button`.
- You are showing a count. Show the number as text.
- Space is too tight for words. Use `StateIcon` or `PriorityIcon`.

## Options

<!-- options:start -->

### Badge

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `variant` | `'done' \| 'backlog' \| 'todo' \| 'in_progress' \| 'in_review' \| 'cancelled' \| 'urgent' \| 'high' \| 'medium' \| 'low'` | `"backlog"` |  |

<!-- options:end -->

`variant` picks the meaning and with it the look. States: `backlog`, `todo`, `in_progress`, `in_review`, `done`, `cancelled`. Priorities: `urgent`, `high`, `medium`, `low`.

`badgeVariants` gives the same classes for an element that cannot be a `Badge`.

## Samples

| Sample | Shows |
| --- | --- |
| `states` | The six work states |
| `priorities` | The four priorities |
| `withMark` | A small mark before the words |

## Rules

1. **Always put the word inside.** Colour alone does not carry the meaning, and `medium` and `low` look identical.
2. **Use a variant only for its own meaning.** Do not borrow `done` because you want green or `urgent` because you want red.
3. **Keep the text to one or two words.** A badge never wraps.
4. **Write the words in sentence case:** "In progress".
5. **Do not restyle with `className`.** Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
