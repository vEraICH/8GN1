---
"@8gn1/plugin-markdown": patch
---

Faults of the rich editor of `MarkdownEditor` are repaired.

- A space at the end of a line, before Enter or at the end of the text, no longer makes the text open in Markdown mode the next time. Spaces and tabs at the end of a paragraph, a heading, a list item, a quote or a table's cell, and before a single line break, are left out of what `onChange` gets. While you type they stay under the cursor. Spaces in code are written as before.
- A space or a tab at the start of a line, or at an edge of bold, italic or struck words, no longer makes the text open in Markdown mode the next time. At a line's start `onChange` gets it as `&#x20;` or `&#x9;`. At an edge of such words it is written outside the marks. Letters like `&amp;` typed before bold words stay letters.
- A line that begins with a typed `- `, `# `, `> ` or `1. ` before bold words, a link or code, as after Enter in "Price - **50**", stays a paragraph and no longer comes back as a list, a heading or a quote. A `|` typed before such words in a table's cell no longer splits the cell.
- A plain web or mail address in a text (`https://…`, `www.…`, `me@example.com`) no longer makes it open in Markdown mode. Rich draws it as a link, as `Markdown` does, and `onChange` gets it without a backslash, except where `Markdown` would then read the line otherwise, as with a bold address right behind a Thai or Japanese letter. A file name such as `tsdw.ts` gets none either. "Remove" is not offered on an address, which `Markdown` would draw as a link all the same.
- Shift and Enter in a paragraph that ends with a line break no longer takes away the letter before the cursor.

**Works differently, without an error**

- In Rich, a key that changes nothing in the Markdown, such as a space at the end of a line, no longer calls `onChange`.
