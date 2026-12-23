# MarkdownEditor

## Purpose

A box for writing formatted text that is stored as Markdown, with a rich mode, a plain mode and a preview.

## Use when

- People write longer text that needs formatting: a description, a comment, a note.
- The text is stored as Markdown and shown with `Markdown`.

## Do not use when

- The text is one line or has no formatting. Use `Input` or `Textarea`.
- You only show Markdown. Use `Markdown`.
- You need pictures, file uploads, @mention menus or several people editing at once. This editor does none of them.

## Options

<!-- options:start -->

### MarkdownEditor

| Option | Values | Default | Notes |
| --- | --- | --- | --- |
| `value` (required) | `string` |  |  |
| `onChange` (required) | `(value: string) => void` |  |  |
| `placeholder` | `string` |  |  |
| `aria-label` (required) | `string` |  |  |
| `rows` | `number` | `8` |  |
| `disabled` | `boolean` |  |  |
| `autoFocus` | `boolean` |  |  |
| `id` | `string` |  |  |
| `maxLength` | `number` |  |  |
| `className` | `string` |  |  |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLElement>` |  | Called for keys the editor itself did not use (Ctrl+Enter to send, Escape to cancel, …). |
| `decorateText` | `(text: string) => React.ReactNode` |  | Passed to the Preview (e.g. to highlight |

<!-- options:end -->

What each option does:

- `value` and `onChange`: the Markdown text and the function called with the new text. `onChange` gets a string, not an event.
- `aria-label`: the editor's name for screen readers. Required.
- `placeholder`: shown when empty, in the Write tab only. The Rich tab shows an empty box.
- `rows`: the height of the Write box, in lines of text. 8 by default.
- `disabled`, `autoFocus`, `id`, `maxLength`: as on a text box.
- `onKeyDown`: called for keys the editor did not use itself, such as Ctrl+Enter to send or Escape to cancel.
- `decorateText`: passed to the Preview's `Markdown`.

The three tabs:

- **Rich**: formatted as you type, with a toolbar. This is the default.
- **Write**: the Markdown itself in a plain text box, with a toolbar that adds Markdown around the selection. Typing `/` at the start of a line opens a menu of blocks to insert.
- **Preview**: the text drawn by `Markdown`.

When Rich is off: each time a text is opened, the editor checks whether the rich mode could hand that exact text back unchanged. If it could not (a bullet written with `*`, a heading underlined with `=`, an unusually spaced table), the text opens in Write with a one-line note, and the Rich tab is disabled. This stops the editor from rewriting text its author never touched.

The rich mode is loaded only when an editor first opens. Until then it shows "Loading editor…".

## Samples

| Sample | Shows |
| --- | --- |
| `rich` | Text that opens in Rich |
| `opensInWrite` | Text the rich mode would change, opened in Write with its note |
| `empty` | An empty editor |
| `disabled` | A disabled editor |

Press the Write and Preview tabs in any sample to see the other modes. In Write, type `/` on an empty line to see the block menu.

## Rules

1. **Store `value` exactly as `onChange` gives it.** Do not trim, clean or convert it. It is Markdown, never HTML.
2. **`onChange` is called only when the text changes.** Opening Preview, switching tabs, focusing and leaving do not call it. So "nothing changed" means nothing to save.
3. **Show the saved text with `Markdown`,** so people see what the Preview showed them.
4. **Always pass `aria-label`,** and when there is a visible label, pass `id` and point the label at it.
5. **Use `onKeyDown` for your own shortcuts.** Do not catch keys on a wrapper; the editor needs some of them, such as Enter in a list.
6. **Do not force a mode.** When a text opens in Write, that is the editor protecting the text.
7. **Expect a moment of "Loading editor…" the first time.** Do not hide or replace it; the box keeps its place so the page does not jump.
8. **Pasted content becomes plain text** in every mode. Formatting copied from a web page or a document is dropped on purpose.
