---
"@8gn1/ui": patch
---

`MarkdownEditor`: a visible label now works in Rich. The `id` used to reach only the text box of the Write tab, so a label that pointed at it found nothing while the editor was in Rich, which is how it opens. The `id` is now on the editing box in both modes, and a click on the label puts the cursor in the editor in both. Rule 3 in `markdown-editor.md` says so, and a new sample, `withLabel`, shows it. Found by the exam for 0.1.0.
