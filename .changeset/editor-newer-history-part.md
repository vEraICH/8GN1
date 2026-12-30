---
"@8gn1/plugin-markdown": patch
---

`MarkdownEditor`: a newer version of the editor's history part (`prosemirror-history`) can no longer make typing or a new `value` throw in Rich.

The editor tries it once, when the engine loads. If it does not work as the tested 1.5.x does, the editor starts Undo anew another way: it makes the rich text box anew, and puts the focus and the cursor back. It says one line on the console while you develop, and nothing in a live app. `manifest.json` names the tested versions.
