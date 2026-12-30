---
"@8gn1/plugin-markdown": patch
---

`MarkdownEditor`: Undo and Redo no longer bring back the text that stood there before a new `value`, or pieces of it. A screen that showed one record and then another in the same editor could get the first one's words from `onChange` and save them as the second's.

**What works differently, with no error:**

- A new `value` from outside starts Undo and Redo again. Before, Ctrl/Cmd+Z in Rich took back a "Clear", a template or a draft that your app put in. If your app offers that, keep the old text yourself.
- In Markdown mode Undo is the browser's own. A step of it that would write words from before the new `value` does nothing, and `onChange` is not called.
- A text that you change on the way in more than spaces, such as to capitals, is a text from outside: Undo starts again each time.
- In Rich, a `value` that is the editor's own text but for spaces at the ends of the text or of its lines now changes nothing on the screen. Before, the spaces were taken away under the cursor.

**What you may need to add:** give the editor a `key` that names the record, such as `key={record.id}`. Two records with the same text are one to the editor, and so are two empty ones: without a new `key`, Undo can then bring back what was typed for the first.
