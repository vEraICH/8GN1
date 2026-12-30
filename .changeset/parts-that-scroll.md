---
"@8gn1/ui": minor
"@8gn1/plugin-markdown": minor
---

A part that scrolls can be reached with the keys and has a name, and a dialog does not open with the focus on a field that is not in sight. No code has to change.

**What is new**

- While it can scroll, `DialogBody`, the frame of a `Table`, and a block of code or a table in `Markdown` are a stop of the Tab key, with `role="group"` and a name. While they cannot, they are as before.
- `Markdown` has the options `codeLabel` ("Code") and `tableLabel` ("Table"), the names a screen reader says. Give them in the language of the page.

**What looks different**

- A part that scrolls shows the focus ring inside its edge when the Tab key reaches it.

**Works differently, without an error**

- **A dialog whose first field or button lies below what is seen no longer puts the focus on it.** The focus goes to the `DialogBody` that scrolls, or else to the window, and the person starts at the top. Tab goes on to the field. A dialog with only text in a `DialogBody` that scrolls, and no button of yours, puts the focus on the body, so that PageDown scrolls at once. In `lg` it was on the close button in the corner.
- The Tab key stops once more at each table, code block or dialog body that is wider or taller than its space.

**What you add**

- A name for a table that can be wider than its space: a `<caption>`, or `aria-label` or `aria-labelledby` on `Table`. Without one the stop has none.

**What your own tests will notice**

- A `DialogBody` that scrolls has the role `group` and the dialog's title as its name: a search by that name now finds two elements, the dialog and the body.
- A `Table` that scrolls is a `group`; a test that counts Tab stops counts one more.
