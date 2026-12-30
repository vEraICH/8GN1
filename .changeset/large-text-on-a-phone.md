---
"@8gn1/ui": minor
---

With large text on a phone, a card's footer and a date now hold.

**What looks different.** Nothing in our samples at the usual text size.

- **`CardFooter` wraps.** When its buttons do not fit in one row they go onto a second one, in the order they are written in, each with its own width, from the start of the row as before. A button that is wider than the footer by itself breaks its words and grows in height.
- **A `DateField` keeps its date on one line.** The field is at least as wide as that line, as long as what holds it has the room. In a table cell the date never breaks. This holds at the usual text size too, where a narrow field broke a long date over its frame: now the field is wider, and the input beside it narrower.
- **A page that is open notices a text size changed in the browser** when the person comes back to it. `useMedia`, `usePhone` and what stands on them ask again when the window gets the focus or the page is seen again.
- **The "choose and confirm" block** has `max-w-full` beside its `w-80`, and `flex-wrap` around a choice's words and its recommendation. Add both to the one you built from the recipe.

**What breaks without an error.**

- **What stands beside the buttons in a `CardFooter`.** A long text used to get narrower and break beside the buttons. Now it takes a row of its own when it does not fit on one line. Give it `flex-1` and it stays beside them. Two buttons with `w-full` shared one row and now stand under each other: give them `flex-1`.
- **A `DateField` with a width of yours**, such as `w-24`, in a place that has more room than that: it is now as wide as its date. Add `min-w-0` to keep your width.
- **A very long date beside another field.** With large text a field can now take the whole row and push past it. Give the row `flex-wrap`, or a shorter `format`.
