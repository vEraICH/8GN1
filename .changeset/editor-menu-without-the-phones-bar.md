---
"@8gn1/plugin-markdown": patch
---

In the rich text of `MarkdownEditor`, iOS no longer draws its bar "Cut, Copy, Paste" over the menus of "Insert" and "More".

**Works differently, without an error**

- While such a menu is open, the chosen words are marked by the editor and are not the browser's own choice: Ctrl or Cmd with C copies nothing then, and `getSelection()` is empty. They are the choice again when the text has the focus.
- The mark is a rule in the plug-in's `styles.css`. Tailwind keeps it, and may print a warning in your build that `highlight` "is not recognized as a valid pseudo-element". It does no harm.
