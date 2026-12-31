# Link

## Purpose

Text that takes the person somewhere else when pressed.

## Use when

- The press goes to another page, another part of this page, or a file.
- The words sit in a sentence or a table cell, or stand alone under a block.

## Do not use when

- The press does something: saves, deletes, opens a dialog. Use `Button`.
- It should look like a button but goes to a page. Use `Button` with `asChild` around the link.
- It switches between panels on the same page. Use `Tabs`.
- The words come from Markdown. `Markdown`, from the plug-in `@8gn1/plugin-markdown`, draws its own links.

## Options

<!-- options:start -->

### Link

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `asChild` | `boolean` | `false` | Put the link's look on the one element inside it, such as your framework's own link. |
| `quiet` | `boolean` |  | Underline it only while it is pointed at or has the focus. For a list of rows of your own, never for a link in a sentence. In a cell of a `Table` it is so when you leave this out, and `false` underlines it there too. |

<!-- options:end -->

`asChild` puts the link's look on the one element inside it, so your framework's own link does the navigating:

```tsx
import NextLink from "next/link";

<Link asChild>
  <NextLink href="/reports">All reports</NextLink>
</Link>
```

It takes the size and weight of the text around it. It is underlined, except in a `TableCell` or a `TableHead`: there it is told by its colour, and underlined only while it is pointed at or has the focus. A caption of a `Table` and a panel that is opened from a cell, such as a `Popover`, hold sentences, so a link in it stays underlined, and so does a link in text that `Markdown` draws, also in its tables. With forced colours (Windows' contrast themes) every link is underlined. On a touch screen nothing points, so a link in a row is told by its colour alone.

`quiet` gives a link the same look outside a `Table`. It is for a list of rows of your own, where each row's name is a link:

```tsx
<li>
  <Link quiet href="/invoices/1042">Harbour Trust</Link>
</li>
```

Its words are in the brand colour's text shade (`--accent-text`), which follows your brand. `Link` also accepts the attributes of an `<a>`, such as `href`, `target` and `download`.

## Samples

| Sample | Shows |
| --- | --- |
| `inSentence` | In a sentence |
| `inQuietText` | In a small, quiet line |
| `inTableCell` | In table cells, with no underline |
| `alone` | On its own |
| `withYourOwnLink` | A framework's link wearing the look, with `asChild` |
| `inOwnList` | A short list of rows of your own, with `quiet` |

## Rules

1. **The words say where it goes:** "Read the full report", not "Click here". A screen reader can list the links of a page by their words alone.
2. **Give it an address.** A press that goes nowhere is an action: use `Button`.
3. **Set the size on the text around it,** not on the link.
4. **On a phone, do not put two links close above each other as the main way onward.** A link is only as tall as its words. Use `Button` for a main action.
5. **If it opens a new tab, say so in the words,** so nobody is surprised.
6. **`quiet` is for a list of rows, never for a link in a sentence:** without the underline, colour alone would say that the word can be pressed.
7. **Write no class for the underline,** in a table or out of it.
8. **A link in a sentence that stands in a table's cell takes `quiet={false}`,** which brings the underline back.
9. **Do not restyle with `className`.** Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
