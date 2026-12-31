---
"@8gn1/plugin-markdown": minor
---

`MarkdownEditor` has a link tool in Rich, and in a narrow place its tools stay in one line. No option changes, and a client changes no code.

**What is new**

- "Link" in Rich opens a small panel with a field for the address, "Apply" and, on a link, "Remove". The panel adds `https://` or `mailto:` where it is missing, and refuses an address it cannot use. The field is a browser's address field (`type="url"`), so a phone gives its keyboard for addresses; it is in no form, so a form of yours around the editor is sent as before, whatever the field holds.
- A button "More", with three dots, holds the tools that do not fit: first the two lists, then "Code" and "Link".

**What looks different**

- In Rich the row has one more button, "Link", between "Code" and the lists. Every picture of the editor in Rich changes.
- In a narrow box the row no longer breaks into two lines. It shows "More" instead. Only in the Markdown mode under about 250 pixels at a desk do "Preview" and "MD" still take a second line.

**Works differently, without an error**

- **In Rich, Ctrl or Cmd with K now opens the link panel.** Your `onKeyDown` no longer gets that key from the text. On a Mac, only Cmd.
- **If your app opens something of its own with Ctrl or Cmd and K,** both happen. The editor marks the key as used, so leave out an event whose `defaultPrevented` is true.
- In a narrow box a list, "Code" or "Link" is two presses: "More", then the tool.

**What your own tests will notice**

- A button "Link" in Rich too, with `aria-haspopup="dialog"`. Its panel is a `dialog` named "Link", with a textbox "Address" and buttons "Apply" and "Remove". A refused address is an `alert`.
- In a narrow box, a button "More" whose tools are `menuitem`s. It is in the page, hidden, also where every tool fits: a count of all `button` elements is one higher.

**New words on the screen:** "Link", "Address", "Apply", "Remove", "More", "This address cannot be used."
