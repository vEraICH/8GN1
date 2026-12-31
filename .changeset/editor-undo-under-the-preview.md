---
"@8gn1/plugin-markdown": patch
---

`MarkdownEditor`: Undo and Redo change nothing while the preview is shown, and go on where they stood afterwards. Before, a press there cut the later Undo short, and in Firefox opening the preview alone ended it.

**What works differently, with no error:**

- Under the preview the text box is no longer `hidden`. It takes no room and has `visibility: hidden`, so a person and a screen reader do not meet it. A test of yours that looks for the attribute `hidden` on it asks `not.toBeVisible()` instead.
- While the preview is shown, the keys of Undo and Redo pressed inside the editor arrive at key handlers around it with `defaultPrevented`.
- In Chrome and Safari a field of your own cannot undo past the editor's last step while the preview is shown.
