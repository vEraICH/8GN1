# MarkdownEditor

## Purpose

A box for writing formatted text that is stored as Markdown, with a rich mode, a Markdown mode and a preview.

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
| `id` | `string` |  | Put on the editing box in both modes. Point a visible `<label htmlFor>` at it. |
| `aria-describedby` | `string` |  | Put on the editing box in both modes. In a `Field` whose `htmlFor` is the `id`, its message is named after these by itself. |
| `aria-invalid` | `React.AriaAttributes['aria-invalid']` |  | Put on the editing box in both modes. `true` gives the frame the edge and the focus ring of an invalid `Textarea`. |
| `maxLength` | `number` |  |  |
| `className` | `string` |  |  |
| `onKeyDown` | `React.KeyboardEventHandler<HTMLElement>` |  | Called for keys the editor itself did not use (Ctrl+Enter to send, Escape to cancel, …). |
| `decorateText` | `(text: string) => React.ReactNode` |  | Passed to the Preview, e.g. to highlight the names of people in a text. |

<!-- options:end -->

What each option does:

- `value` and `onChange`: the Markdown text and the function called with the new text. `onChange` gets a string, not an event. It is called only when the text changes, so no call means nothing to save. The editor has no `name`: a form does not send its text by itself.
- `aria-label`: the editor's name for screen readers. Required.
- `placeholder`: shown when empty, in Markdown mode only. Rich shows an empty box.
- `rows`: the height of the text box in both modes, in lines of text. 8 by default. Rich grows with its text; Markdown mode scrolls, and a person can drag the box larger.
- `maxLength`: **stops only typing in Markdown mode.** Rich, a paste and a tool go past it. For a limit, check the length of `value` yourself and say it with the `Field`'s `error` and `aria-invalid`.
- `id`, `aria-describedby`, `aria-invalid`: put on the text being written, in both modes.
- `disabled`, `autoFocus`: as on a text box. A disabled editor still shows its text, also as a preview. `autoFocus` is for the box that is there first, not for the one a switch brings.
- `onKeyDown`: called for keys the editor did not use itself, such as Ctrl or Cmd with Enter to send, or Escape to cancel.
- `decorateText`: passed to the preview's `Markdown`.

In a form, with a label and a message:

```tsx
<Field label="Description" htmlFor="description" error={error}>
  <MarkdownEditor id="description" aria-label="Description" aria-invalid={error ? true : undefined} value={text} onChange={setText} />
</Field>
```

`Field` names the hint or the error to a screen reader by itself. `aria-invalid` gives the red edge.

## What it shows

One frame: a row of tools, and the text under it.

| In the row, left to right | What it does |
| --- | --- |
| Bold, Italic, Code | Format the selection |
| Link | In Rich, opens a small panel for the address: see *Links* below. In Markdown mode, writes `[text](address)` around the selection and selects the address |
| Bulleted list, Numbered list | Make the lines a list |
| Insert | Opens a menu of blocks: Heading, Quote, Code block, Table, Task list. `/` in the text opens blocks too: see *The slash* below |
| More (three dots) | Only in a narrow place: holds the tools that do not fit, each with its drawing and its name |
| Preview | Markdown mode only: draws the text with `Markdown`. The other tools are off meanwhile, and so are Undo and Redo |
| MD | The switch of the Markdown mode, named "Markdown (MD)" |

- **Rich** is the default, with "MD" off: formatted as you type. It looks as `Markdown` will show it, also a single line break, which is a line.
- **Markdown mode,** with "MD" on: the Markdown itself in a plain text box, and the tools write Markdown around the selection.
- **Tasks** have their box in Rich, and can be ticked: by mouse, by finger, or with Ctrl or Cmd with Shift and Enter while the cursor is in the task. A screen reader meets a checkbox named "done"; it is no stop of the Tab key. A disabled editor's boxes are only shown, and so are those that `Markdown` draws.
- **Line breaks.** Shift and Enter makes one; it is written with a backslash at the end of the line. A single line break already in a text stays as it is. An empty line that you make beside one is there to write on; until you do, your app gets two paragraphs there, or nothing at the start or the end of one. A cell of a table holds one line.
- **Keys:** the row is one stop for the Tab key, and the arrow keys, Home and End move inside it. In the text, Ctrl or Cmd with B is bold, with I italic, with E code and with K a link. On a Mac, Ctrl+E and Ctrl+K stay what they are in a text box. A shortcut of your app on the same key hears it too: let it pass when `event.defaultPrevented` is true.
- **The chosen words:** no tool writes over them, and they stay chosen after it, except that "Link" in Markdown mode selects the address, and a table goes after them. Ctrl or Cmd with Z takes a tool back. In Rich, while the menu of "Insert" or "More" is open, the words look chosen but `getSelection()` is empty, and copy copies nothing.
- **Every icon has a tooltip** with its name and its key. The editor needs no `TooltipProvider` of yours, and your provider's delays do not reach these tooltips.
- **In a narrow place** whole groups go behind "More": first the two lists, then Code and Link. The other tools never move. Every tool shows from about 370 pixels of the editor's width at a desk, and on a phone from a screen of about 360 pixels, with a small margin around the editor. In Markdown mode, under about 280 pixels at a desk, Preview and MD stand on a second line. In a compact region at a desk these widths are about 30 pixels less, and with larger text they are more.
- **Undo** starts again at each switch between the two modes. While the preview is shown, Undo and Redo change nothing, and go on where they stood afterwards. In Chrome and Safari, which have one Undo for all the text boxes of a page, a field of your own beside the editor cannot undo past the editor's last step meanwhile.
- **Pasted content** becomes plain text in every mode. Formatting copied from a web page or a document is dropped on purpose.

## When there is no Rich

- **A text that Rich would change.** Each time a text is opened, the editor checks whether Rich could hand that exact text back unchanged. If it could not (a bullet written with `*`, a heading underlined with `=`, two spaces before a line break, an unusually spaced table), the text opens in Markdown mode with a one-line note, and "MD" cannot be turned off; its tooltip says why. So the editor never rewrites text its author did not touch.
- **No engine.** Rich stands on `@milkdown/kit`, which is optional. Without it the editor is the Markdown mode, with Preview and no "MD" switch. It shows no note, and logs nothing in production. To have Rich, install it; there is nothing to import or switch on:

  ```sh
  npm install @milkdown/kit@~7.23.0
  ```

  webpack, also inside Next.js, lists the missing package as a warning; the build succeeds.
- **While the engine loads,** or the editor finds that there is none, the first time an editor opens, the box shows "Loading editor…" and the tools are off. "MD" is not: a person who does not want to wait writes in Markdown.

## The slash

A `/` typed at the start of a line opens a list of blocks under that line. The letters typed after it filter the list, Up and Down move in it, Enter, Tab or a press chooses, and Escape closes it and leaves the slash and the letters. Typing on opens it again. A slash that is pasted opens nothing. Ctrl or Cmd with Z takes the block back and returns what was typed.

In both modes the list stands under the line of the `/`, or above it where there is less room below. Above a phone's keyboard it stays in what is seen, and scrolls where there is little room. With forced colours (Windows' contrast themes) the block the keyboard is on has the system's own colours for what is chosen.

| Mode | Blocks | Where |
| --- | --- | --- |
| Rich | Those of "Insert" | Only at the start of a line, as it is seen, in a paragraph of the text itself. In a list, a quote, a table, a heading or code, `/` is only a slash |
| Markdown | Those of "Insert", a smaller heading, the two lists and a divider | At the start of a line, after spaces too |

In Rich the block takes that line only, with the words that stand on it; a table goes above them. While the list is open it takes Up, Down, Enter, Tab and Escape: your `onKeyDown` does not get them, and a `Dialog` around the editor stays open at that Escape. **Somebody who writes `/table` and then presses Enter for a new line gets a table:** Escape first, or Undo after.

## Links

In Rich, "Link", or Ctrl or Cmd with K, opens a panel with one field for the address, "Apply" and, on a link, "Remove". Enter applies.

| With | "Apply" | "Remove" |
| --- | --- | --- |
| Words chosen | makes them one link | takes off every link the choice touches, whole |
| The cursor or the choice inside one link | gives the whole link the new address; the address as it was changes nothing | takes off the whole link |
| Nothing chosen, on no link | puts the address in as its own words, linked | is not there |

After "Apply", "Remove" and Escape the text has the focus, and the choice is as it was. In a `Dialog`, Escape closes the panel only.

What a person types becomes the address like this:

- `example.com` gets `https://`, and an e-mail address gets `mailto:`.
- An address with `https:`, `http:` or `mailto:`, or one that begins with `/`, `#`, `.` or a folder (`docs/guide.md`), is taken as typed. A folder has no dot and no port, so `intranet/wiki` is one too: write `https://` before it. A file beside the text is written `./guide.md`: `guide.md` would be the site `guide.md`. **`Markdown` draws no link for any of these but `#`:** Rich shows and keeps one, and the preview and the reader show its words only.
- Anything else is refused, and the panel says "This address cannot be used.": another scheme, such as `javascript:` or `data:`, an address that names another site without a scheme (`//example.com`), and an address with a space in it (write `%20`).

A link already in a text keeps its address as it is written there.

**A plain address is a link by itself.** A web address (`https://…`, `www.…`) or a mail address that you type or paste is drawn as a link, in Rich as in `Markdown`, and your app gets it as it stands. Where it would otherwise be read differently, as with bold on a part of it, it is written as `<address>`, as `[words](address)` or as `https\://`. `Markdown` shows it the same.

- "Link" on it shows its address. "Apply" with another makes it a link to that one: `[the address as written](the other)`.
- There is no "Remove" on it, nor on a link whose words are its own address: `Markdown` draws every address as a link. To show one as letters only, mark it as Code.

No link can be made in a code block: "Link" does nothing there.

## Samples

| Sample | Shows |
| --- | --- |
| `rich` | Text that opens in Rich |
| `asRead` | A line break, tasks with their boxes and a list from 100, as `Markdown` shows them |
| `opensInMarkdown` | Text Rich would change, opened in Markdown mode with its note |
| `table` | A table in Rich, inside a card |
| `empty` | An empty editor |
| `disabled` | A disabled editor |
| `withLabel` | A visible label joined to the editor by `id` |
| `invalid` | An editor in a `Field` with an error |
| `narrow` | A narrow box, where some tools are behind "More" |

Press "MD" in a sample that opens in Rich to see the Markdown mode, and "Preview" there. Type `/` on an empty line to see the block menu.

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
2. **Show the saved text with `Markdown`,** so people see what the preview showed them.
3. **Always pass `aria-label`.** With a visible label, give both the same words and point the label at the editor's `id`, as `Field` does with `htmlFor`.
4. **Use `onKeyDown` for your own shortcuts.** Do not catch keys on a wrapper; the editor needs some of them, such as Enter in a list.
5. **Do not force a mode.** When a text opens in Markdown mode, that is the editor protecting the text.
6. **Do not hide or replace "Loading editor…".** It shows for a moment the first time, and its box keeps the place so the page does not jump.
7. **Do not add tools to the row.** A new block belongs in "Insert".
8. **Do not put the editor in a box narrower than 210 pixels.**
9. **Do not offer a second switch between the modes outside the editor.**
10. **Give the editor a new `key` for a new record: `key={record.id}`.** A new `value` from outside starts Undo again, but the editor cannot tell two records with the same text apart, nor yours from its own when only spaces at the ends of lines differ. In Markdown mode Undo is the browser's: after a text that you set or change, it may do nothing, and a redo there is not promised.

## What this plug-in cannot promise

- **What the written text holds:** its headings and their order, where its links lead, its length. It is known only when the app runs. `Markdown` refuses what is unsafe; it cannot make a text well formed.
- **How the rich editor behaves inside:** typing, pasting, selecting, an input method for another script, a screen reader on the editing surface. That is the engine's.
- **That a newer engine still refuses HTML, pictures and unsafe links.** Our tests hold it for the proven versions, which `manifest.json` in the package names.
- **That Rich keeps a text letter for letter.** The editor opens a text in Markdown mode when Rich could change it; a text edited in Rich may come back written differently.
- **Speed on a very long text.**
