---
"@8gn1/ui": patch
---

A word too long for its line, such as an address or a file name without spaces, now breaks and stays inside: in `DialogTitle`, `DialogDescription` (and so in `ConfirmDialog`), `DialogBody`, `CardTitle`, `CardDescription`, `EmptyState` and `Banner`. Before, it ran out of the dialog, the card or the message.

**What looks different:** only such a word. Words that fit break where they did, and a word is broken only when it does not fit on a line by itself.

**What breaks without an error:** what is in a `DialogBody`, in a `Banner`'s text or action, or in an `EmptyState` inherits the rule. Plain text with a very long word in a box of your own that scrolls sideways, such as a `div` with `overflow-x-auto`, now wraps and no longer scrolls. To keep it on one line, give the box `whitespace-nowrap`. A table's columns, a code block, a field and `truncate` are as before. A class of your own on a title or a description, such as `wrap-normal`, still wins.

Not changed: in a table's cell a long word still makes its column wider, and the table scrolls. In a flex row or a `grid` of your own, also one with a single column, a part can still be as wide as its longest word. In a `grid`, give it `w-full min-w-0`. In a flex row, give it and its neighbour `min-w-0 flex-1`.
