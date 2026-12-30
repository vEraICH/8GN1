# The design of the Markdown plug-in

How `Markdown` and `MarkdownEditor` work, and why. What a caller does with them is in `markdown.md` and `markdown-editor.md`.

## Markdown
`Markdown` is the one way the product draws markdown that a person or an agent wrote (descriptions, comments, agent notes, relay cards, a decision's why, the ship note). Safe by construction: **no raw HTML** (it shows as literal text), **no images** (not elements at all), links keep only `http:` / `https:` / `mailto:` / `#anchors` and open in a new tab with `rel="noopener noreferrer nofollow"`; GFM tables, task lists (read-only checkboxes), fenced code and strikethrough render; over 100 kB it is plain text with a note. A single newline inside a paragraph or a list item stays a visible line break. The parser also puts newlines of its own between the blocks of a list item and after a hard break; those are taken out before drawing, because a list item keeps its newlines: drawn, they pushed the text off the line of its number. `decorateText` lets a caller dress plain text (the activity feed highlights `@mentions`) — never code or link text. Never render user text any other way (`dangerouslySetInnerHTML` is not an option).
```tsx
<Markdown>{item.description}</Markdown>
<Markdown decorateText={mentionRuns}>{comment.body}</Markdown>
```

## The look, in one place
Every size, corner, line and colour of written text is in `src/written-text.tsx`, by element, and comes from the theme's foundations. `Markdown` puts those classes on its elements. The rich editor draws its own elements, so its box carries the same classes, each behind the element it is for; `written-text.test.ts` holds the two lists in step. So what you edit looks like what you read, and a change is made in one file. Five things differ on purpose: the rich editor's box is a text field (`src/rich-box.tsx`), on a phone its text takes the title step, below which an iPhone zooms the page, and its headings are then not smaller than its text; a long word in it breaks anywhere (`wrap-anywhere`), because nothing around the engine's table scrolls, while in `Markdown` a wide table scrolls sideways; and a task has no box in it yet (#440).

A task is an item like every other. Its box stands in the margin, where the mark of a list stands, and takes no room in the line: its width and the space after it are its negative margin.

The headings are calm (the owner, 28 December 2026): 16.875, 15, 15 and 13.125 pixels. Markdown mostly stands inside something else, and is not louder than the title of what it stands in.

`rows` is the room for that many lines, as on a text box, so Rich and Markdown mode are equally high. The box is measured from its content (`box-content`), and the room is on the box itself: the engine puts an element of its own around it, so a height on our outer element does not reach it.

## MarkdownEditor
`MarkdownEditor` is the one place markdown is **written**. One frame with a row of tools and the text under it ([the editor's design](../../docs/design/0.2.0-editor.md)). Two modes: **Rich** (Milkdown, the default when the text allows it) and **Markdown** (a plain text box; the tools insert markdown around the selection, and a `/` menu at the start of a line inserts blocks as text; Rich has one too, see below), turned on and off by the switch "MD", with a second switch "Preview" (`Markdown`). Controlled: `value` in, `onChange(value: string)` out; opening, switching modes, focusing and blurring never call `onChange` (a save with no change writes nothing); `onKeyDown` receives the keys the editor did not use (Ctrl+Enter to send); a paste inserts plain text only in every mode (HTML is never stored). Milkdown is a **dynamic import** (`markdown-editor.engine.ts` is its only importer) and **optional**: in a project without `@milkdown/kit` there is no switch "MD", and nothing is said about it: a page that only reads markdown pays nothing; the lazy chunks are about 119 kB gzip (370 kB minified, eight files), on top of the ~70 kB gzip shell that `Markdown` already needs.
```tsx
<MarkdownEditor aria-label="Description" value={text} onChange={setText} rows={8} />
```
**The per-document safety net.** When a text is opened, the rich editor's own parse → document → serialize is run on it (`richRoundTrips`). Identical, after CRLF → LF and one trailing newline, and it opens in Rich. Anything else opens in **Markdown** mode with the line *"This text uses formatting the rich editor would change, so it opens as plain markdown."*, and "MD" cannot be turned off until the text is one Rich can keep (re-checked as the text is edited, and again when "MD" is pressed). So the rich editor never re-formats text its owner did not touch, whatever the text is.

**The slash** (`markdown-editor.slash.tsx`) is one list for both modes; the focus stays in the text, which names the chosen option with `aria-activedescendant`. In Rich a plug-in of the engine looks behind the cursor after every change: it opens for a typed `/` at the start of a line of a paragraph that stands directly in the text (not in a list, a quote, a table, a heading or code; a line that is only wrapped in the Markdown is no new line). Its keys come before the engine's own. The choice takes the typed letters away, sets the line apart as a paragraph and runs the same command as "Insert"; the engine would make two or three steps of Undo of that, so what follows the first change is marked as appended to it. The browser draws the list above the page (a `popover` that we show and place), because a dialog or another part that scrolls would cut it; in Markdown mode it still lies under the text box and can be cut. The list closes by itself when the text loses the focus, which a menu and the link panel take.

**The row of tools** (`markdown-editor.toolbar.tsx`). One `toolbar`, one tool of it reached by Tab. Tools act on `click` and cancel `mousedown`, so a mouse or a finger leaves the focus, the selection and the keyboard in the text; a key moves to the row, and the tool gives the focus back. Four things were found only in a browser and are held by code: a small button's 44-pixel area on a phone lay over its neighbour, so here it is as wide as the button; a `<label>` around the editor belongs to the first tool, so a click on its words or in the rich text is cancelled; a tool switched off under the focus hands it to another tool; and "Insert", opened from the text and closed with no choice, gives the focus back to the text. The editor brings a `TooltipProvider` of its own, so that a client who has none is not asked for one.

**"More".** Groups go behind it, the lists first, then "Code" and "Link" (`fit`, in the toolbar file). It is measured and set in the page itself, before the screen is drawn, with no new render: each group and "More" are only hidden or shown, so a tool never loses its place in React, and the row is never seen in two lines. A line of no height asks for the width of all tools, so a box that takes its width from the row does not get narrower when a group moves, and then keep it away for good. Where even that does not fit (Markdown mode, under about 250 pixels at a desk), the row takes a second line: else "Preview" or "MD" could not be reached. The design's "never a second row" does not hold there.

**The link panel** (`markdown-editor.link.tsx`) is 8GN1's `Popover` with no trigger. It is laid at an empty mark over "Link", or over "More" while "Link" is in there, so it follows a box that changes. It closes by itself on Escape and on a press outside and does not say which; the editor hears the key first, and gives the text the focus after Escape only. What a typed address may become is `typedLinkUrl` (`markdown/markdown-url.ts`), and `editorLinkUrl` has the last word, as for every link the editor holds.

**The editor gate (2 Nov 2026).** 74 real descriptions (in this repository: with every letter and digit replaced at random, keeping the Markdown structure) were pushed through each editor's own parse → document → serialize; allowed normalisation: CRLF → LF and one trailing newline.

| Editor | Round-trip | Why it failed | Bundle (min / gzip) |
|---|---|---|---|
| Milkdown 7.23, untuned | 72 / 74 | escapes every `[`: `[stretch, post-demo]` → `\[stretch, post-demo]` | 439 kB / 134 kB |
| **Milkdown 7.23 + two serializer settings — ships** | **74 / 74** | the bracket rule: `[` is escaped only where it can start a link, reference or definition (`[`…`]` then `(`, `[` or `:`); bullets are written `-`, a thematic break `---`, and the blank line before a list follows the document (two profiles) | lazy chunk 327 kB / 100 kB |
| Tiptap 3.32 + @tiptap/markdown | 66 / 74 | escapes `_` inside words (`build\_order`), `~` and `[+]` | 491 kB / 154 kB |
| Lexical 0.53 + @lexical/markdown | 58 / 74 | escapes `**` and `[`, writes `&#91;`, re-nests bold around links | 501 kB / 163 kB |

**What the 74 do not cover, measured (owner ruling, 2 Nov: write `-` bullets).** The 74 are prose with bold, links and code spans — no lists, tables or fences — so a second fixture set, `test/fixtures/structured-texts.json`, holds 68 texts with structure: 24 descriptions that have lists (all `-` and numbered lists), 36 sections of documentation that have tables, fences and numbered lists, and 8 generated ship notes. All with their letters and digits replaced the same way. How many open in Rich under the safety net (the rest open in Markdown mode, unchanged):

| Kind | Before `-` bullet | After `-` bullet | After profiles + `---` |
|---|---|---|---|
| the 74 prose descriptions | 74 / 74 | 74 / 74 | 74 / 74 |
| Descriptions with lists | 0 / 24 | 0 / 24 | **19 / 24** (all tight) |
| doc sections with tables | 0 / 16 | 0 / 16 | 0 / 16 |
| doc sections with code fences | 6 / 12 | 8 / 12 | **12 / 12** |
| doc sections with numbered lists | 3 / 8 | 6 / 8 | **8 / 8** |
| generated ship notes | 1 / 8 | 6 / 8 | 6 / 8 |

**Profiles (owner ruling, 2 Nov).** The document tree does not remember whether the author left a blank line between a heading or paragraph and the list under it, and both habits are common (ship notes, docs and people write *spaced*; plans, task descriptions and agent notes write *tight*). So the safety net tries each profile on the text being opened — `spaced` (Milkdown's own joins), then `tight` (no blank line before a list that follows a heading or paragraph) — and the editor is built under the first that gives the text back unchanged; a text neither keeps, such as one that mixes the two habits, opens in Markdown mode. The profile belongs to one open document: it lives in component state, is never stored (tested: no web storage, no cookie), and a new profile is a new editor. A thematic break is written `---` in both. Edits stay inside their own block: under the right profile one paragraph moves one block; under the wrong one the same edit would also re-space the lists, which is why the profile is chosen per document (tested).

**Known limit — tables (owner ruling, 2 Nov): a table always opens in Markdown mode.** Accepted for now; no custom table handler in the remark pipeline (that would be our own code to maintain). Writing a table in Markdown mode, and reading it in Preview or anywhere `Markdown` draws it, is unaffected.

What still keeps a text out of Rich: (1) **tables** — Milkdown re-pads every table (the docs write `|---|---|`); the setting that would stop it is not reachable from the stringify options; (2) characters GFM could read as something else, which Milkdown escapes: `workflow.md` (an autolink domain), `~150` (strikethrough), `/webhooks/*`; (3) a few literal backslashes (`\\d`). `*` and `+` bullet lists are the accepted trade: they open in Markdown mode. Every text that stays out of Rich opens in Markdown mode, unchanged.

The standing gate is `test/markdown-editor.roundtrip.test.ts` (it stays in CI): (A) all 74 through Milkdown's own parse → serialize, the safety net agreeing, and one paragraph edited through the live editor changing only one block; (B) the samples, listed; (C) `MarkdownEditor` itself never changes a character of the 74 or the samples, in whichever mode it opens; (D) the 68 structured texts: the table above is asserted exactly, nothing changes in any mode, and an edit moves one block. The evaluation harness is `tools/editor-gate-eval/`.
