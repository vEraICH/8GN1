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

<!-- options:end -->

`asChild` puts the link's look on the one element inside it, so your framework's own link does the navigating:

```tsx
import NextLink from "next/link";

<Link asChild>
  <NextLink href="/reports">All reports</NextLink>
</Link>
```

It takes the size and weight of the text around it, and is always underlined. Its words are in the brand colour's text shade (`--accent-text`), which follows your brand. `Link` also accepts the attributes of an `<a>`, such as `href`, `target` and `download`.

## Samples

| Sample | Shows |
| --- | --- |
| `inSentence` | In a sentence |
| `inQuietText` | In a small, quiet line |
| `inTableCell` | In table cells |
| `alone` | On its own |
| `withYourOwnLink` | A framework's link wearing the look, with `asChild` |

## Rules

1. **The words say where it goes:** "Read the full report", not "Click here". A screen reader can list the links of a page by their words alone.
2. **Give it an address.** A press that goes nowhere is an action: use `Button`.
3. **Set the size on the text around it,** not on the link.
4. **On a phone, do not put two links close above each other as the main way onward.** A link is only as tall as its words. Use `Button` for a main action.
5. **If it opens a new tab, say so in the words,** so nobody is surprised.
6. **Do not restyle with `className`.** Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
