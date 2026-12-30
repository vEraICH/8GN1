---
"@8gn1/ui": minor
---

With large text on a phone, a card's footer and a date now hold.

**What looks different.** Nothing in our samples at the usual text size.

- **`CardFooter` wraps.** When its buttons do not fit in one row they go onto a second one, in the order they are written in, each with its own width, from the start of the row as before. A button that is wider than the footer by itself breaks its words and grows in height.
- **A `DateField` holds its date.** A date that does not fit on one line goes onto a second one, and the field grows with it. In a `Table` it keeps its line and the column gets wider. This holds at the usual text size too, where a narrow field broke a long date over its frame: now the field is as high as its lines, about 50 pixels in place of 30 for two of them.
- **A page that is open notices a text size changed in the browser** when the person comes back to it. `useMedia`, `usePhone` and what stands on them ask again when the window gets the focus or the page is seen again.
- **The "choose and confirm" block** has `max-w-full` beside its `w-80`, and `flex-wrap` around a choice's words and its recommendation. Add both to the one you built from the recipe.

**What breaks without an error.**

- **What stands beside the buttons in a `CardFooter`, at the usual text size too.** An `Input` or a framed `DateField` beside a button shared the row with it, and now takes a row of its own with the button under it. So does a long text, which used to get narrower and break beside the buttons. Two buttons with `w-full` stand under each other. Give the field, the text or the two buttons `flex-1` and they stand as before.
- **`truncate` and `whitespace-nowrap` on a button in a `CardFooter`** no longer keep its words on one line: where the button has no room, they break and it grows. Put the words in a `<span className="truncate">` to cut them with dots.

**What your own tests notice.** The words of a `DateField` are in a `<span>` of their own inside the field. A test that finds the words and asks the field's height or class now gets that `<span>`.
