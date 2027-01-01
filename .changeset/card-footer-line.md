---
"@8gn1/ui": minor
---

`CardFooter` has a line above it, from edge to edge, as a dialog's footer has.

**What looks different.** In every card with a footer: a 1 pixel line in the border colour above the footer, and room above the buttons, the same as below them: 13.125 pixels compact, 15.3125 comfortable and on a phone. The card is taller than it was by that much. The same in light, dark and forced colours, and on a phone. A footer that is the card's only part has no line.

**What breaks without an error.**

- **A line of your own above the footer, with room under it** (such as an `<hr>` with a margin) now stands above ours: two lines. Take yours away. One that touches the footer, such as a `border-b` on the content, and one on the footer itself, such as `border-t pt-3.5`, are drawn as one with ours and can go.
- **`pt-0` or another top padding on `CardFooter`** still wins, and now says how far the buttons stand from the line. Take it away, or they stand against it.
- **A footer that holds only words** has the line too.

To have a footer as it was: `className="mt-0 border-t-0 pt-0"`. The footer is drawn one pixel up (`-mt-px`), so that content that ends in a line of its own, such as a table that touches the edges, shows one line.

The samples `card/full` (numbers with icons) and `collapse/open` and `closed` (a title with an icon button) are drawn anew. The components' options did not change.
