# GitIcon

## Purpose

A small icon for a piece of source control: a branch, a commit, a pull request or a merge.

## Use when

- A row or a link refers to a branch, a commit, a pull request or a merge, and the icon helps tell them apart at a glance.

## Do not use when

- You want to show which service the code is on. There are no brand logos here, by design; write the service's name.
- You are showing whether a pull request is open, merged or closed. The icon shows the kind of thing, not its state. Say the state in words.

## Options

<!-- options:start -->

### GitIcon

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"` |  |
| `kind` (required) | `GitIconKind` |  |  |
| `decorative` | `boolean` |  | Decorative when the row already says it in words: hidden from assistive tech instead of announced twice. |

<!-- options:end -->

What each option does:

- `kind`: `branch`, `commit`, `pull-request` or `merge`. Required.
- `size`: `sm` (about 11 pixels), `md` (about 13, the default) or `lg` (15).
- `decorative`: hides the icon from screen readers. Without it, a screen reader hears "Branch", "Commit", "Pull request" or "Merge".

The icon has no colour of its own. It takes the colour of the text around it. `GIT_ICON_LABEL` holds the four names.

## Samples

| Sample | Shows |
| --- | --- |
| `kinds` | The four kinds |
| `sizes` | The three sizes |
| `decorative` | Icons in rows that already say what each thing is |

## Rules

1. **Set `decorative` when the text beside it already names the kind,** so it is not read twice. Leave it off when the icon stands alone.
2. **Name the service in text** ("GitHub", "GitLab"). Do not draw or add its logo.
3. **Set its colour through the text colour.** Do not use colour to show an open or merged state without also saying it in words.
