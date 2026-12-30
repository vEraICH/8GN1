---
"@8gn1/plugin-markdown": minor
---

`MarkdownEditor` has the slash in Rich too: `/` at the start of a line opens the blocks of "Insert" where the text is. No option changes, and a client changes no code.

**What is new**

- Type `/` at the start of a line in Rich: Heading, Quote, Code block, Table, Task list. The letters typed after it filter the list; Up and Down move; Enter, Tab or a press chooses; Escape closes it and leaves the slash. One Undo takes the block back and returns what was typed.
- Only in a paragraph of the text itself. In a list, a quote, a table, a heading or code, `/` is only a slash.

**Works differently, without an error**

- **In Rich, `/` with letters that name a block, then Enter, now makes that block.** Before, Enter made a new line. Somebody who writes `/table` and wants a new line presses Escape first.
- While the list is open in Rich, Up, Down, Enter, Tab and Escape are the list's. Your `onKeyDown` does not get them, and a `Dialog` around the editor does not close at that Escape. Ctrl or Cmd with Enter still reaches your app.
- **In the Markdown mode, the Enter that chose from the list writes no new lines while it is held.** Before, a held Enter went on into the text.

**What your own tests will notice**

- A `listbox` "Insert a block" in Rich too.
- In both modes the text box names the chosen option in `aria-activedescendant`; in Rich it also has `aria-controls` while the list is open.
