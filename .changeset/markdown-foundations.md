---
"@8gn1/plugin-markdown": minor
---

`Markdown` and `MarkdownEditor` take their text from the type ladder, their corners from the corner dial and their colours from the text roles. Text is one step larger than in `@8gn1/ui` 0.1, so a long text is longer on the page.

Sizes are in pixels, a text size on its line height, at the default corner step. Where one number stands, it is the same in compact and in comfortable; two numbers are compact / comfortable.

**`Markdown`, and the text in Rich**

| What | Old | New |
|---|---|---|
| Text | 13.125 on 18.75; in Rich on 20.3 | 15 on 22 |
| `#` | 15 on 22.5; in Rich on 23.3 | 16.875 on 24 |
| `##` and `###` | 13.125 on 18.75; in Rich on 20.3 | 15 on 22 |
| `####` and smaller | 11.25 on 15, in Rich on 17.4, grey capitals | 13.125 on 20, the main colour, no capitals |
| Table | 11.25 on 15; in Rich on 17.4 | 13.125 on 20 |
| Block of code | 11.25 on 15; in Rich on 17.4; with no language named 9.6 on 12.75 | 13.125 on 20 |
| Code in a line | 85% of the text around it | 13.125 on 20 |
| Colour of the text | the second grey, `foreground-2` | the main colour |
| Colour of a quote | the second grey; in Rich the muted grey | the muted grey |
| Room for the marks of a list | 18.75 / 21.875; in Rich 18.75 | 22.5 / 26.25 |
| Room for the box of a task, in `Markdown` | the box stood in the line, at the left edge | the box stands in the margin, where the mark of a list stands |
| The box of a task | 13 | 13.1 / 15.3 |
| Corner of code in a line | 4 | 3.75, and it follows the corner dial |
| Corner of a block of code | 5.625; in Rich 6 | 7.5, and it follows the corner dial |
| Lines of tables, blocks and dividers | 1, `border` | the same |
| Line beside a quote | 2, `border-strong` | the same |

**The box of `MarkdownEditor`**

| What | Old | New |
|---|---|---|
| Corner of the box in Rich | 6 | 3.75, as every field |
| Text in Write | 13 on 21.1 | 15 on 22 |
| Text in Rich and Write on a phone | 13.125 on 20.3 in Rich, 16.875 on 27.4 in Write | 16.875 on 24 in both |
| Height in Rich, 8 rows and a short text | as high as its text | 187.25 / 189.125 |
| Height in Write, 8 rows | 182.25 / 184.125 | 187.25 / 189.125 |
| Room inside the box in Rich | 5.6 and 7.5 | 5.6 and 7.5 / 6.6 and 8.75 |
| Focus ring in Rich | a shadow | an outline |
| Disabled in Rich | faded to 60% | faded to 50%, as every field |
| The note above the box | 11.25 | 13.125 on 20 |
| "Nothing to preview yet." | 13.125 on 18.75, the faint grey | 15 on 22, the muted grey |
| The menu after `/`: its corner, its items' corners | 8 and 6 | 7.5 and 3.75, and they follow the corner dial |
| The menu after `/`: its border and shadow | `border-strong`, `shadow-raised` | `border`, `shadow-overlay` |
| The menu after `/`: its ground (differs only in dark) | `surface-raised` | `surface`, as every other menu |
| The menu after `/`: its text | 13.125 on 18.75, the second grey | 13.125 on 20, the main colour |
| The menu after `/`: the hint of an item | 11 on 15.7 | 11.25 on 16 |

**Put right**

- The number of a numbered list stands beside its text, also with space between the items.
- No empty line is drawn under a list inside a list.
- In Rich the box is as high as `rows` says, and as high as in Write.
- A numbered list that starts at 3 is drawn from 3.
- A quote inside an item of a list has no empty line above and below it.
- A task reads as a normal item. Bold words, code, a link or a list in it no longer stand beside each other in columns, and its text starts where the text of every other item starts.
- A long word in a heading breaks, and no longer leaves the column.
- A hard line break is drawn once, not twice.
- Code in a line that breaks over two lines has rounded ends on both.
- The rich editor no longer writes a warning about `white-space` to the console.

**Works a little differently**

- A text colour in `className` reaches the paragraphs too. They had a colour of their own.
- Two spaces typed in Rich are saved as two normal spaces.

Each writes its name on its element: `data-8gn1-markdown` and `data-8gn1-markdown-editor`. The class names under `.md-rich` in the stylesheet are gone: a rule of your own that built on them has nothing to hold on to.
