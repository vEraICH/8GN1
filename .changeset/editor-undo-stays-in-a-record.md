---
"@8gn1/plugin-markdown": patch
---

`MarkdownEditor`: in Rich, Undo no longer brings back the text that stood there before a new `value`. A screen that showed one record and then another in the same editor could get the first one's text from `onChange` and save it as the second's.

**What works differently, with no error:**

- A new `value` from outside starts Undo and Redo again, in Rich. Before, Ctrl/Cmd+Z took back a "Clear", a template or a draft that your app put in. If your app offers that, keep the old text yourself.
- A text that you change on the way in more than spaces, such as to capitals, is a text from outside: Undo starts again each time.
- A `value` that is the editor's own text but for spaces at the ends of the text or of its lines now changes nothing on the screen. Before, the spaces were taken away under the cursor.

**What you may need to add:** give the editor a `key` that names the record, such as `key={record.id}`. Two records with the same text are one to the editor, and so are two empty ones: without a new `key`, Undo can then bring back what was typed for the first.
