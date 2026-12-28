# MarkdownEditor

## Purpose

A box for writing formatted text that is stored as Markdown, with a rich mode, a plain mode and a preview.

## Use when

- People write longer text that needs formatting: a description, a comment, a note.
- The text is stored as Markdown and shown with `Markdown`.

## Do not use when

- The text is one line or has no formatting. Use `Input` or `Textarea` from `@8gn1/ui`.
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
| `id` | `string` |  | Put on the editing box in Rich and in Write. Point a visible `<label htmlFor>` at it. |
| `maxLength` | `number` |  |  |
| `className` | `string` |  |  |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLElement>` |  | Called for keys the editor itself did not use (Ctrl+Enter to send, Escape to cancel, …). |
| `decorateText` | `(text: string) => React.ReactNode` |  | Passed to the Preview (e.g. to highlight |

<!-- options:end -->

What each option does:

- `value` and `onChange`: the Markdown text and the function called with the new text. `onChange` gets a string, not an event. It is called only when the text changes: opening Preview, switching tabs, focusing and leaving do not call it, so no call means nothing to save.
- `aria-label`: the editor's name for screen readers. Required.
- `placeholder`: shown when empty, in the Write tab only. The Rich tab shows an empty box.
- `rows`: the height of the box in Rich and in Write, in lines of text. 8 by default. Rich grows with its text; Write scrolls, and a person can drag it larger.
- `disabled`, `autoFocus`, `id`, `maxLength`: as on a text box.
- `onKeyDown`: called for keys the editor did not use itself, such as Ctrl+Enter to send or Escape to cancel.
- `decorateText`: passed to the Preview's `Markdown`.

The three tabs:

- **Rich**: formatted as you type, with a toolbar. It looks as `Markdown` will show it; on a phone its text is one step larger, as in every field. A task has no box here: its text stands where `Markdown` puts it, and the box shows in Preview. This is the default. It is there only when its engine is installed: see below.
- **Write**: the Markdown itself in a plain text box, with a toolbar that adds Markdown around the selection. Typing `/` at the start of a line opens a menu of blocks to insert.
- **Preview**: the text drawn by `Markdown`.

When Rich is off: each time a text is opened, the editor checks whether the rich mode could hand that exact text back unchanged. If it could not (a bullet written with `*`, a heading underlined with `=`, an unusually spaced table), the text opens in Write with a one-line note, and the Rich tab is disabled. This stops the editor from rewriting text its author never touched.

The rich mode is loaded only when an editor first opens. Until then it shows "Loading editor…".

Pasted content becomes plain text in every mode. Formatting copied from a web page or a document is dropped on purpose.

## Getting Rich

Rich stands on an engine, `@milkdown/kit`, which is optional. To have it, install it beside the plug-in. There is nothing to import or switch on:

```sh
npm install @milkdown/kit@~7.23.0
```

Without it the editor has two tabs, Write and Preview, and opens in Write. It shows no note, and logs nothing in production. The first editor on a page can show "Loading editor…" for a moment, while it looks for the engine. webpack lists the missing package as a warning when it builds, also inside Next.js; the build succeeds.

## Samples

| Sample | Shows |
| --- | --- |
| `rich` | Text that opens in Rich |
| `opensInWrite` | Text the rich mode would change, opened in Write with its note |
| `table` | A table in Rich, inside a card |
| `empty` | An empty editor |
| `disabled` | A disabled editor |
| `withLabel` | A visible label joined to the editor by `id` |

Press the Write and Preview tabs in any sample to see the other modes. In Write, type `/` on an empty line to see the block menu.

## Checking your own texts

The editor opens a text in Rich only if the rich editor would hand it back unchanged. A project can ask the same question of its own texts, for example in a test that guards real content. The three helpers have an import path of their own, because loading them loads the rich editor:

```ts
import { richProfileFor, richRoundTrips, richSerialize } from "@8gn1/plugin-markdown/rich";

await richRoundTrips(text); // true: Rich would hand this text back unchanged
await richProfileFor(text); // "spaced", "tight", or null when it would open as plain markdown
await richSerialize(text, "tight"); // the text as the rich editor would write it
```

They need `@milkdown/kit`, and fail without it. Use this path only in tests and tools. In the interface, `MarkdownEditor` loads the rich editor by itself, when an editor first opens.

## Rules

1. **Store `value` exactly as `onChange` gives it.** Do not trim, clean or convert it. It is Markdown, never HTML.
2. **Show the saved text with `Markdown`,** so people see what the Preview showed them.
3. **Always pass `aria-label`.** When there is a visible label, give it the same words, pass `id`, and point the label at it, as `Field` does with `htmlFor`. The `id` is on the editing box in Rich and in Write, and a click on the label puts the cursor in the editor in both.
4. **Use `onKeyDown` for your own shortcuts.** Do not catch keys on a wrapper; the editor needs some of them, such as Enter in a list.
5. **Do not force a mode.** When a text opens in Write, that is the editor protecting the text.
6. **Do not hide or replace "Loading editor…".** It shows for a moment the first time, and its box keeps the place so the page does not jump.

## What this plug-in cannot promise

- **What the written text holds:** its headings and their order, where its links lead, its length. It is known only when the app runs. `Markdown` refuses what is unsafe; it cannot make a text well formed.
- **How the rich editor behaves inside:** typing, pasting, selecting, an input method for another script, a screen reader on the editing surface. That is the engine's.
- **That a newer engine still refuses HTML, pictures and unsafe links.** Our tests hold it for the proven versions, which `manifest.json` in the package names.
- **That Rich keeps a text letter for letter.** The editor opens a text in Write when Rich could change it; a text edited in Rich may come back written differently.
- **Speed on a very long text.**
