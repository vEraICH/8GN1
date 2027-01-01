# Badge

## Purpose

A small label of one or two words that says what state something is in.

## Use when

- A single thing shows its state in words, such as beside a page's heading or on a card: "Paid", "Overdue", "Draft", "New".
- The state is one of a known, short set.

## Do not use when

- It is the status of a row in a table or a list. That is a dot with a word: see `Table`.
- The label can be pressed. A badge is not a control. Use a `Button`.
- The message is a sentence, or needs an action. Use a `Banner`.
- You are showing a count or a number. Show the number as text.
- The words are a category the person made, such as a tag. A tone would say something the tag does not mean.

## Options

<!-- options:start -->

### Badge

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `tone` | `'neutral' \| 'success' \| 'warning' \| 'danger' \| 'accent'` | `"neutral"` | What kind of news the label is. It sets the colour and nothing else. |
| `icon` | `React.ReactNode` |  | A small drawing before the words. It is hidden from screen readers: the words carry the meaning. |

<!-- options:end -->

`tone` says what kind of news the label is. It sets the colour and nothing else:

| Tone | Says | Examples |
| --- | --- | --- |
| `neutral` | Nothing to act on | Draft, Archived, Internal |
| `success` | It went well, or it is finished | Paid, Active, Done |
| `warning` | Look at this soon | Due soon, Expiring, Almost full |
| `danger` | Something is wrong, or will be lost | Overdue, Failed, Blocked |
| `accent` | New, or worth a look, with no judgment | New, Beta, Updated |

`icon` is a small drawing before the words. Pass an `svg` that draws with `currentColor`; the badge sizes it. It is hidden from screen readers, because the words already say it.

With forced colours (Windows' contrast themes) the tone's colours are gone: every badge has an edge, and the words say what the tone did.

`Badge` also accepts the attributes of a `<span>`.

## Samples

| Sample | Shows |
| --- | --- |
| `tones` | The five tones |
| `withIcon` | A drawing before the words |
| `inATightPlace` | Long words cut with three dots |

## Rules

1. **Always put words inside.** Colour alone does not carry the meaning, and some people cannot tell the tones apart.
2. **Pick the tone by what the state means for the person, not by the colour you want.** Your product's own states map to a tone: decide once which state is which tone, and keep it the same on every screen.
3. **At most one `Badge` in a row.** A `Badge` is for a single thing, such as beside a page's heading. A status in a row is a dot with a word, not a `Badge`.
4. **Keep the words to one or two, in sentence case:** "Due soon". A badge never wraps; long words are cut.
5. **Add an `icon` where the tone must be seen at once,** and use the same icon for the same tone everywhere.
6. **Do not restyle with `className`.** Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
