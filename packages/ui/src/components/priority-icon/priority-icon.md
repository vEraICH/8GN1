# PriorityIcon

## Purpose

A small icon showing how urgent a piece of work is.

## Use when

- A row or a card shows a work item's priority and there is little room.
- A menu lists the priorities to pick from: put the icon before each name.

## Do not use when

- There is room for the word in a coloured label. Use `Badge`.
- You are showing a state. Use `StateIcon`.
- You are showing signal strength, volume or any other level. The bars here mean priority and nothing else.

## Options

<!-- options:start -->

### PriorityIcon

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"` |  |
| `priority` (required) | `TaskPriority` |  |  |

<!-- options:end -->

What each option does:

- `priority`: `urgent` (a circle with an exclamation mark), `high` (four bars), `medium` (three bars lit of four), `low` (two lit of four) or `none` (a crossed circle). Required.
- `size`: `sm` (about 11 pixels), `md` (about 13, the default) or `lg` (15).

Each priority has its own colour from the theme. A screen reader hears "Urgent", "High", "Medium", "Low" or "No priority".

## Samples

| Sample | Shows |
| --- | --- |
| `priorities` | The five priorities |
| `sizes` | The three sizes |
| `withName` | Each icon next to its name |

## Rules

1. **Show `none` as the crossed circle.** Do not leave a gap; in a column of icons a gap reads as "not loaded".
2. **Next to the priority's name in words, hide the icon** with `aria-hidden`.
3. **Alone, leave it as it is.** It names itself for screen readers. Add a `Hint` with the name for people who do not know the icons.
4. **Do not change its colour.** The shape is what tells the priorities apart; the colour only supports it. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
