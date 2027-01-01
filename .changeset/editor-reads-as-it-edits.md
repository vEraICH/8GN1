---
"@8gn1/plugin-markdown": minor
---

What you edit in Rich looks like what `Markdown` shows.

- **A single line break** is a line in Rich too, in a paragraph, a list item and a quote. The text is written back as it was.
- **Tasks have their box in Rich.** A press on it ticks the task, and so does Ctrl or Cmd with Shift and Enter, with the cursor in the task. A screen reader hears a checkbox "done", ticked or not. By finger it is 44 pixels wide and as high as the task, up to 44. It looks as a `Checkbox` does; in `Markdown` and in a disabled editor it looks switched off.
- **From right to left**, bullets, numbers, boxes and the line beside a quote stand on the reader's side, in Rich and in `Markdown`.
- **A numbered list with a number of three digits or more** has the room for it, and no longer stands outside the text.

**Works differently, without an error**

- With the cursor in a task, Ctrl or Cmd with Shift and Enter is the editor's, and your `onKeyDown` does not get it. Ctrl or Cmd with Enter still reaches your app.

**What your own tests will notice**

- A `checkbox` named "done" for each task in Rich, and a `br` where a single line break was a `span` with a space.
