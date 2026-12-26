# TypeIcon

## Purpose

A small icon showing what kind of work item something is: a task, a bug, an enhancement or a change request.

## Use when

- A row, a card or a menu shows a work item's type.

## Do not use when

- The thing is not one of these four types. There is no general icon set here; do not borrow the bug for "error" or the box for "package".
- You are showing state or priority. Use `StateIcon` or `PriorityIcon`.

## Options

<!-- options:start -->

### TypeIcon

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"` |  |
| `type` (required) | `WorkItemTypeKey` |  |  |

<!-- options:end -->

What each option does:

- `type`: `task`, `bug`, `enhancement` or `change_request`. Required.
- `size`: `sm` (about 11 pixels), `md` (about 13, the default) or `lg` (15).

The icon has no colour of its own. It takes the colour of the text around it.

`TYPE_LABEL` is exported from the same file: the one way each type is written ("Task", "Bug", "Enhancement", "Change Request"). A screen reader hears the same words.

## Samples

| Sample | Shows |
| --- | --- |
| `allTypes` | The four types |
| `sizes` | The three sizes |
| `withName` | Each icon next to its name |

## Rules

1. **Write a type's name with `TYPE_LABEL`,** never your own wording, so every screen calls it the same thing.
2. **Next to the name in words, hide the icon** with `aria-hidden`.
3. **Set its colour through the text colour,** usually `text-muted` or `text-foreground-2`. Do not give each type its own colour; the shapes tell them apart, and colour is kept for priority and state.
