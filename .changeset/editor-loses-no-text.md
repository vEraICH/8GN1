---
"@8gn1/plugin-markdown": patch
---

A tool or a paste of `MarkdownEditor` no longer costs chosen words, and other faults of it are repaired. No option changes, and nothing looks different.

**What was wrong, and is right now**

- A table from "Insert", or from the menu after `/`, no longer writes over the chosen words. It goes after them.
- A paste of something with no text in it, such as a picture, no longer removes the chosen words in the Markdown mode.
- In the Markdown mode, Ctrl or Cmd with Z takes back what a tool or a paste did, and the choice comes back. Redo works too. In Rich, Undo takes back a tool and not the words typed just before it.
- In Rich, a table asked for inside a table goes under it, and no longer breaks it apart.
- In a `Popover`, Escape from the rich text now closes it.
- In Rich, an owner that takes a new `value` late, for example after it has saved it, no longer costs typed letters, if it answers within five seconds. In the Markdown mode it still does, as in a plain text box.
- In a text with the line breaks of Windows, a tool or a paste in the Markdown mode lands on the chosen words, and no longer some letters beside them.
- In the Markdown mode, a line break at the end of the chosen words stays outside what a tool writes, so that Ctrl or Cmd with A and then "Bold" gives bold text.
- In Rich, a word that an input method still holds, as a keyboard on Android may, is no longer written over by the next letter after a tool.
- A press on the empty room of the row of tools leaves the focus in the text.

**Works differently, without an error**

- In the rich text, Escape no longer chooses the block around the cursor. The key is left to what is around the editor, and the editor no longer calls `preventDefault` on it before your `onKeyDown`.
- In Rich, a `value` equal to a text that `onChange` gave in the last five seconds, and that you have not given back yet, is taken for a late answer and not shown. An owner that takes every text at once never meets this. If yours does not, give the editor a new `key` when you empty it or show another record.
- In the Markdown mode a paste of plain text is now the browser's own. Your `onChange` gets it as before.

**What your own tests will notice**

- A test that sends a `paste` event to the Markdown mode by itself, as `fireEvent.paste` does, sees no new text: only a real browser pastes. Use `userEvent.paste`, or type the text.
