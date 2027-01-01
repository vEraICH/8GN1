# Markdown

## Purpose

Shows text written in Markdown as formatted content, safely, whoever wrote it.

## Use when

- You are showing text a person or an AI agent wrote in Markdown: a description, a comment, a note, a generated summary.

## Do not use when

- The text is your own interface wording. Write it as normal elements.
- The text is plain and must stay plain, such as a name or a title. Show it as text.
- You need pictures, embedded HTML or syntax colouring in code. This component leaves them out on purpose.
- You are letting someone write Markdown. Use `MarkdownEditor`.

## Options

<!-- options:start -->

### Markdown

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `children` (required) | `string` |  | The markdown source. |
| `className` | `string` |  |  |
| `decorateText` | `Decorate` |  | Applied to the plain text of paragraphs, list items, emphasis and table cells (never to code or link text), e.g. to highlight `@mentions`. |
| `data-testid` | `string` |  |  |
| `codeLabel` | `string` | `"Code"` | What a screen reader calls a block of code that scrolls sideways. |
| `tableLabel` | `string` | `"Table"` | What a screen reader calls a table that scrolls sideways. |

<!-- options:end -->

What each option does:

- `children`: the Markdown source, one string.
- `decorateText`: a function run on the plain text of paragraphs, list items, bold, italic and table cells. It returns what to draw instead. Use it to mark things such as @names. It is never run on code or on link text.
- `className`: added to the outer element.
- `codeLabel`, `tableLabel`: what a screen reader calls a block of code or a table that scrolls sideways.

What it supports: headings, paragraphs, bold, italic, struck-out text, links, bulleted, numbered and task lists, quotes, dividers, code in a line and in blocks, and tables.

What it refuses, by design:

- **HTML.** Tags in the text are shown as written and never become elements.
- **Pictures.** They are left out; nothing is fetched.
- **Unsafe links.** Only `http:`, `https:`, `mailto:` and `#` links to the same page are kept. Anything else, including `javascript:` and relative links, keeps its words and loses its link.
- **Very long text.** Over 100 kB (`MARKDOWN_MAX_BYTES`) it is shown as plain text with a note.

A line break the writer put in a paragraph or in a list item stays a line break, also inside a quote. A numbered list starts at the number it was written with, and one with a number of three digits or more has more room before it. On a page from right to left, bullets, numbers, boxes and the line beside a quote stand on the right.

Links to other sites open in a new tab. Headings are drawn two levels down, so `#` in the text becomes a level 3 heading and never competes with the page's own headings. The largest is as large as the title of a card, 16.9 pixels. The text is 15, tables and code are 13.1. A smaller text size in `className` reaches the paragraphs, the lists and the quotes; headings, tables and code keep their own size.

`safeMarkdownUrl` is exported: the same link rule, for use elsewhere.

## Samples

| Sample | Shows |
| --- | --- |
| `text` | Headings, paragraphs, emphasis, a link and lists |
| `tasksAndTable` | A task list and a table |
| `tasks` | Tasks with bold words, code, a link, tasks under a task, and two paragraphs |
| `codeAndQuote` | Code, a quote and a divider |
| `refused` | HTML, a picture and unsafe links being refused |
| `decorated` | `decorateText` marking @names |
| `tooLong` | Text over the size limit, shown plain |

## Rules

1. **Use this for every piece of Markdown shown.** Do not add another Markdown library, and never put written text into the page as HTML.
2. **Do not try to turn HTML, pictures or other links back on.** The refusals are the safety of the component, not gaps.
3. **Pass the text as it was written.** Do not clean, escape or shorten it first; shortening can cut a link or a code block in half.
4. **Make sure a level 2 heading comes before it on the page,** since its largest heading is level 3.
5. **Keep `decorateText` cheap and safe.** It runs on every piece of text. Return text or simple elements, never HTML built from the text.
6. **Set width on a container.** Tables and code blocks scroll sideways inside it. While one can scroll it is a stop of the Tab key, a group that a screen reader calls `codeLabel` ("Code") or `tableLabel` ("Table"). Give both in the language of the page.

## What this plug-in cannot promise

- **What the written text holds:** its headings and their order, where its links lead, its length. It is known only when the app runs. `Markdown` refuses what is unsafe; it cannot make a text well formed.
- **How the rich editor behaves inside:** typing, pasting, selecting, an input method for another script, a screen reader on the editing surface. That is the engine's.
- **That a newer engine still refuses HTML, pictures and unsafe links.** Our tests hold it for the proven versions, which `manifest.json` in the package names.
- **That Rich keeps a text letter for letter.** The editor opens a text in Markdown mode when Rich could change it; a text edited in Rich may come back written differently.
- **Speed on a very long text.**
