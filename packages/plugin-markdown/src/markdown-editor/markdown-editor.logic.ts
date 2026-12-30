/**
 * The pure half of `MarkdownEditor`. The editor is a plain text box, so the text a person typed IS the text that is
 * stored: every function here takes the text and a selection and returns new text and a new selection, touching only the lines it names. Nothing
 * here parses or re-serialises markdown — that is why the round-trip gate (markdown-editor.roundtrip.test.ts) holds by construction.
 */
export type Edit = { value: string; start: number; end: number };

const lineStart = (v: string, i: number) => v.lastIndexOf("\n", i - 1) + 1;
const lineEnd = (v: string, i: number) => {
  const n = v.indexOf("\n", i);
  return n === -1 ? v.length : n;
};

/** Wrap the selection in `before`/`after` (bold, italic, code). With nothing selected, insert a placeholder and select it. Wrapping text that is
 *  already wrapped removes the wrapper (a second press undoes the first). */
export function wrapSelection(value: string, start: number, end: number, before: string, after: string, placeholder: string): Edit {
  const selected = value.slice(start, end);
  if (selected === "") {
    const v = value.slice(0, start) + before + placeholder + after + value.slice(end);
    return { value: v, start: start + before.length, end: start + before.length + placeholder.length };
  }
  if (value.slice(start - before.length, start) === before && value.slice(end, end + after.length) === after) {
    const v = value.slice(0, start - before.length) + selected + value.slice(end + after.length);
    return { value: v, start: start - before.length, end: end - before.length };
  }
  const v = value.slice(0, start) + before + selected + after + value.slice(end);
  return { value: v, start: start + before.length, end: end + before.length };
}

/** `[text](url)`: the selection becomes the text and the url placeholder is selected, ready to type over. */
export function linkSelection(value: string, start: number, end: number): Edit {
  const text = value.slice(start, end) || "link text";
  const url = "https://";
  const v = value.slice(0, start) + `[${text}](${url})` + value.slice(end);
  const urlStart = start + text.length + 3;
  return { value: v, start: urlStart, end: urlStart + url.length };
}

/** Put `prefix(i)` at the start of every line the selection touches (a list, a quote, a heading); when every one of those lines already has it,
 *  take it off instead. Lines outside the selection are not touched. */
export function toggleLinePrefix(value: string, start: number, end: number, prefix: (index: number) => string): Edit {
  const a = lineStart(value, start);
  // A selection that ends right after a newline does not include the next line.
  const b = lineEnd(value, end > start && value[end - 1] === "\n" ? end - 1 : end);
  const lines = value.slice(a, b).split("\n");
  const has = lines.every((l, i) => l.startsWith(prefix(i)));
  const out = lines.map((l, i) => (has ? l.slice(prefix(i).length) : prefix(i) + l));
  const joined = out.join("\n");
  const v = value.slice(0, a) + joined + value.slice(b);
  const delta0 = has ? -prefix(0).length : prefix(0).length;
  return { value: v, start: Math.max(a, start + delta0), end: end + (joined.length - (b - a)) };
}

/** Insert a block (a fence, a table) at the caret on lines of its own: a blank line before and after unless the text already has one. The caret
 *  lands at `caret` inside the inserted text (default: its end). */
export function insertBlock(value: string, start: number, end: number, text: string, caret?: { from: number; to: number }): Edit {
  const before = value.slice(0, start);
  const after = value.slice(end);
  const lead = before === "" || before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
  const tail = after === "" || after.startsWith("\n\n") ? "" : after.startsWith("\n") ? "\n" : "\n\n";
  const v = before + lead + text + tail + after;
  const base = before.length + lead.length;
  return caret ? { value: v, start: base + caret.from, end: base + caret.to } : { value: v, start: base + text.length, end: base + text.length };
}

export const codeBlock = (value: string, start: number, end: number): Edit => {
  const selected = value.slice(start, end);
  return insertBlock(value, start, end, "```\n" + selected + "\n```", { from: 4, to: 4 + selected.length });
};

/** A table has no room for the chosen words, so it goes after them: nothing is written over. */
export const tableBlock = (value: string, _start: number, end: number): Edit =>
  insertBlock(value, end, end, "| Column | Column |\n| ------ | ------ |\n| Cell   | Cell   |", { from: 2, to: 8 });

/* ---------- the "/" menu ---------- */

export type SlashCommand = { id: string; label: string; hint: string; run: (value: string, start: number, end: number) => Edit };

const line = (prefix: string, placeholder: string) => (value: string, start: number, end: number) => {
  const text = value.slice(start, end) || placeholder;
  const e = insertBlock(value, start, end, prefix + text, { from: prefix.length, to: prefix.length + text.length });
  return e;
};

export const SLASH_COMMANDS: SlashCommand[] = [
  { id: "h2", label: "Heading", hint: "## Heading", run: line("## ", "Heading") },
  { id: "h3", label: "Subheading", hint: "### Subheading", run: line("### ", "Subheading") },
  { id: "bullet", label: "Bulleted list", hint: "- item", run: line("- ", "item") },
  { id: "number", label: "Numbered list", hint: "1. item", run: line("1. ", "item") },
  { id: "task", label: "Task list", hint: "- [ ] task", run: line("- [ ] ", "task") },
  { id: "quote", label: "Quote", hint: "> quote", run: line("> ", "quote") },
  { id: "code", label: "Code block", hint: "```", run: codeBlock },
  { id: "table", label: "Table", hint: "| a | b |", run: tableBlock },
  { id: "rule", label: "Divider", hint: "---", run: (v, s, e) => insertBlock(v, s, e, "---") },
];

/** The "/" the caret is typing: only at the start of a line (after spaces), with the letters typed so far. Anything else is just a slash. */
export function slashToken(value: string, caret: number): { start: number; query: string } | null {
  const ls = lineStart(value, caret);
  const m = /^(\s*)\/([a-z]*)$/i.exec(value.slice(ls, caret));
  return m ? { start: ls + m[1]!.length, query: m[2]!.toLowerCase() } : null;
}

/** Whether an entry is still in the list after these letters. */
export const matchesSlash = (entry: { id: string; label: string }, query: string) => query === "" || entry.id.startsWith(query) || entry.label.toLowerCase().includes(query);

export const filterSlash = (query: string): SlashCommand[] => SLASH_COMMANDS.filter((c) => matchesSlash(c, query));

/** Remove the typed "/query" and run the command where it stood. */
export function runSlash(value: string, tokenStart: number, caret: number, cmd: SlashCommand): Edit {
  const cleared = value.slice(0, tokenStart) + value.slice(caret);
  return cmd.run(cleared, tokenStart, tokenStart);
}

/* ---------- paste ---------- */

/** What a paste inserts. HTML is never stored: plain text wins; HTML alone is reduced to its text. */
export function pastedText(plain: string, html: string): string {
  if (plain !== "") return plain;
  if (html === "") return "";
  if (typeof DOMParser === "undefined") return html.replace(/<[^>]*>/g, "");
  return new DOMParser().parseFromString(html, "text/html").body.textContent ?? "";
}

/* ---------- an owner that answers late ---------- */

/** After this long a text that was handed out is no longer waited for (milliseconds). */
const WAITED_FOR = 5_000;
/** The texts a text box has held since the last one that came from outside. The box's Undo is the browser's, and a text
 *  set from outside does not end it in every browser: a step from before then writes pieces of the old text into the new
 *  one. Such a result is a text that the box has not held, and the editor refuses it. Kept as a length and a sum, so that
 *  a long text does not stay in memory once for each key. */
export function heldTexts(first: string) {
  const mark = (given: string) => {
    const text = given.replace(/\r\n?/g, "\n"); // as a text box holds it
    let sum = 0;
    for (let i = 0; i < text.length; i++) sum = (Math.imul(sum, 31) + text.charCodeAt(i)) | 0;
    return `${text.length}:${sum}`;
  };
  const held = new Set([mark(first)]);
  return {
    add: (text: string) => void held.add(mark(text)),
    has: (text: string) => held.has(mark(text)),
    /** Forgets them all: `text` came from outside. */
    startWith(text: string) {
      held.clear();
      held.add(mark(text));
    },
  };
}

/** A text without the spaces at the ends of it and of its lines. Line by line, because one pattern over the whole text
 *  starts again at each space of a long run: a second for 20,000 of them, at each key. */
const bare = (text: string) => text.split("\n").map((line) => line.trimEnd()).join("\n").trim();

/** The texts an editor has handed to `onChange` and may still get back as `value`. An owner that saves before it takes
 *  a text hands them back one by one while the person types on: such a value is old news, and must not be put over the
 *  newer words. An owner that has not answered for a while will not: the same text is then a new one, such as a field
 *  that is emptied. An owner may cut spaces on the way: the words are then still the editor's own. */
export function handedOut() {
  let texts: { text: string; at: number }[] = [];
  const waited = () => texts.filter((one) => Date.now() - one.at < WAITED_FOR);
  return {
    gave(text: string) {
      texts = [...waited(), { text, at: Date.now() }];
    },
    /** Whether `value` is one of them. A value that is not came from somewhere else, and they are all forgotten. */
    has(value: string): boolean {
      const still = waited();
      let at = still.findIndex((one) => one.text === value); // as nearly always: a long text is not cut up at each key
      const words = at < 0 ? bare(value) : "";
      if (at < 0) at = still.findIndex((one) => bare(one.text) === words);
      if (at >= 0) texts = still.slice(at); // the ones before it are answered; it may be asked about again
      else if (texts.length > 0 && bare(texts.at(-1)!.text) === words) texts = texts.slice(-1); // however late, the newest is what stands there
      else texts = [];
      return texts.length > 0;
    },
  };
}
