# Table

## Purpose

Shows rows of items with the same fields in columns, so they can be compared.

## Use when

- Several items share the same fields and people will read across and down: members with roles, tasks with owners and dates, an invoice's lines.

## Do not use when

- There is one field per item. Use a list.
- You are laying out a page or a form. A table is for data.
- Each item is rich and reads as its own block. Use `Card`s.
- There are only two or three values to show. Write them as text.

## Options

<!-- options:start -->

### Table

No options of its own. It accepts the attributes of the element it renders.

### TableHeader

No options of its own. It accepts the attributes of the element it renders.

### TableBody

No options of its own. It accepts the attributes of the element it renders.

### TableRow

No options of its own. It accepts the attributes of the element it renders.

### TableHead

No options of its own. It accepts the attributes of the element it renders.

### TableCell

No options of its own. It accepts the attributes of the element it renders.

<!-- options:end -->

With forced colours (Windows' contrast themes) the fill of the head is gone, and a line stands under it instead.

## Composition

```
Table                    the table, in a bordered frame that scrolls sideways when the table is wider, one
├── TableHeader          the heading section, one
│   └── TableRow         the row of headings, one
│       └── TableHead    a column's heading, one or more: one for each column
└── TableBody            the rows, one
    └── TableRow         one item, highlighted under the pointer, one or more
        └── TableCell    one value of the item, its digits of equal width so that they line up, one or more
```

The parts are the HTML table elements with the look applied, and each accepts the attributes of its element, such as `colSpan` and `scope`. A row's height follows the density of its region.

While columns are out of sight to one side, that side of the frame has a shade, so that the table is seen to go on. With forced colours the frame's line on that side is dashed. You write nothing for it, and it goes when nothing is cut. The head has a fill of its own and hides the shade there, and so does a row that is given a fill.

Under the pointer a row is tinted, and its muted words turn a step stronger so that they still read.

This table only displays. Sorting, selecting rows and paging are not built in.

## Links and statuses in a row

A `Link` in a cell is quiet by itself: no underline until it is pointed at or has the focus. Write nothing for it.

A status in a row is a dot with a word, not a `Badge`. It is your own markup, not a component:

```tsx
<TableCell className="whitespace-nowrap role-default">
  <span className="inline-flex items-baseline gap-2">
    <span aria-hidden="true" className="size-2 shrink-0 self-center rounded-full bg-danger" />
    Overdue
  </span>
</TableCell>
```

The dot takes the tone's own colour: `bg-neutral`, `bg-success`, `bg-warning`, `bg-danger` or `bg-accent`. Which state has which tone is in `badge.md`. The word takes the role of its cell and always says the state: the dot alone says nothing, a screen reader does not hear it, and with forced colours and in print it may be gone.

## Samples

| Sample | Shows |
| --- | --- |
| `basic` | Four columns, one of them numbers, in a compact region |
| `wide` | A table wider than its space, scrolling sideways, with the shade where it goes on |
| `rows` | Links and statuses in the rows of a table |

## Rules

1. **Every column has a `TableHead`.** A column with no visible heading, such as one of action buttons, still gets one, hidden visually.
2. **Align columns of numbers to the end** with `className="text-end"` on both the heading and the cells.
3. **Give every cell its text role yourself:** `role-default` for the main value, `role-subtle` for supporting ones, `role-strong` for a total. A role is a colour and a weight together. Alignment, the role and `whitespace-nowrap` are the styling a cell expects. A column heading has its role already: to change it, write another role, never a colour or a weight, which would take the role away and leave the browser's bold.
4. **Do not change row height or padding.** If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
5. **On a phone a table keeps all its columns** and scrolls sideways in its own frame, which `Table` does by itself. No column is dropped without the screen saying so. Put the most important column first and keep cells on one line.
6. **A table or a long list at a desk stands in a compact region: `<Density value="compact">` around it.** A phone stays comfortable by itself. Forms, dialogs and pages of one record stay comfortable.

   ```tsx
   <Density value="compact">
     <Table aria-label="Invoices">…</Table>
   </Density>
   ```

7. **When there are no rows, show an `EmptyState` in place of the table,** not an empty frame.
8. **A row is not a button.** If a row opens something, put a link on its main cell's text.
9. **A status in a row is a dot with a word,** not a `Badge`, and a row has at most one `Badge`.
10. **A table that can be wider than its space has a name:** a `<caption>`, or `aria-label` or `aria-labelledby` on `Table`. While the frame can scroll it is a stop of the Tab key, a group with that name, so that the arrow keys reach what is not seen. While it cannot, it is neither.
11. **On a phone, a row that holds small buttons is 40 pixels high or more.** A `Table` with its own padding is. In a lower row a tap on the lower edge of a button presses the button of the row below.
