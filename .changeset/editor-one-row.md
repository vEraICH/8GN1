---
"@8gn1/plugin-markdown": minor
---

`MarkdownEditor` is one frame with one row of tools in it. No option changes, and a client changes no code. Its parts and its looks do change, so **every picture of the editor changes once**. Where another note of this release says "Write", that is now the Markdown mode, and the note "above the box" now stands under it.

**What is gone, and what is there instead**

| Old | New |
|---|---|
| The tabs "Rich" and "Write" | A switch that reads "MD" and is named "Markdown (MD)", at the end of the row. Off is Rich |
| The tab "Preview" | A second switch, "Preview", beside "MD", in the Markdown mode |
| The buttons "Heading", "Quote", "Code block", "Table" and "Task list" | The entries of the menu "Insert" |
| Tools written as words and signs | Icons, each with a tooltip that gives its name and its key |
| Sample `opensInWrite` | `opensInMarkdown` |

**What looks different**, in pixels, compact / comfortable. The height of the editor, 8 rows and a short text. "Old" here has the larger text of this release already, which 0.1.1 did not have:

| Where | Old | New |
|---|---|---|
| Rich, at a desk | 233.75 / 239.38 | 220.25 / 227.13 |
| Markdown mode with its note, at a desk | 261.25 / 268.13 | 247.75 / 255.88 |
| Rich, on a phone 390 wide | 323.19 | 243.13 |
| Markdown mode with its note, on a phone 390 wide | 371.94 | 291.88 |
| The text box, at a desk | 189.25 / 191.13 | 187.25 / 189.13: its border is now the frame's |
| The row of tools | 37 / 39.5, with the tabs | 31 / 36 |

The frame takes the focus ring when the text has the focus, around the tools too. A pressed switch has a border and a ground in the main colour.

**Works differently, without an error**

- The row is one stop for the Tab key. Its tools are reached with the arrow keys, Home and End.
- **In the Markdown mode Ctrl or Cmd with E now writes code, and with K a link.** Your `onKeyDown` no longer gets those two keys from the text. On a Mac, only Cmd: Ctrl+E and Ctrl+K stay the text box's own.
- **If your app opens something of its own with Ctrl or Cmd and K,** such as a search, both happen: the editor writes a link and your search opens. The editor marks the key as used, so leave out an event whose `defaultPrevented` is true.
- The keys that make and end a word in Japanese, Chinese or Korean are left to the input method: Enter then chooses no block from the menu after `/`, and formats nothing.
- The text box stays in the page while the preview is shown, out of sight, so it keeps its selection and the height a person dragged it to. A `ref` of yours holds it then too.
- An Enter held down on a tool presses it once. Before, its repeats could type new lines into the text, over the chosen words.
- `autoFocus` is for the box that is there first. A switch of mode no longer takes the focus into the new box, unless the focus was in the text.
- Inside a `<label>` with no `htmlFor`, a click on its words or in the rich text now does nothing. Without this it would press the first tool.
- While the rich editor loads, the tools are drawn and off. "MD" is not, so a dialog that opens gives it the first focus. Opened by key, its tooltip shows, and the first Escape closes the tooltip, the second the dialog. With `autoFocus` the text has the focus and one Escape is enough.
- "Task list" is new in Rich.

**What your own tests will notice**

- No `tablist` and no `tab`. Buttons named "Markdown (MD)" and, in the Markdown mode, "Preview", each with `aria-pressed`.
- "Heading", "Quote", "Code block", "Table" and "Task list" are `menuitem`s of the menu "Insert", not buttons.
- The `toolbar` named "Formatting" is always there, also in Rich while it loads and over the preview.
- The preview is a `group` named "Preview", not a `tabpanel`.
- The tools have no `title` any more. Find them by their name.
