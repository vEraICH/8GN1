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
| `decorateText` | `(text: string) => React.ReactNode` |  | Passed to the Preview (e.g. to highlight |

<!-- options:end -->

What each option does:

- `value` and `onChange`: the Markdown text and the function called with the new text. `onChange` gets a string, not an event. It is called only when the text changes: showing the preview, switching modes, focusing and leaving do not call it, so no call means nothing to save.
- `aria-label`: the editor's name for screen readers. Required.
- `placeholder`: shown when empty, in Markdown mode only. Rich shows an empty box.
- `rows`: the height of the text box in both modes, in lines of text. 8 by default. Rich grows with its text; Markdown mode scrolls, and a person can drag the box larger.
- `aria-describedby`, `aria-invalid`: on the text being written, in both modes. In a `Field` whose `htmlFor` is the editor's `id`, the hint or the error is named by itself, after what you give; for an error, pass `aria-invalid` too, which gives the editor the red edge of an invalid `Textarea`.
- `disabled`, `autoFocus`, `id`, `maxLength`: as on a text box. A disabled editor still shows its text as Markdown and as a preview. `autoFocus` is for the box that is there first, not for the one a switch brings.
- `onKeyDown`: called for keys the editor did not use itself, such as Ctrl+Enter to send or Escape to cancel.
- `decorateText`: passed to the preview's `Markdown`.

## What it shows

One frame: a row of tools, and the text under it.

| In the row, left to right | What it does |
| --- | --- |
| Bold, Italic, Code | Format the selection |
| Link | In Rich, opens a small panel for the address: see *Links* below. In Markdown mode, writes `[text](address)` around the selection and selects the address |
| Bulleted list, Numbered list | Make the lines a list |
| Insert | Opens a menu of blocks: Heading, Quote, Code block, Table, Task list. `/` in the text opens blocks too: see *The slash* below |
| More (three dots) | Only in a narrow place: holds the tools that do not fit, each with its drawing and its name |
| Preview | Markdown mode only: draws the text with `Markdown`. The other tools are off meanwhile, and Undo and Redo change nothing: see *Undo under the preview* |
| MD | The switch of the Markdown mode, named "Markdown (MD)" |

- **Rich** is the default, with "MD" off: formatted as you type. It looks as `Markdown` will show it, also a single line break, which is a line; on a phone its text is one step larger, as in every field. Rich is there only when its engine is installed: see below.
- **Tasks** have their box in Rich. It looks as a `Checkbox` does, because it can be ticked; in `Markdown` it is switched off. A press on it ticks the task, by mouse or finger, and so does Ctrl or Cmd with Shift and Enter, with the cursor in the task. The box is no stop of the Tab key: a screen reader meets it in the text, a checkbox named "done". By finger it is 44 pixels wide, before the text, and as high as its task up to 44, so a task of one line has about 27. A disabled editor's boxes are only shown, and faded with its text.
- **Line breaks.** Shift and Enter makes one; it is written with a backslash at the end of the line. A single line break already in a text stays as it is. An empty line that you make beside one, with Enter or by emptying a line, is there to write on; until you do, what your app gets parts two paragraphs there, or has nothing at the start and the end of one. A text with two spaces before a break opens in Markdown mode, so that they are not lost. A cell of a table holds one line.
- **Markdown mode,** with "MD" on: the Markdown itself in a plain text box, and the tools write Markdown around the selection.
- **Keys:** the row is one stop for the Tab key, and the arrow keys, Home and End move inside it. In the text, Ctrl or Cmd with B is bold, with I italic, with E code and with K a link. On a Mac, Ctrl+E and Ctrl+K stay what they are in a text box. A shortcut of your app on the same key hears it too: let it pass when `event.defaultPrevented` is true.
- **A press on a tool leaves the selection in the text,** by mouse, finger or key.
- **No tool writes over chosen words.** A table goes after them, and in Rich under a table the cursor is in. Ctrl or Cmd with Z takes a tool back.
- **Every icon has a tooltip** with its name and its key. The editor needs no `TooltipProvider` of yours, and your provider's delays do not reach these tooltips.
- **In a narrow place** the row stays one line, and whole groups go behind "More": first the two lists, then Code and Link. Bold, Italic, Insert, Preview and MD never move. At a desk every tool shows from about 370 pixels of the editor's width, and on a phone from a screen of about 360 pixels, with a small margin around the editor. In Markdown mode, under about 280 pixels at a desk, Preview and MD stand on a second line. In a compact region at a desk each of these widths is about 30 pixels less, and with larger text they grow with it.
- **The chosen words under a menu.** While the menu of "Insert" or "More" is open, the words look chosen by a rule in the plug-in's `styles.css`, and are not the browser's own choice: `getSelection()` is empty, and Ctrl or Cmd with C copies nothing until the text has the focus again.

**Undo and the switch.** A switch between the two modes begins a new history: Undo in one does not take back what was done in the other.

**Undo under the preview.** While the preview is shown, Undo and Redo change nothing, by key, by menu or by a gesture, and go on where they stood when the person leaves it. A field of your own beside the editor keeps its Undo, its focus and its cursor. Nobody who listens to `input` on your form or your page meets a text that was undone unseen. Chrome and Safari have one Undo for all the text boxes of a page: when your field has nothing newer to take back, it stops at the editor's last step until the preview is left. In Safari, after Undo or Redo was asked for by its menu under the preview, Redo may need one press more.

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

**A plain address is a link by itself.** A web address (`https://…`, `www.…`) or a mail address that you type or paste into the text is drawn as a link, in Rich as in `Markdown`, and your app gets it as it stands. Where a Shift and Enter break, or bold, italics or a line through on a part of it, would change what it leads to, it is written as a link: `<address>` or `[words](address)`. And where a line would still not be read as it stands, as with a bold address right behind a Thai or Japanese letter, or letters like an address that is none (`http://localhost:PORT`), it is written with a backslash, `https\://`. `Markdown` shows no backslash there, and the text opens in Rich again.

- "Link" on it shows its address. "Apply" with another makes it a link to that one: `[the address as written](the other)`.
- There is no "Remove" on it, nor on a link whose words are its own address: `Markdown` draws every address as a link. To show one as letters only, mark it as Code.

No link can be made in a code block: "Link" does nothing there.

When Rich is off: each time a text is opened, the editor checks whether Rich could hand that exact text back unchanged. If it could not (a bullet written with `*`, a heading underlined with `=`, an unusually spaced table), the text opens in Markdown mode with a one-line note, and "MD" cannot be turned off; its tooltip says why. This stops the editor from rewriting text its author never touched.

Rich is loaded only when an editor first opens. Until then the box shows "Loading editor…", and the tools are drawn and off. "MD" is not: a person who does not want to wait writes in Markdown.

Pasted content becomes plain text in every mode. Formatting copied from a web page or a document is dropped on purpose.

## Getting Rich

Rich stands on an engine, `@milkdown/kit`, which is optional. To have it, install it beside the plug-in. There is nothing to import or switch on:

```sh
npm install @milkdown/kit@~7.23.0
```

Without it the editor is the Markdown mode, with Preview and no "MD" switch. It shows no note, and logs nothing in production. The first editor on a page can show "Loading editor…" for a moment, while it looks for the engine. webpack lists the missing package as a warning when it builds, also inside Next.js; the build succeeds.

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

Press "MD" in any sample to see the Markdown mode, and "Preview" there. Type `/` on an empty line to see the block menu.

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
3. **Always pass `aria-label`.** When there is a visible label, give it the same words, pass `id`, and point the label at it, as `Field` does with `htmlFor`. The `id` is on the editing box in both modes, and a click on the label puts the cursor in the editor in both.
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
