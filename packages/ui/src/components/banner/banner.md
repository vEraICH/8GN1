# Banner

## Purpose

A message that stays in the page, above or beside the content it is about, until it is no longer true or the person closes it.

## Use when

- Something about this page or this record needs saying, and it stays true for a while: a limit is close, an import failed, the record is read only, a new feature is here.
- The person may need to do one thing about it.

## Do not use when

- The message answers an action the person just took, and can leave by itself. Use a toast (`Toaster`).
- The person must answer before going on. Use a `ConfirmDialog` or a `Dialog`.
- The message is about one field. Use the `error` or `hint` of `Field`.
- The message is one or two words on a row: that is a status, a dot with a word as in `table.md`, not a `Badge`.
- There is nothing to show yet. Use an `EmptyState`.

## Options

<!-- options:start -->

### Banner

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `tone` | `'neutral' \| 'success' \| 'warning' \| 'danger' \| 'accent'` | `"neutral"` | What kind of news the message is. It sets the fill, the icon and how a screen reader announces it. |
| `title` | `React.ReactNode` |  | A few words that say what happened. Read first. |
| `icon` | `React.ReactNode` |  | Another drawing in place of the tone's own. |
| `action` | `React.ReactNode` |  | One thing the person can do about it, usually a small secondary `Button`. |
| `onClose` | `() => void` |  | Pass it to show a close button. Called when the person presses it; you take the banner away. |
| `closeLabel` | `string` | `"Close"` | The close button's name for a screen reader. |

<!-- options:end -->

`tone` says what kind of news the message is. It sets the fill and the icon. Each tone's icon has a shape of its own, so that the news is told without the colour:

| Tone | Says | Icon | Example |
| --- | --- | --- | --- |
| `neutral` | Good to know | A circle with "i" | "This record is locked while an import runs." |
| `success` | It went well, and that still matters | A circle with a tick | "Your plan is active until 3 March." |
| `warning` | Something needs a look soon | A triangle with "!" | "You have used 9 of 10 seats." |
| `danger` | Something went wrong, or will be lost | An octagon with "!" | "The import failed at row 14." |
| `accent` | New, or worth a look, with no judgment | A circle with "i" | "New: saved views." |

A `danger` banner is announced by a screen reader at once. The others are announced when it is free.

- `title`: a few words that say what happened.
- The children: one or two sentences that say what it means, or what to do.
- `action`: one thing the person can do, usually `<Button variant="secondary" size="sm">`.
- `onClose`: pass it to show a close button. The banner keeps no state: when it is called, you stop showing the banner.
- `closeLabel`: the close button's name for a screen reader. Say what is closed when a page has more than one banner.
- `icon`: another drawing in place of the tone's own. Pass an `svg` that draws with `currentColor`.

`Banner` also accepts the attributes of a `<div>`.

## Samples

| Sample | Shows |
| --- | --- |
| `tones` | The five tones, each with its icon |
| `withAction` | One action under the words |
| `closable` | A close button, with the state held by the caller |
| `withoutTitle` | One sentence and no title |

## Rules

1. **Say what happened, then what the person can do.** "Import failed. Row 14 has no email address." A banner that only says "Error" helps nobody.
2. **Pick the tone by what the message means for the person.** Use `danger` only when something is wrong or will be lost; a page with three red banners has none.
3. **One action at most, and never a destructive one.** A second choice, or anything that deletes, belongs in a dialog.
4. **Put the banner next to what it is about:** at the top of the page for the whole page, at the top of a card or a form for that part. In a `grid` of your own, also one with a single column, give it `w-full min-w-0`. In a flex row, give it and its neighbour `min-w-0 flex-1`. Otherwise one long address makes it as wide as the address, and the page scrolls sideways.
5. **Take it away when it is no longer true.** Do not leave "Saved" standing; for that, use a toast.
6. **Let the person close it only when nothing is lost by not seeing it.** A failed import stays until it is dealt with.
7. **Keep the tone's own icon** unless the message has a clearer one. The icon carries the meaning for people who cannot tell the colours apart.
8. **Do not restyle with `className`.** Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
