# @8gn1/plugin-markdown

## 0.1.0

### Minor Changes

- The first version of `@8gn1/plugin-markdown`: `Markdown` and `MarkdownEditor`, which were in `@8gn1/ui` until 0.1.1. It needs `@8gn1/ui` 0.2.0.
  
  **What you must change**
  
  - Install `@8gn1/plugin-markdown`, `react-markdown` and `remark-gfm`, and `@milkdown/kit` for Rich (without it the editor is the Markdown mode, with its preview).
  - Import from `@8gn1/plugin-markdown` (and `@8gn1/plugin-markdown/rich`), and load `@8gn1/plugin-markdown/styles.css` after the theme.
  - `richPreset` is gone, and so are the class names under `.md-rich`.
  
  **What looks different**
  
  - Text is one step larger: 15 pixels on 22 (13.125). Headings, tables, code and corners follow the theme.
  - The editor is one frame with one row of tools. "Write" is the switch "MD", "Preview" stands beside it, and heading, quote, code block, table and task list are under "Insert". A narrow editor shows "More". A short text makes it 227.13 pixels high (200.75), 220.25 in a compact region.
  - Tasks have their box in Rich, a single line break is a line there too, and lists and quotes follow right to left.
  
  **What works differently**
  
  - In Rich, Ctrl or Cmd with K opens the link panel, and `/` at the start of a line opens the blocks; `/table` then Enter makes a table, Escape first gives a new line. In the Markdown mode Ctrl or Cmd with E writes code and with K a link. Your `onKeyDown` does not get these keys; an app shortcut on the same keys should leave out an event whose `defaultPrevented` is true. Escape in the rich text is left to what is around the editor.
  - The row of tools is one Tab stop, reached inside with the arrow keys.
  - A new `value` from outside starts Undo again: give the editor a `key` that names the record. Undo does nothing under the preview. A `value` equal to a text that `onChange` gave in the last five seconds is taken for a late answer and not shown.
  - `onChange` leaves out spaces at the ends of lines.
  - With a `Field` that has `htmlFor` and an editor with the same `id`, a screen reader says the error or hint. The editor takes `aria-describedby` and `aria-invalid`.
  - While the "Insert" or "More" menu is open, copy takes nothing. Tailwind may warn that `highlight` is not a pseudo-element; it does no harm.
  - `Markdown` has `codeLabel` and `tableLabel`: a code block or a table that scrolls is a Tab stop with that name.
  
  **Your tests** find no `tablist`: "Markdown (MD)" and "Preview" are buttons with `aria-pressed`, the block tools are `menuitem`s, and a `paste` event sent by hand to the Markdown mode adds no text.
  
  **Put right**
  
  - A tool or a paste no longer writes over chosen words, and a table asked for inside a table goes under it.
  - Text with spaces at the ends of lines or of bold words, or with a plain web address, no longer opens in Markdown mode the next time.
  - A list that starts at 3, a task with bold words or a link, and a long word in a heading are drawn right.

### Patch Changes

- **Known limit.** In the editor's Rich mode on an iPhone, after Return has chosen from the `/` list, the next word begins with a small letter ([#800](https://github.com/vEraICH/8GN1/issues/800)). Press Shift.
- Updated dependencies
  - @8gn1/ui@0.2.0
