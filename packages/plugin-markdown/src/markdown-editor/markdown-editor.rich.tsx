"use client";

import * as React from "react";
import type { Editor } from "@milkdown/kit/core";
import type { Ctx } from "@milkdown/kit/ctx";
import { cn } from "@8gn1/ui";
import { editorLinkUrl } from "../markdown/markdown-url";
import { RICH_BOX, richRows } from "../rich-box";
import { written, writtenInRich } from "../written-text";
import { addressesIn, asReadAgain, bracketedLink, keepPlainAddresses, plainAddresses, readerOf, selfLinkWords, THE_ENGINES_WAY, type Reader } from "./markdown-editor.address";
import { asRead } from "./markdown-editor.as-read";
import { forgettingUndo, loadKit, type Kit } from "./markdown-editor.engine";
import { useClientLayoutEffect } from "@8gn1/ui/plugin";
import { handedOut, matchesSlash, pastedText } from "./markdown-editor.logic";
import { SlashList, slashOptionId, type SlashAt } from "./markdown-editor.slash";

/**
 * The RICH mode of `MarkdownEditor` — Milkdown 7.23 (commonmark + gfm). This module is loaded with a dynamic import, and it asks
 * `markdown-editor.engine.ts` for Milkdown, so a page that only reads markdown never downloads it. What needs the engine takes it as `kit`.
 *
 * What makes it safe to use for text people already wrote is two things, both pinned by test/markdown-editor.roundtrip.test.ts:
 *   1. Serializer settings (below): (a) Milkdown's remark serializer escapes a `[` wherever it stands; here it is escaped only where it could start
 *      a link, a reference or a definition — with it all 74 real descriptions come back byte-for-byte; (b) bullet lists are written with `-` and a thematic
 *      break with `---`, the product's own conventions, instead of Milkdown's `*` and `***` (owner rulings, 2 Nov); (c) two PROFILES for the blank line
 *      before a list, chosen per document by the safety net.
 *   2. A per-document safety net: `richRoundTrips(text)` runs the library's own parse -> document -> serialize on the text being opened, and the editor
 *      is used only if it comes back identical. Anything else (a `*` bullet, a setext heading, a table with odd spacing…) opens as plain markdown.
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- remark-stringify's handler signature is untyped at this seam */

/** Whether `&name;` or `&#32;` is read as the one sign it names. */
function namesASign(reference: string) {
  if (reference[1] === "#") return true;
  const probe = document.createElement("i");
  probe.innerHTML = reference;
  const read = probe.textContent!;
  return read !== reference && (!read.endsWith(";") || reference === "&semi;");
}

/** The rules by which the engine would put a backslash into an address, or into letters like one (`a@b`, `http://`).
 *  `Markdown` draws an address as a link with the backslash or without, so it does nothing but close Rich for the text. */
const ofAnAddress = (p: any) => (p.character === "@" && p.before === "[+\\-.\\w]") || (p.character === "." && p.before === "[Ww]") || (p.character === ":" && p.before === "[ps]");

/** The one tuned rule. Milkdown wraps remark's `text` handler; we run it with every `[` rule switched off, then put back a backslash only on a `[` that
 *  is followed, in the same text, by `]` and then `(`, `[` or `:` — the shapes that become a link, a reference or a definition. */
function withBracketRule(prev: (...a: any[]) => string, reader: () => Reader) {
  return (node: any, parent: any, state: any, info: any): string => {
    // An address is written as it stands (#777): a sign stands in for it while the rules below look at the rest, or `_`,
    // `*` or `&` inside it would get a backslash, and the reader takes that for a part of the address. Signs that would
    // get one right after it, with nothing else behind them, go with it. The words of a link are left to the engine.
    const addresses: string[] = [];
    // A line that would not be read as it stands keeps all the engine's rules: see `asReadAgain`.
    const engines = node.value.includes(THE_ENGINES_WAY);
    let value: string = engines ? node.value.split(THE_ENGINES_WAY).join("") : node.value;
    // A private sign that the text does not hold, as icon fonts do.
    let code = 0xe000;
    while (value.includes(String.fromCharCode(code))) code++;
    const stand = String.fromCharCode(code);
    if (!engines && !state.stack.includes("label")) {
      for (const { from, to } of addressesIn(reader(), value).reverse()) {
        const end = to + /^(?:[*_~]+(?=[?!.,:;'")\]]*(?:\s|$)))?/.exec(value.slice(to))![0].length;
        addresses.unshift(value.slice(from, end));
        value = `${value.slice(0, from)}${stand}${value.slice(end)}`;
      }
    }
    const shown = value === node.value ? node : { ...node, value };
    const saved = state.unsafe;
    state.unsafe = saved.filter((p: any) => p.character !== "[" && (engines || !ofAnAddress(p)));
    let out: string;
    try {
      out = prev(shown, parent, state, info);
    } finally {
      state.unsafe = saved;
    }
    const asItIs = out === shown.value;
    out = out.replace(/(?<!\\)\[(?=[^\]]*\](?:\(|\[|:))/g, "\\[");
    // A piece that ends with a space is handed back as it is: letters that name a sign, such as `&#x20;`, would then be
    // read as that sign.
    if (asItIs) {
      out = out.replace(/&(?:#\d+|#[xX][\da-fA-F]+|[a-zA-Z][\da-zA-Z]*);/g, (reference) => (namesASign(reference) ? `\\${reference}` : reference));
      // So would a `-`, `#` or `>` that begins a line, as in "Price - **50**" after Enter: a list, a heading or a quote. A number
      // other than 1 is read as a list only where a block begins, so behind a break it stays as it is.
      if (info.before.endsWith("\n")) {
        out = out.replace(/^(`{3,}|~{3,})/, (run) => run.replace(/./g, "\\$&"));
        const number = parent?.children[0] === node ? /^(\d{1,9})(?=[.)][ \t])/ : /^(0*1)(?=[.)][ \t])/;
        out = out.replace(/^(?=[-+][ \t]|#{1,6}[ \t]|>)/, "\\").replace(number, "$1\\");
      }
      // And a `|` in a table's cell would end the cell.
      if (state.stack.includes("tableCell")) out = out.replace(/\|/g, "\\|");
    }
    // A space or a tab that begins a line is not read as one, and four of them make a code block (#770). The engine writes
    // it as it is where the piece ends with a space, as before bold words, and in a table's cell.
    const first = parent?.type === "tableCell" && parent.children[0] === node;
    if (first || info.before.endsWith("\n")) out = out.replace(/^[ \t]/, (space) => (space === " " ? "&#x20;" : "&#x9;"));
    // The engine puts a backslash before a `<` only where a letter follows, and here the sign stands. Without it, letters
    // like `Ann <ann@example.com>` would be read as a link, and lose the `<` and the `>`.
    out = out.replace(new RegExp(`(?<=(?:^|[^\\\\])(?:\\\\\\\\)*)<(?=${stand})`, "g"), "\\<");
    const cell = state.stack.includes("tableCell");
    let next = 0;
    return out.replace(new RegExp(stand, "g"), () => (cell ? addresses[next++]!.replace(/\|/g, "\\|") : addresses[next++]!));
  };
}

/* ---------- what the editor will NOT hold: images, and any link the reader would drop ---------- */

/** The commonmark preset with two changes (and one more for the line break, below), so nothing the reader refuses can live in the document:
 *   - NO IMAGE NODE. An image in the document is an `<img src>` that fetches a remote URL for whoever opens the editor, and the reader (`Markdown`) never draws
 *     images at all. The node, its attrs, its commands and its `![alt](src)` input rule are removed; markdown that contains an image is read as the literal
 *     text it was written with (`literalImages`), so the safety net (`richProfileFor`) sends it to plain Markdown mode and a paste keeps it as text.
 *   - A LINK ONLY WITH A URL THE READER KEEPS, OR A RELATIVE ONE (`editorLinkUrl`: the reader's rule, plus a relative reference kept as written — see `markdown-url.ts`): read from markdown, read from HTML (`parseDOM`), drawn (`toDOM`) and written (`toMarkdown`).
 *     Milkdown's own `toDOM` sanitiser allows more than the reader does (relative and protocol-relative links, `tel:`, `ftp:`) and never touches what is stored
 *     or written back; here the link is simply not made, so its text stays and the link goes. */
const safeLinkSchema = (kit: Kit) => kit.linkSchema.extendSchema((prev) => (ctx) => {
  const base = prev(ctx);
  return {
    ...base,
    // Written `[address](address)`, and not `<address>`: see `keepPlainAddresses`.
    attrs: { ...base.attrs, bracketed: { default: false } },
    parseDOM: [
      {
        tag: "a[href]",
        getAttrs: (dom: unknown) => {
          if (!(dom instanceof HTMLElement)) return false;
          const href = dom.getAttribute("href") ?? "";
          return editorLinkUrl(href) === "" ? false : { href, title: dom.getAttribute("title") };
        },
      },
    ],
    toDOM: (mark: any) => ["a", { ...ctx.get(kit.linkAttr.key)(mark), title: mark.attrs.title, href: editorLinkUrl(mark.attrs.href) }],
    parseMarkdown: {
      match: (node: any) => node.type === "link",
      runner: (state: any, node: any, markType: any) => {
        if (editorLinkUrl(String(node.url ?? "")) === "") {
          state.next(node.children); // the text stays, the link goes
          return;
        }
        state.openMark(markType, { href: node.url, title: node.title, bracketed: !!node.bracketed });
        state.next(node.children);
        state.closeMark(markType);
      },
    },
    toMarkdown: {
      match: (mark: any) => mark.type.name === "link",
      runner: (state: any, mark: any) => {
        const url = editorLinkUrl(String(mark.attrs.href ?? ""));
        state.withMark(mark, mark.attrs.bracketed && !mark.attrs.title ? "bracketedLink" : "link", undefined, { title: mark.attrs.title, url });
      },
    },
  };
});

/** An image in markdown becomes the literal characters it was written with BEFORE the parser sees it. Without this the parser throws on an image it has no node for,
 *  and Milkdown's parser keeps its stack between calls: one such throw leaves every later parse on that page failing. Turned into text, the document keeps
 *  the words, the safety net sees that the text does not come back unchanged (the `!` is escaped on the way out) and opens it in plain Markdown mode. It runs after the
 *  preset's own inline-link plugin, which turns a reference-style image into an inline one. */
const literalImages = (kit: Kit) => kit.$remark("literalImages", () => () => (tree: any) => {
  const walk = (node: any) => {
    if (!node || !Array.isArray(node.children)) return;
    node.children = node.children.map((child: any) => {
      if (child.type === "image") return { type: "text", value: `![${child.alt ?? ""}](${child.url ?? ""})` };
      if (child.type === "imageReference") return { type: "text", value: `![${child.alt ?? ""}][${child.label ?? child.identifier ?? ""}]` };
      return child;
    });
    node.children.forEach(walk);
  };
  walk(tree);
});

/** A plain address in a text is read as letters, not as a link (#777): see `markdown-editor.address.ts`. */
const plainAddressesStay = (kit: Kit) => kit.$remark("plainAddresses", () => () => (tree: any, file: any) => keepPlainAddresses(tree, String(file)));

/** A single line break is drawn as a `<br>` (see markdown-editor.as-read.tsx). Read back from the box, a `<br>` that says it is one is that break, and
 *  not one made with Shift and Enter, or the text would be written back with a backslash. */
const shownBreakSchema = (kit: Kit) => kit.hardbreakSchema.extendSchema((prev) => (ctx) => {
  const base = prev(ctx);
  return {
    ...base,
    parseDOM: [{ tag: 'br[data-is-inline="true"]', getAttrs: () => ({ isInline: true }) }, ...(base.parseDOM ?? [])],
    toMarkdown: {
      ...base.toMarkdown,
      // Behind a break made with Shift and Enter, a single one would be an empty line in the Markdown: the backslash before it would be read as a letter,
      // and the lines as two paragraphs. No text that was opened holds the two side by side, so this writes only what a person just made.
      runner: (state: any, node: any) => (state.top()?.children?.at(-1)?.type === "break" ? state.addNode("break") : base.toMarkdown.runner(state, node)),
    },
  };
});

/** Takes the single breaks of `state` from where Markdown has none.
 *   - At the start or the end of a block, as when Enter is pressed at the start of a line: they go, all of them, or an empty line would be written that
 *     `Markdown` does not draw, or that opens as Markdown only.
 *   - More than two side by side: two are an empty line, which parts two paragraphs, and a third says nothing.
 *   - At an edge of bold words or of a link, as when a whole line is chosen and made bold: the break leaves them. Else `**Alpha`, a new line and `**` is
 *     written, and read as stars.
 *  Where `stays` says so, the empty lines are left and only the marks are put right. */
function tidied(state: any, stays: (from: number, to: number) => boolean) {
  const { doc, tr } = state;
  const single = (node: any) => node?.type.name === "hardbreak" && node.attrs.isInline;
  doc.descendants((block: any, pos: number) => {
    if (!block.isTextblock) return;
    const parts: any[] = [];
    block.forEach((node: any) => parts.push(node));
    const first = parts.findIndex((node) => !single(node));
    const last = parts.length - 1 - [...parts].reverse().findIndex((node) => !single(node));
    const keep = stays(pos, pos + block.nodeSize);
    block.forEach((node: any, offset: number, index: number) => {
      if (!single(node)) return;
      const at = pos + 1 + offset;
      const [left, right] = [parts[index - 1], parts[index + 1]];
      const spare = first < 0 || index < first || index > last || (single(left) && single(parts[index - 2]));
      if (!keep && spare) tr.delete(tr.mapping.map(at), tr.mapping.map(at + 1));
      else for (const mark of node.marks) if (!left || !right || single(left) || single(right) || !mark.isInSet(left.marks) || !mark.isInSet(right.marks)) tr.removeMark(tr.mapping.map(at), tr.mapping.map(at + 1), mark);
    });
    return false;
  });
  return tr;
}

/** `node` without the spaces and tabs that end its lines: at the end of a paragraph, a heading, an item, a quote or a table's
 *  cell, and before a single break. Such a space means nothing, reading drops it, and a text that holds one opens as Markdown
 *  only (#766). Before two of them and a single break would even be another break. Spaces in code are written
 *  between its signs and stay; those at the end of a link's words would be written behind the link, so they go. Before a break made with Shift and Enter they are written and read back, so they stay
 *  too. The same node comes back where there is nothing to take. */
function withoutEndSpaces(node: any): any {
  let content = node.content;
  if (node.isTextblock) {
    if (node.type.spec.code) return node;
    let ends = true; // nothing but spaces stands between here and the end of the line
    let to = content.size;
    for (let i = node.childCount - 1; i >= 0; i--) {
      const child = node.child(i);
      const from = to - child.nodeSize;
      if (child.type.name === "hardbreak") ends = child.attrs.isInline || ends;
      else if (ends && child.isText && !child.marks.some((mark: any) => mark.type.spec.code)) {
        const kept = child.text.replace(/(?<![ \t])[ \t]+$/, "").length;
        if (kept < child.text.length) content = content.cut(0, from + kept).append(content.cut(to));
        ends = kept === 0;
      } else ends = false;
      to = from;
    }
  } else {
    node.forEach((child: any, _offset: number, index: number) => {
      const bare = withoutEndSpaces(child);
      if (bare !== child) content = content.replaceChild(index, bare);
    });
  }
  return content === node.content ? node : node.copy(content);
}

/** Takes bold, italics and a line through from the spaces at their edges, of any kind: `** a**` is not bold, and stars
 *  around a tab or around nothing are read as letters, or as a code block (#770). The engine moves a plain space out, and
 *  no other. Such a mark on a space is not seen. A link around spaces only would be written without words, so it goes too. */
function unmarkedSpaces(tr: any) {
  const { doc } = tr;
  doc.descendants((block: any, pos: number) => {
    if (!block.isTextblock) return;
    if (block.type.spec.code) return false;
    const marked = ["strong", "emphasis", "strike_through"];
    for (const name of ["strong", "emphasis", "strike_through", "link"]) {
      let [from, words, bare, mark]: [number, string, string, any] = [0, "", "", null];
      const end = () => {
        let [left, right] = [words.trimStart(), words.trimEnd()];
        if (name === "link") {
          // The engine writes a plain space at an edge of a link outside it. Where bold has left that space, a link without words would be written
          // there. Other spaces stay: a text from elsewhere may hold them.
          // With a plain space among them, the engine takes every kind of space at that edge.
          left = /^\s* \s*$/.test(words) ? "" : /^\s* /.test(bare) ? bare.trimStart() : bare;
          right = / \s*$/.test(bare) ? bare.trimEnd() : bare;
        }
        const to = from + words.length;
        // Asked only where there is a space: each time the engine looks through the whole text.
        if (left.length < words.length) tr.removeMark(from, to - left.length, mark);
        if (left && right.length < words.length) tr.removeMark(from + right.length, to, mark);
        [words, bare, mark] = ["", "", null];
      };
      // The block as it now is: what was taken above is no longer on it. Looked up only once something was: it takes time.
      (tr.steps.length ? tr.doc.nodeAt(pos) : block).forEach((node: any, offset: number) => {
        const here = node.marks.find((one: any) => one.type.name === name);
        if (mark && !here?.eq(mark)) end();
        if (!here) return;
        if (!mark) [from, mark] = [pos + 1 + offset, here];
        // One sign for each place of the document. Spaces in code are its own.
        const own = node.isText && !node.marks.some((one: any) => one.type.spec.code) ? node.text : "x".repeat(node.nodeSize);
        words += own;
        // For a link, a space that still has bold, italics or a line through stays in it: the engine moves it out itself.
        bare += node.marks.some((one: any) => marked.includes(one.type.name)) ? "x".repeat(node.nodeSize) : own;
      });
      end();
    }
    return false;
  });
  return tr.doc;
}

/** What is written of the editor's document: at once as it will stand when the cursor has moved on, for an app may save right then. The box itself
 *  keeps the empty line that the cursor is on, and the space just written, for the person may be about to write there. */
const asWritten = (kit: Kit, state: any, reader: Reader): unknown => {
  const doc = withoutEndSpaces(state.doc);
  const put = unmarkedSpaces(tidied(doc === state.doc ? state : kit.EditorState.create({ doc }), () => false));
  const { links, engines } = asReadAgain(put, reader);
  if (links.length === 0 && engines.length === 0) return put;
  const { tr, schema } = kit.EditorState.create({ doc: put });
  for (const { from, to, href } of links) tr.addMark(from, to, schema.marks.link!.create({ href }));
  // From the end, so that the places before stay as they are.
  for (const at of engines.reverse()) tr.insert(at, schema.text(THE_ENGINES_WAY, tr.doc.nodeAt(at)!.marks));
  return tr.doc;
};

/** The same put right in the box, in the same step as the edit. An empty line stays in a block that the cursor is in. No text that opens here
 *  holds such a break: see `richSerialize`. */
const tidyBreaks = (kit: Kit, fromOutside: () => boolean) => kit.$prose(() => new kit.Plugin({
  props: {
    // In a paragraph that ends with a break, the engine's Shift and Enter takes away what stands before the cursor, and makes an
    // empty line there. That is meant for a break before it. A letter was taken as well (#763): there, this puts the break in, as
    // the key does everywhere else. Right before the last break, where that would leave two breaks at the end, the break behind
    // the cursor becomes the empty line, as the engine does with the one before it.
    handleKeyDown(view, event) {
      const { selection, tr } = view.state;
      if (event.key !== "Enter" || !event.shiftKey || event.ctrlKey || event.metaKey || event.altKey || !view.editable) return false;
      const { $from, empty } = selection;
      if (!empty || $from.parent.lastChild?.type.name !== "hardbreak" || $from.nodeBefore?.type.name === "hardbreak") return false;
      const { nodes } = view.state.schema;
      if ($from.parentOffset === $from.parent.content.size - 1) {
        // One change, so that Undo puts the cursor back before the break.
        tr.replaceRangeWith($from.pos, $from.pos + 1, nodes.paragraph!.create());
        tr.setSelection(kit.TextSelection.near(tr.doc.resolve($from.pos + 1)));
      } else tr.setMeta("hardbreak", true).replaceSelectionWith(nodes.hardbreak!.create(), false);
      view.dispatch(tr.scrollIntoView());
      return true;
    },
  },
  appendTransaction(transactions, _before, state) {
    // Not after Undo or Redo: they give back what was there, and one more change here would stand between them and the step before.
    // Nor for a value the app says: the box shows what it says.
    if (fromOutside() || !transactions.some((one) => one.docChanged) || transactions.some((one) => one.getMeta("history$"))) return null;
    const { from, to } = state.selection;
    const tr = tidied(state, (start, end) => from <= end && to >= start);
    return tr.docChanged ? tr : null;
  },
}));

let preset: ReturnType<typeof makePreset> | undefined;
function makePreset(kit: Kit) {
  const removed = new Set<unknown>([kit.imageAttr, kit.imageSchema, kit.insertImageCommand, kit.updateImageCommand, kit.insertImageInputRule, kit.linkSchema, kit.hardbreakSchema].flat());
  return [...kit.commonmark.filter((plugin) => !removed.has(plugin)), safeLinkSchema(kit), shownBreakSchema(kit), literalImages(kit), plainAddressesStay(kit)].flat();
}
/** The preset every editor here uses — the live one and the hidden pair behind the safety net. Made once. */
const richPreset = (kit: Kit) => (preset ??= makePreset(kit));

/**
 * The serializer PROFILE of a document. The document tree does not remember whether the author left a blank line between a heading or paragraph and the
 * list under it, and the two habits are both common: ship notes, docs and people write "spaced"; plans, task descriptions and agent notes write "tight".
 * So the safety net tries each profile on the text being opened and the editor uses the first that gives the text back unchanged; a text that neither
 * keeps opens in Markdown mode. A profile belongs to ONE open document: it is never stored anywhere.
 *   spaced  Milkdown's own joins (a blank line before every block)
 *   tight   no blank line between a heading or paragraph and a list that follows it
 */
export type RichProfile = "spaced" | "tight";
const PROFILES: readonly RichProfile[] = ["spaced", "tight"];
const tightJoin = (left: any, right: any) => (right.type === "list" && (left.type === "heading" || left.type === "paragraph") ? 0 : undefined);

/** The settings every profile shares: bullets are written `-` (the product's convention; Milkdown's default is `*`), a thematic break is written `---`
 *  (Milkdown's default is `***`), and `[` is escaped only where it can start a link. */
const configureStringify = (kit: Kit, profile: RichProfile) => (ctx: Ctx) =>
  ctx.update(kit.remarkStringifyOptionsCtx, (prev: any) => ({
    ...prev,
    bullet: "-",
    rule: "-",
    ...(profile === "tight" ? { join: [...(prev.join ?? []), tightJoin] } : {}),
    handlers: { ...(prev.handlers ?? {}), text: withBracketRule(prev.handlers.text, () => readerOf(kit, ctx)), bracketedLink },
  }));

/** The only allowed normalisation when comparing: CRLF -> LF and one trailing newline. */
/** The serializer ends a document with a newline; stored text does not, so every emission drops that one. */
const stripFinalNewline = (s: string) => s.replace(/\n$/, "");

export const normalizeMarkdown = (s: string) => s.replace(/\r\n/g, "\n").replace(/\n$/, "");

/* ---------- the safety net ---------- */

type Pair = { parse: (md: string) => unknown; serialize: (doc: unknown) => string; reader: Reader };
const shared: Partial<Record<RichProfile, Promise<Pair>>> = {};

/** One hidden editor per profile per page, made once: its parser and serializer ARE the live editor's (same plugins, same settings). */
async function pair(profile: RichProfile): Promise<Pair> {
  const kit = await loadKit(); // outside what is kept, so that a failed download is tried again
  shared[profile] ??= (async () => {
    const root = document.createElement("div");
    const editor = await kit.Editor.make()
      .config((ctx) => {
        ctx.set(kit.rootCtx, root);
        configureStringify(kit, profile)(ctx);
      })
      .use(richPreset(kit))
      .use(kit.gfm)
      .create();
    const made: Pair = editor.action((ctx) => ({ parse: ctx.get(kit.parserCtx) as Pair["parse"], serialize: ctx.get(kit.serializerCtx) as Pair["serialize"], reader: readerOf(kit, ctx) }));
    // One plain word must come back. If it does not, the engine does not fit, and no text is to blame.
    if (normalizeMarkdown(made.serialize(made.parse("word"))) !== "word") throw new Error("The rich editor's engine does not give a plain word back.");
    return made;
  })();
  return shared[profile]!;
}

/** The library's own parse -> document -> serialize, under one profile, with the breaks as the live editor writes them (`asWritten`): a text that holds
 *  one the editor would move, such as at the end of a link's words, then opens as Markdown and stays as it is. Throws on text the parser cannot read. */
export async function richSerialize(md: string, profile: RichProfile = "spaced"): Promise<string> {
  const [kit, p] = [await loadKit(), await pair(profile)];
  return p.serialize(asWritten(kit, kit.EditorState.create({ doc: p.parse(md) as any }), p.reader));
}

/** The first profile under which the rich editor hands this text back unchanged, or null: then it opens as plain markdown instead. */
export async function richProfileFor(md: string): Promise<RichProfile | null> {
  for (const profile of PROFILES) {
    await pair(profile); // outside the `try`: an engine that is missing, did not load or does not fit is a failure of its own, not a text it cannot keep
    try {
      if (normalizeMarkdown(await richSerialize(md, profile)) === normalizeMarkdown(md)) return profile;
    } catch {
      /* unreadable under this profile: try the next */
    }
  }
  return null;
}

/** Would the rich editor hand this text back unchanged (under some profile)? */
export async function richRoundTrips(md: string): Promise<boolean> {
  return (await richProfileFor(md)) !== null;
}

/* ---------- the live editor ---------- */

export type RichCommandId = "bold" | "italic" | "code" | "heading" | "bullets" | "numbers" | "tasks" | "quote" | "codeblock" | "table";

/** What the link panel is opened on. */
export type LinkHere = {
  /** The address of the one link the cursor or the choice is inside, or "". */
  href: string;
  /** A link is there to take off, or more than one. */
  linked: boolean;
};

export type RichHandle = {
  run(id: RichCommandId): void;
  /** Null where no link can stand, as in a code block. */
  linkHere(): LinkHere | null;
  /** The link the cursor or the choice is inside gets the address. Or the chosen words become one link, or, with nothing
   *  chosen, `words` go in as a link. The choice stays. */
  setLink(href: string, words: string): void;
  /** Takes off every link the cursor or the choice touches, whole. */
  removeLink(): void;
  /** For a menu that takes the focus: the chosen words leave the browser's own choice, and stay marked. */
  setAside(): void;
  /** Ends that mark, where the person has gone elsewhere. */
  unmark(): void;
  focus(): void;
  /** For tests and the gate: the live ProseMirror view and the markdown of its current document. */
  editor: Editor;
  markdown(): string;
};

export type RichEditorProps = {
  /** The serializer profile this document was checked under (see `richProfileFor`). Fixed for the life of the editor: a new profile is a new editor. */
  profile?: RichProfile;
  /** The markdown to show. A value that is not the last one this editor emitted replaces the document. */
  value: string;
  onChange: (value: string) => void;
  "aria-label": string;
  "aria-describedby"?: string;
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
  /** Put on the editing box, so a visible `<label htmlFor>` finds it. A click on that label puts the cursor in the editor. */
  id?: string;
  rows?: number;
  disabled?: boolean;
  autoFocus?: boolean;
  className?: string;
  onKeyDown?: React.KeyboardEventHandler<HTMLElement>;
  /** The blocks that "/" offers at the start of a line. */
  blocks?: { id: RichCommandId; label: string; Icon: () => React.ReactElement }[];
  /** Fired once the editor is mounted (or with null when it is torn down), so a parent can drive the toolbar. */
  onReady?: (handle: RichHandle | null) => void;
};

/** Command keys exist only once their plugin has run, so they are read at call time (never captured at module load). */
const COMMANDS: Record<RichCommandId, (kit: Kit) => { key: any; payload?: unknown }> = {
  bold: (kit) => ({ key: kit.toggleStrongCommand.key }),
  italic: (kit) => ({ key: kit.toggleEmphasisCommand.key }),
  code: (kit) => ({ key: kit.toggleInlineCodeCommand.key }),
  heading: (kit) => ({ key: kit.wrapInHeadingCommand.key, payload: 2 }),
  bullets: (kit) => ({ key: kit.wrapInBulletListCommand.key }),
  numbers: (kit) => ({ key: kit.wrapInOrderedListCommand.key }),
  tasks: (kit) => ({ key: kit.wrapInBulletListCommand.key }),
  quote: (kit) => ({ key: kit.wrapInBlockquoteCommand.key }),
  codeblock: (kit) => ({ key: kit.createCodeBlockCommand.key }),
  table: (kit) => ({ key: kit.insertTableCommand.key, payload: { row: 2, col: 2 } }),
};

/** The items of a list that the selection stands in become tasks, not done. The engine has no command for it. */
function markTasks(view: any) {
  const { doc, selection } = view.state;
  let tr = view.state.tr;
  doc.nodesBetween(selection.from, selection.to, (node: any, pos: number, parent: any) => {
    if (!node.isTextblock || parent?.type.name !== "list_item" || parent.attrs.checked != null) return;
    const $inside = doc.resolve(pos);
    tr = tr.setNodeMarkup($inside.before($inside.depth), undefined, { ...parent.attrs, checked: false });
  });
  if (tr.docChanged) view.dispatch(tr);
}

/** What is marked on the screen, if both its ends are in the rich text. */
function markedInside(view: any): Selection | null {
  const seen: Selection | null = (view.root.getSelection ? view.root : view.dom.ownerDocument).getSelection();
  return seen && !seen.isCollapsed && view.dom.contains(seen.anchorNode) && view.dom.contains(seen.focusNode) ? seen : null;
}

/** The name of the mark in styles.css. */
const ASIDE = "chosen-under-a-menu-8gn1";

/** The words that are chosen while a menu is open must not be the browser's own choice: iOS draws its bar "Cut, Copy,
 *  Paste" for that one, over the menu and over its "Link" (#746). A highlight marks them instead, until the page has a
 *  choice or a cursor again: the engine puts its own back with the focus, and a press elsewhere makes one. Where a browser
 *  has no highlights the choice stays as it is. The place comes from the editor's own choice: under a second menu, opened
 *  straight from the first, the browser has none any more. Returns what ends the mark. */
function setTheChoiceAside(view: any): (() => void) | null {
  const { from, to, empty } = view.state.selection;
  const page: Document = view.dom.ownerDocument;
  const home: any = page.defaultView;
  if (empty || !home?.CSS?.highlights || !home.Highlight) return null;
  const [start, stop] = [view.domAtPos(from, 1), view.domAtPos(to, -1)];
  const words = page.createRange();
  words.setStart(start.node, start.offset);
  words.setEnd(stop.node, stop.offset);
  const mark = new home.Highlight(words);
  home.CSS.highlights.set(ASIDE, mark);
  markedInside(view)?.removeAllRanges();
  const end = () => {
    if (home.CSS.highlights.get(ASIDE) === mark) home.CSS.highlights.delete(ASIDE); // it may be another editor's by now
    page.removeEventListener("selectionchange", back);
  };
  const back = () => {
    if ((view.root.getSelection ? view.root : page).getSelection()?.rangeCount) end();
  };
  page.addEventListener("selectionchange", back);
  return end;
}

/** The engine hears of a choice from the browser a moment after it is made, and not at all if the focus has left by
 *  then. `view.focus()` would put the engine's old cursor over the words that are still marked on the screen, and the
 *  tool would miss them. So a tool first takes the words that are marked. */
function takeTheChoiceThatIsSeen(kit: Kit, view: any) {
  const seen: any = markedInside(view);
  const known = view.state.selection;
  if (!seen || !(known instanceof kit.TextSelection)) return;
  const { doc } = view.state;
  // The view's own step from a place in the page to a place in the document.
  const inDocument = (node: Node, offset: number) => doc.resolve(view.docView.posFromDOM(node, offset, -1));
  const chosen = kit.TextSelection.between(inDocument(seen.anchorNode, seen.anchorOffset), inDocument(seen.focusNode, seen.focusOffset));
  if (chosen.anchor !== known.anchor || chosen.head !== known.head) view.dispatch(view.state.tr.setSelection(chosen));
}

/** A table takes the place of what is chosen, so the choice is let go first: the cursor goes to the end of it. A choice
 *  that ends before the first letter of a block ends with the block above. */
function cursorAfterTheChoice(kit: Kit, view: any) {
  const { doc, selection } = view.state;
  if (selection.empty) return;
  const $to = selection.$to;
  const end = $to.parent.isTextblock && $to.parentOffset === 0 && selection.from < $to.pos - 1 ? $to.before() : $to.pos;
  view.dispatch(view.state.tr.setSelection(kit.TextSelection.near(doc.resolve(end), -1)).scrollIntoView());
}

/** A cell holds no table: one put there breaks the table around it apart. So with the cursor in a table, an empty line
 *  is made under that table, and the new one takes its place. */
function cursorOutOfATable(kit: Kit, view: any) {
  const { $from } = view.state.selection;
  let depth = $from.depth;
  while (depth > 0 && $from.node(depth).type.name !== "table") depth--;
  if (depth === 0) return;
  const under = $from.after(depth);
  const tr = view.state.tr.insert(under, view.state.schema.nodes.paragraph.create());
  view.dispatch(tr.setSelection(kit.TextSelection.create(tr.doc, under + 1)).scrollIntoView());
}

/** A code block holds text only, so the line breaks of a paragraph would go and its words would join. They are made line
 *  breaks of the text first, where a code block may stand: not in a table's cell. Null where there were none. */
function breaksAsText(view: any) {
  const { doc, selection, schema, tr } = view.state;
  const at: number[] = [];
  doc.nodesBetween(selection.$from.start(), selection.$to.end(), (node: any, pos: number) => {
    if (!node.isTextblock) return true;
    const $pos = doc.resolve(pos);
    if ($pos.parent.canReplaceWith($pos.index(), $pos.index() + 1, schema.nodes.code_block)) node.forEach((child: any, offset: number) => child.type.name === "hardbreak" && at.push(pos + 1 + offset));
    return false;
  });
  if (at.length === 0) return null;
  // From the end, so that the places before stay as they are.
  for (const place of at.reverse()) tr.replaceWith(place, place + 1, schema.text("\n"));
  view.dispatch(tr);
  return tr;
}

/** Whether the cursor stands in an item of a list already. */
const inList = ($at: any) => Array.from({ length: $at.depth + 1 }, (_, depth) => $at.node(depth)).some((node: any) => node.type.name === "list_item");

/** The pieces of the choice. Chosen cells of a table are one each, and what lies between them is not chosen. */
const pieces = (view: any): { from: number; to: number }[] => view.state.selection.ranges.map(({ $from, $to }: any) => ({ from: $from.pos, to: $to.pos }));

/** The links that the cursor or the choice touches, each with the whole of its text. */
function linksTouched(view: any) {
  const { doc, selection, schema } = view.state;
  const { from, empty } = selection;
  const runs: { from: number; to: number; mark: any }[] = [];
  doc.descendants((block: any, pos: number) => {
    if (!block.isTextblock) return true;
    let run: (typeof runs)[number] | null = null;
    block.forEach((child: any, offset: number) => {
      const at = pos + 1 + offset;
      const mark = schema.marks.link.isInSet(child.marks);
      if (run && mark && mark.eq(run.mark)) run.to = at + child.nodeSize;
      else {
        run = mark ? { from: at, to: at + child.nodeSize, mark } : null;
        if (run) runs.push(run);
      }
    });
    return false;
  });
  // A cursor at an end of a link is on it, and between two links on the one that begins there.
  if (empty) return runs.filter((run) => run.from <= from && from <= run.to).slice(-1);
  return runs.filter((run) => pieces(view).some((piece) => run.from < piece.to && piece.from < run.to));
}

/** The plain address that the whole of the cursor or the choice is inside, if there is one: on it, as on a link. */
function oneAddress(view: any, reader: Reader) {
  return plainAddresses(view.state.doc, reader).find((one) => pieces(view).every(({ from, to }) => one.from <= from && to <= one.to)) ?? null;
}

/** Whether "Remove" would change what is seen. A link that only says its address would stay one as plain letters. */
function canBeTakenOff(view: any, reader: Reader, run: { from: number; to: number; mark: any }) {
  const words: string = view.state.doc.textBetween(run.from, run.to, undefined, "\ufffc");
  const [own] = addressesIn(reader, words);
  return !(own && own.from === 0 && own.to === words.length && own.href === run.mark.attrs.href);
}

/** The one link the whole of the cursor or the choice is inside, if there is one. */
function oneLink(view: any) {
  const runs = linksTouched(view);
  return runs.length === 1 && pieces(view).every(({ from, to }) => runs[0]!.from <= from && to <= runs[0]!.to) ? runs[0]! : null;
}

function linkCanStand(view: any) {
  const { doc, selection, schema } = view.state;
  const { empty, $from } = selection;
  if (empty) return $from.parent.inlineContent && $from.parent.type.allowsMarkType(schema.marks.link);
  let can = false;
  pieces(view).forEach(({ from, to }) =>
    doc.nodesBetween(from, to, (node: any) => {
      if (node.isTextblock && node.type.allowsMarkType(schema.marks.link)) can = true;
    }),
  );
  return can;
}

/* ---------- "/" at the start of a line ---------- */

/** A line break, of either kind: both are drawn as one. */
const breaksTheLine = (node: any) => node.type.name === "hardbreak";

/** Where the line that `at` stands in ends with a line break, or null when it runs to the end of its paragraph. */
function lineEnd(doc: any, at: number): number | null {
  const $at = doc.resolve(at);
  let found: number | null = null;
  $at.parent.forEach((node: any, offset: number) => {
    if (found === null && offset >= $at.parentOffset && breaksTheLine(node)) found = $at.start() + offset;
  });
  return found;
}

/** The "/" that the cursor stands behind, with the letters typed since. `from`: where the "/" is. `lineBreak`: where the
 *  line break is that the line began with, or null when it began the paragraph. */
type Token = { from: number; query: string; lineBreak: number | null };

/** Only in a paragraph of the text itself: not in a list, a quote, a table or code, where a block cannot go or "/" means
 *  something else. That is where the Markdown mode offers it too: at the start of a line that nothing else begins. */
function slashAt(state: any): Token | null {
  const { selection } = state;
  const { $from, empty } = selection;
  if (!empty || $from.depth !== 1 || $from.parent.type.name !== "paragraph" || $from.marks().some((mark: any) => mark.type.spec.code)) return null;
  // A line break is one place long, as the sign that stands for it here is.
  const before: string = $from.parent.textBetween(0, $from.parentOffset, undefined, (leaf: any) => (breaksTheLine(leaf) ? "\n" : "\ufffc"));
  const found = /(^|\n)([ \t]*)\/([a-z]*)$/i.exec(before);
  if (!found) return null;
  const line = $from.start() + found.index;
  return { from: line + found[1]!.length + found[2]!.length, query: found[3]!.toLowerCase(), lineBreak: found[1] ? line : null };
}

/** `tail`: how much stood behind the cursor in its paragraph when the list opened. All before that was typed after the
 *  "/", and goes when a block is chosen, also the letters that the cursor has gone back over. */
type Slash = Token & { index: number; tail: number };

/** The editing box: the text of a field, with the look of written text inside. The frame around it is `MarkdownEditor`'s.
 *  `wrap-anywhere`: the engine's table has nothing around it that scrolls, so its columns must be able to get narrower than their longest word. */
const RICH_CONTENT = cn(
  RICH_BOX,
  "whitespace-pre-wrap wrap-anywhere outline-none [&[contenteditable=false]]:cursor-not-allowed [&[contenteditable=false]]:opacity-50",
  written.text,
  Object.values(writtenInRich).join(" "),
  "[&_li[data-item-type=task]]:list-none [&_li[data-item-type=task]]:relative",
  // A field on a phone takes the title step, or an iPhone zooms the page when it is tapped. No heading may then be smaller than the text.
  "max-sm:[&_:is(h1,h2,h3)]:text-title!",
);

/** What the app says of the editing box, and may say anew while a person writes. */
const boxSays = ({ ariaLabel, describedBy, invalid, id }: { ariaLabel: string; describedBy?: string; invalid?: RichEditorProps["aria-invalid"]; id?: string }): Record<string, string> => ({
  // Left out where no name is given, as plain JavaScript may: the engine would write "undefined" or "null" (#452).
  ...(ariaLabel == null ? {} : { "aria-label": ariaLabel }),
  ...(id ? { id } : {}),
  ...(describedBy ? { "aria-describedby": describedBy } : {}),
  ...(invalid === undefined ? {} : { "aria-invalid": String(invalid) }),
});

const NO_BLOCKS: NonNullable<RichEditorProps["blocks"]> = [];

export default function RichEditor({ value, onChange, profile = "spaced", "aria-label": ariaLabel, "aria-describedby": describedBy, "aria-invalid": invalid, id, rows = 8, disabled, autoFocus, className, onKeyDown, onReady, blocks = NO_BLOCKS }: RichEditorProps) {
  const listId = React.useId();
  const [slash, setSlash] = React.useState<Slash | null>(null);
  const open = React.useRef<Slash | null>(null); // the same, for a key that comes before React has drawn
  const show = (next: Slash | null) => {
    open.current = next;
    setSlash(next);
  };
  const typed = React.useRef(false); // the change that comes now was typed
  const chose = React.useRef(false); // Enter chose from the list, and may still be held
  const joined = React.useRef<unknown>(null); // the change that what comes now is one step of Undo with
  const choose = React.useRef<(id: RichCommandId) => void>(() => {});
  const host = React.useRef<HTMLDivElement | null>(null);
  const editorRef = React.useRef<{ ed: Editor; kit: Kit } | null>(null);
  const last = React.useRef(value); // the markdown the document currently corresponds to
  const applying = React.useRef(false);
  const [out] = React.useState(handedOut);
  const marked = React.useRef<(() => void) | null>(null); // ends the mark over words that are set aside
  const latest = React.useRef({ onChange, onReady, disabled, ariaLabel, describedBy, invalid, autoFocus, id, blocks });
  latest.current = { onChange, onReady, disabled, ariaLabel, describedBy, invalid, autoFocus, id, blocks };
  const offered = (query: string) => latest.current.blocks.filter((block) => matchesSlash(block, query));
  const options = slash ? offered(slash.query) : [];
  const initial = React.useRef(value);
  const valueRef = React.useRef(value);
  valueRef.current = value;

  /** Puts a text from outside in place of the one that is there, without echoing it back. It may be another record's:
   *  an Undo that brought the old one back would give it to the owner as this one's. So Undo starts afresh. */
  const takeFromOutside = (next: string) => {
    const { ed, kit } = editorRef.current!;
    last.current = next;
    applying.current = true;
    try {
      if (kit.forgetsUndo) {
        ed.action(kit.replaceAll(next));
        ed.action((ctx) => {
          const view = ctx.get(kit.editorViewCtx);
          view.dispatch(forgettingUndo(view.state));
        });
      } else {
        // The history does not fit: a new state for the whole editor, which the engine makes a new box for. The focus
        // and the cursor, which went with the old one, are put back.
        const focused = ed.action((ctx) => ctx.get(kit.editorViewCtx).hasFocus());
        ed.action(kit.replaceAll(next, true));
        ed.action((ctx) => {
          const view = ctx.get(kit.editorViewCtx);
          view.dispatch(view.state.tr.setSelection(kit.TextSelection.atEnd(view.state.doc)));
          if (focused) view.focus();
        });
      }
    } finally {
      applying.current = false;
    }
  };

  /** Writes what the app says on the box itself, as React does on the text box. Asking the engine to draw would also put
   *  its cursor back: it hears of a press a moment after the browser, so a message that goes on a tap took the cursor away. */
  const writeOnBox = () => {
    const live = editorRef.current;
    if (!live) return;
    const box: HTMLElement = live.ed.action((ctx) => ctx.get(live.kit.editorViewCtx).dom);
    const says = boxSays(latest.current);
    for (const name of ["aria-label", "id", "aria-describedby", "aria-invalid"]) {
      if (says[name] === undefined) box.removeAttribute(name);
      else box.setAttribute(name, says[name]);
    }
  };

  React.useEffect(() => {
    const root = host.current;
    if (!root) return;
    let dead = false;
    let editor: Editor | null = null;

    // Fetched already: `MarkdownEditor` draws this only after the safety net has run.
    void loadKit().then((kit) => {
      if (dead) return;

      // Every document change is serialised and handed out at once (not debounced): a key pressed just before Ctrl+Enter must not be lost.
      const emit = kit.$prose((ctx) =>
        new kit.Plugin({
          view: () => ({
            update(view, prev) {
              if (applying.current || view.state.doc.eq(prev.doc)) return;
              const md = stripFinalNewline((ctx.get(kit.serializerCtx) as Pair["serialize"])(asWritten(kit, view.state, readerOf(kit, ctx))));
              if (md === last.current) return; // such as a space at the end of a line: nothing new is written
              last.current = md;
              out.gave(md);
              latest.current.onChange(md);
            },
          }),
        }),
      );
      const key = (event: KeyboardEvent) => {
        if (event.key === "Enter" && event.repeat && chose.current) {
          event.preventDefault(); // the Enter that chose is still held: it writes no new lines
          event.stopPropagation();
          return true;
        }
        if (!event.repeat) chose.current = false;
        const at = open.current;
        // The keys that make and end a word in Japanese, Chinese or Korean are the input method's. Safari marks them with 229.
        if (!at || event.isComposing || event.keyCode === 229 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return false;
        const found = offered(at.query);
        if (found.length === 0) return false;
        if (event.key === "ArrowDown" || event.key === "ArrowUp") show({ ...at, index: (at.index + (event.key === "ArrowDown" ? 1 : -1) + found.length) % found.length });
        else if (event.key === "Enter" || event.key === "Tab") {
          chose.current = event.key === "Enter";
          choose.current(found[Math.min(at.index, found.length - 1)]!.id);
        } else if (event.key === "Escape") show(null);
        else return false;
        // As in the Markdown mode, the key is used: what is around the editor, and `onKeyDown`, do not get it.
        event.preventDefault();
        event.stopPropagation();
        return true;
      };
      const slashes = kit.$prose(() =>
        new kit.Plugin({
          // The engine groups two changes into one step of Undo only where they touch. A block that is put around a line does
          // not: without this, one Undo after "/quo" would leave an empty line, and the letters only at the next.
          filterTransaction: (tr) => (joined.current && tr.setMeta("appendedTransaction", joined.current), true),
          props: {
            handleTextInput: () => ((typed.current = true), false),
            handleDOMEvents: { keydown: (_view, event) => key(event), blur: () => (show(null), false) },
          },
          view: () => ({
            update(view, prev) {
              const written = !view.state.doc.eq(prev.doc);
              const byHand = written && typed.current;
              if (written) typed.current = false;
              if (!written && view.state.selection.eq(prev.selection)) return;
              const token = applying.current || latest.current.disabled ? null : slashAt(view.state);
              const at = open.current;
              // It opens for what is typed, and stays while the cursor stays behind the same "/".
              if (token && offered(token.query).length > 0 && (byHand || at?.from === token.from)) {
                const same = at?.from === token.from ? at : null;
                const { $from } = view.state.selection;
                // A letter after the cursor that is deleted makes it less; a cursor that only moves does not.
                const behind = $from.end() - $from.pos;
                const tail = !same ? behind : written ? Math.min(same.tail, behind) : same.tail;
                show({ ...token, tail, index: same && same.query === token.query ? same.index : 0 });
              }
              else if (at) show(null);
            },
          }),
        }),
      );
      // The engine takes Escape to choose the block around the cursor, and stops the key. A popover around the editor
      // then never hears it, and stays. So the engine does not hear of it: the key is for what is around.
      const escape = kit.$prose(() => new kit.Plugin({ props: { handleDOMEvents: { keydown: (_view, event) => event.key === "Escape" && !event.isComposing } } }));
      // Whatever is pasted, only its text goes in (read as markdown): clipboard HTML is never turned into content.
      const paste = kit.$prose((ctx) =>
        new kit.Plugin({
          props: {
            handlePaste(view, event) {
              const dt = event.clipboardData;
              const text = pastedText(dt?.getData("text/plain") ?? "", dt?.getData("text/html") ?? "");
              event.preventDefault();
              if (text === "") return true;
              if (!text.includes("\n")) {
                view.dispatch(view.state.tr.insertText(text));
                return true;
              }
              try {
                const doc = (ctx.get(kit.parserCtx) as (m: string) => any)(text);
                view.dispatch(view.state.tr.replaceSelection(new kit.Slice(doc.content, 0, 0)));
              } catch {
                view.dispatch(view.state.tr.insertText(text)); // text this schema cannot read goes in as the characters it is
              }
              return true;
            },
          },
        }),
      );

      void kit.Editor.make()
        .config((ctx) => {
          ctx.set(kit.rootCtx, root);
          ctx.set(kit.defaultValueCtx, initial.current);
          configureStringify(kit, profile)(ctx);
          ctx.update(kit.editorViewOptionsCtx, (prev: any) => ({
            ...prev,
            editable: () => !latest.current.disabled,
            // Asked at every drawing, so that what the app says later stays. What is left out here, the engine takes off.
            attributes: () => ({ role: "textbox", "aria-multiline": "true", spellcheck: "true", class: RICH_CONTENT, ...boxSays(latest.current) }),
          }));
        })
        .use(richPreset(kit))
        .use(kit.gfm)
        .use(kit.history)
        .use(emit)
        .use(paste)
        .use(slashes)
        .use(escape)
        .use(tidyBreaks(kit, () => applying.current))
        .use(asRead(kit, () => !latest.current.disabled))
        .create()
        .then((ed) => {
          if (dead) {
            void ed.destroy();
            return;
          }
          editor = ed;
          editorRef.current = { ed, kit };
          // What the app said anew after the box was made and before now is on no box yet.
          writeOnBox();
          // The value moved on while the editor was still being made.
          if (valueRef.current !== initial.current) takeFromOutside(valueRef.current);
          const unmark = () => {
            marked.current?.();
            marked.current = null;
          };
          /** Does something with the view, and with the words that are seen marked. */
          const onView = <Result,>(act: (view: any) => Result): Result => {
            let result!: Result;
            ed.action((ctx) => {
              const view = ctx.get(kit.editorViewCtx);
              takeTheChoiceThatIsSeen(kit, view);
              result = act(view);
            });
            return result;
          };
          /** Runs a tool on the text. `begin`: a change that goes before it, in the same step of Undo. */
          const tool = (id: RichCommandId, begin?: (view: any) => unknown) => {
            const c = COMMANDS[id](kit);
            show(null); // a tool of the row keeps the focus in the text, so the list would stay
            ed.action((ctx) => {
              const view = ctx.get(kit.editorViewCtx);
              if (view.composing) view.dom.blur(); // an input method that still holds a word would put the next letter over it
              takeTheChoiceThatIsSeen(kit, view);
              view.focus();
              // One Undo takes back the tool, and not what was typed just before it.
              view.dispatch(kit.closeHistory(view.state.tr));
              joined.current = begin?.(view) ?? null;
              const lines = id === "codeblock" ? breaksAsText(view) : null;
              joined.current ??= lines;
              if (id === "table") {
                cursorAfterTheChoice(kit, view);
                cursorOutOfATable(kit, view);
              }
              if (id !== "tasks" || !inList(view.state.selection.$from)) ctx.get(kit.commandsCtx).call(c.key, c.payload as never);
              if (id === "tasks") markTasks(view);
              joined.current = null;
            });
          };
          choose.current = (id) => {
            const at = open.current;
            if (!at) return;
            show(null);
            tool(id, (view) => {
              const { $from } = view.state.selection;
              const to = $from.end() - at.tail;
              // The line becomes a paragraph of its own: a block turns it, and no line above it or below it.
              const tr = view.state.tr.delete(at.lineBreak ?? at.from, to);
              const end = lineEnd(tr.doc, at.lineBreak ?? at.from);
              if (end !== null) tr.delete(end, end + 1).split(end);
              if (at.lineBreak !== null) tr.split(at.lineBreak).setSelection(kit.TextSelection.create(tr.doc, at.lineBreak + 2));
              // On an empty line the cursor would go with the line below.
              else tr.setSelection(kit.TextSelection.create(tr.doc, at.from));
              view.dispatch(tr.scrollIntoView());
              return tr;
            });
          };
          const handle: RichHandle = {
            linkHere: () =>
              onView((view) => {
                const reader = ed.action((ctx) => readerOf(kit, ctx));
                const linked = linksTouched(view).some((run) => canBeTakenOff(view, reader, run));
                if (!linked && !linkCanStand(view)) return null;
                return { href: String(oneLink(view)?.mark.attrs.href ?? oneAddress(view, reader)?.href ?? ""), linked };
              }),
            setLink: (href, words) =>
              onView((view) => {
                const { state } = view;
                const { empty, $from } = state.selection;
                const type = state.schema.marks.link;
                const one = oneLink(view);
                const plain = one ? null : oneAddress(view, ed.action((ctx) => readerOf(kit, ctx)));
                // One Undo takes back the link, and not what was typed just before it.
                const tr = kit.closeHistory(state.tr);
                if (one) tr.removeMark(one.from, one.to, type).addMark(one.from, one.to, type.create({ ...one.mark.attrs, href }));
                else if (plain) tr.addMark(plain.from, plain.to, type.create({ href }));
                else if (!empty) pieces(view).forEach(({ from, to }) => tr.addMark(from, to, type.create({ href })));
                else {
                  const marks = $from.marks().filter((mark: any) => mark.type !== type);
                  // The next letter is typed after the link, not into it.
                  tr.replaceSelectionWith(state.schema.text(words, [...marks, type.create({ href })]), false).removeStoredMark(type);
                }
                view.dispatch(tr);
              }),
            setAside: () =>
              onView((view) => {
                unmark();
                // Cells of a table that are chosen are marked by the engine itself.
                if (view.state.selection instanceof kit.TextSelection) marked.current = setTheChoiceAside(view);
              }),
            unmark: () => unmark(),
            removeLink: () =>
              onView((view) => {
                const type = view.state.schema.marks.link;
                const tr = kit.closeHistory(view.state.tr);
                linksTouched(view).forEach((run) => tr.removeMark(run.from, run.to, type));
                view.dispatch(tr.removeStoredMark(type));
              }),
            editor: ed,
            markdown: () => ed.action((ctx) => stripFinalNewline((ctx.get(kit.serializerCtx) as Pair["serialize"])(asWritten(kit, ctx.get(kit.editorViewCtx).state, readerOf(kit, ctx))))),
            focus: () => ed.action((ctx) => ctx.get(kit.editorViewCtx).focus()),
            run: (id) => tool(id),
          };
          latest.current.onReady?.(handle);
          if (latest.current.autoFocus) handle.focus();
        });
    });

    return () => {
      dead = true;
      marked.current?.();
      latest.current.onReady?.(null);
      editorRef.current = null;
      if (editor) void editor.destroy();
    };
  }, []);

  // A label only moves the cursor into a form field by itself. The editing box here is not one, so a click on the
  // label that points at `id` is carried over by hand: the visible label then works in Rich as it does in Markdown mode.
  React.useEffect(() => {
    if (!id) return;
    const onClick = (e: MouseEvent) => {
      const label = e.target instanceof Element ? e.target.closest("label") : null;
      if (!label || label.htmlFor !== id || latest.current.disabled) return;
      const live = editorRef.current;
      if (live) live.ed.action((ctx) => ctx.get(live.kit.editorViewCtx).focus());
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [id]);

  // A value that is not what this editor last produced came from outside (a reset, a draft restored). It goes in before
  // the screen is drawn: a key pressed in between would edit the old text for the new record.
  React.useLayoutEffect(() => {
    const live = editorRef.current;
    if (!live || out.has(value) || value === last.current) return;
    takeFromOutside(value);
    // Without the focus the engine leaves the browser's mark alone, and it now stands over words of the new text that
    // nobody chose. A tool would take them, and the next letter would write over them.
    live.ed.action((ctx) => {
      const view = ctx.get(live.kit.editorViewCtx);
      if (!view.hasFocus()) markedInside(view)?.removeAllRanges();
    });
  }, [value]);

  useClientLayoutEffect(writeOnBox, [ariaLabel, describedBy, invalid, id]);

  React.useEffect(() => {
    if (disabled) show(null);
    const live = editorRef.current;
    if (live) live.ed.action((ctx) => ctx.get(live.kit.editorViewCtx).setProps({ editable: () => !disabled }));
  }, [disabled]);

  // The box points at the chosen option, for whoever cannot see the list.
  const chosen = slash && options.length > 0 ? slashOptionId(listId, options[Math.min(slash.index, options.length - 1)]!) : null;
  React.useEffect(() => {
    const box = host.current?.querySelector("[contenteditable]");
    if (!box || !chosen) return;
    box.setAttribute("aria-controls", listId);
    box.setAttribute("aria-activedescendant", chosen);
    return () => {
      box.removeAttribute("aria-controls");
      box.removeAttribute("aria-activedescendant");
    };
  }, [chosen, listId]);

  // Where the "/" is on the screen, for the list.
  const slashSpot = (): SlashAt | null => {
    const live = editorRef.current;
    const root = host.current;
    const at = open.current;
    // Gone, as when a text came from outside: its place may be no place any more.
    if (!live || !root || !at) return null;
    return live.ed.action((ctx) => {
      const view = ctx.get(live.kit.editorViewCtx);
      // From right to left the list begins at the right edge of the "/", which the engine gives for the place after it.
      const line = getComputedStyle(root).direction === "rtl" ? view.coordsAtPos(at.from + 1, -1) : view.coordsAtPos(at.from);
      return { x: line.left, top: line.top, bottom: line.bottom, around: root.getBoundingClientRect() };
    });
  };

  return (
    <>
      <div ref={host} onKeyDown={onKeyDown} className={cn("md-rich", className)} style={richRows(rows)} data-testid="md-rich" />
      {slash && options.length > 0 ? <SlashList at={slashSpot} id={listId} options={options} index={Math.min(slash.index, options.length - 1)} onChoose={(option) => choose.current(option.id as RichCommandId)} onLeave={() => show(null)} /> : null}
    </>
  );
}
