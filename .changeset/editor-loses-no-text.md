---
"@8gn1/plugin-markdown": patch
---

`MarkdownEditor` no longer loses text, and five other faults of it are repaired. No option changes, and nothing looks different.

**What was wrong, and is right now**

- A table from "Insert", or from the menu after `/`, no longer writes over the chosen words. It goes after them.
- A paste of something with no text in it, such as a picture, no longer removes the chosen words in the Markdown mode.
- In the Markdown mode, Ctrl or Cmd with Z takes back what a tool or a paste did, and the choice comes back. Redo works too. In Rich, Undo takes back a tool and not the words typed just before it.
- In Rich, a table asked for inside a table goes under it, and no longer breaks it apart.
- In a `Popover`, Escape from the rich text now closes it.
- In Rich, an owner that takes a new `value` late, for example after it has saved it, no longer costs typed letters.
- A press on the empty room of the row of tools leaves the focus in the text.

**Works differently, without an error**

- In the rich text, Escape no longer chooses the block around the cursor. The key is left to what is around the editor, and your `onKeyDown` gets it with `defaultPrevented` false.
- In the Markdown mode a paste of plain text is now the browser's own. Your `onChange` gets it as before.

**What your own tests will notice**

- A test that sends a `paste` event to the Markdown mode by itself, as `fireEvent.paste` does, sees no new text: only a real browser pastes. Use `userEvent.paste`, or type the text.
