---
"@8gn1/ui": minor
---

After you update, a `Link` in a `TableCell` or a `TableHead` has no underline until it is pointed at or has the focus. It is told by its colour, and on a touch screen by its colour alone. Outside a table it is underlined as before, also in the table's caption, in a `Popover` opened from a cell and in text that `Markdown` draws. With forced colours every link is underlined as before. On paper a link in a cell has no underline either.

What breaks without an error: a sentence with a link that you put in a cell loses its underline too. Put it above or below the table, or in the caption.

New: `quiet` on `Link` gives the same look in a list of rows of your own. You add nothing for a `Table`.

The instruction files now say that a status in a row is a dot with a word, written by you (`table.md` shows it), and that a row has at most one `Badge`. No component changes for that.
