# Card

## Purpose

A bordered surface that groups related content into one block.

## Use when

- Several pieces of content belong together and should read as one thing: a summary, one item in a grid, a settings group.

## Do not use when

- The content is a row in a list. Use the list or `Table`; a card per row is heavy.
- The block must sit over the page. Use `Dialog` or `Popover`.
- You only need space between things. Use spacing, not a card.
- You are about to put a card inside a card. Use a heading or a divider inside the first one.

## Options

<!-- options:start -->

### Card

No options of its own. It accepts the attributes of the element it renders.

### CardHeader

No options of its own. It accepts the attributes of the element it renders.

### CardTitle

No options of its own. It accepts the attributes of the element it renders.

### CardDescription

No options of its own. It accepts the attributes of the element it renders.

### CardContent

No options of its own. It accepts the attributes of the element it renders.

### CardFooter

No options of its own. It accepts the attributes of the element it renders.

<!-- options:end -->

## Composition

```
Card                     the surface: a border, rounded corners, no padding of its own, one
├── CardHeader           the top of the card, with padding, optional
│   ├── CardTitle        what the card is about, a level 3 heading, optional
│   └── CardDescription  one line under the title, optional
├── CardContent          the body: padding on the sides and bottom, none on top, because it follows a header, optional
└── CardFooter           a row for actions, with a line above it and the same room above and below, optional
```

The line above the footer goes from edge to edge, as in a `Dialog`. Do not draw one of your own, neither on the footer nor above it. Where the content ends in a line, such as a `Table` that touches the edges, the two are drawn as one. A footer that is the card's only part has none. To leave it out, give the footer `className="mt-0 border-t-0 pt-0"`.

When the buttons of a footer do not fit in one row, as with large text on a phone, they go onto a second one, in the order you write them. What stands beside them and takes all the width, such as an `Input` or a long text, gets `flex-1`, or it takes a row of its own.

In a form, one `<form>` goes around `CardContent` and `CardFooter`, as in the `form` sample (rule 4).

A number with an icon gets the word for what it counts, heard by a screen reader only: `14<span className="sr-only"> tasks</span>`, as in the `full` sample. The icon has `aria-hidden="true"`.

A card lies on the page, so it has a border and no shadow. Its room follows the density of its region.

## Samples

| Sample | Shows |
| --- | --- |
| `full` | Header, content and footer. Numbers with icons: a screen reader hears what each counts |
| `headerOnly` | A title and one line |
| `contentOnly` | Content with no header |
| `form` | A form, with its `<form>` around the content and the footer |

## Rules

1. **Put the parts in order:** header, content, footer. Leave out the ones you do not need.
2. **When `CardContent` is the first part, give it top padding** with `className="pt-3.5"`, as the `contentOnly` sample does. Otherwise the content touches the top edge.
3. **`CardTitle` is a level 3 heading.** Make sure a level 2 heading comes before it on the page.
4. **Actions go in `CardFooter`,** the main one first. In a form, put the `<form>` around both `CardContent` and `CardFooter`, as the `form` sample does, so the button that submits stays in the footer.
5. **If the whole card is one link, wrap the title's text in the link** and nothing else. Do not put an `onClick` on the card.
6. **Do not nest cards,** and do not change the card's border or corners with `className`, and do not give it a shadow. Width is yours to set. Do not use `style` either. If the design insists, use the marked door: switch the check off for that one line and write the reason (see *Check your work* in the component index).
