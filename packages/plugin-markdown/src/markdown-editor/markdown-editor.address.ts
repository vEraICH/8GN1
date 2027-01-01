/**
 * Plain web and mail addresses, as `https://example.com`, `www.example.com` and `me@example.com` (#777). `Markdown` draws
 * each as a link, however it is escaped, so no link has to be written for one. In the editor's document it stays plain
 * letters, with no link mark: it is written as it stands, and the box only draws it as a link (markdown-editor.as-read.tsx).
 * What is an address is what the parser itself reads as one, so that the box and the reader say the same.
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- the parser's tree and the engine's nodes */
import type { Ctx } from "@milkdown/kit/ctx";
import type { Kit } from "./markdown-editor.engine";
import { safeMarkdownUrl } from "../markdown/markdown-url";

/** The parser of the editor, which reads `Markdown`'s way, and its writer. */
export type Reader = { parse(markdown: string): any; write(doc: any): string };

export type Address = { from: number; to: number; href: string };

/** The words of a link that says no more than its address, or null. */
export function selfLinkWords(node: any): string | null {
  const [child, second] = node.children ?? [];
  if (node.type !== "link" || node.title || second || child?.type !== "text") return null;
  const words: string = child.value;
  return [words, `http://${words}`, `mailto:${words}`].includes(node.url) ? words : null;
}

/** What every address has in it. */
const MAY_HOLD_ONE = /www\.|:\/\/|@/i;

/** The reading of addresses only helps the writing. Should it fail, the writing goes on without it, and whoever develops is
 *  told. The tests fail on these words (test-setup.ts). */
export function addressFault(error: unknown) {
  if (process.env.NODE_ENV !== "production") console.warn("@8gn1/plugin-markdown: a plain web or mail address could not be worked out. The text is written all the same.", error);
}

/** How many answers a memory keeps before it starts again. One key of a long text must not fill it: 3,000 lines with two
 *  addresses each are 6,000 words. */
const KEPT_ANSWERS = 20000;

const readers = new WeakMap<object, Reader>();

/** The reader of one editor, made once, so that what it has read is kept. */
export function readerOf(kit: Kit, ctx: Ctx): Reader {
  const parser = ctx.get(kit.remarkCtx) as Pick<Reader, "parse">;
  let reader = readers.get(parser);
  if (!reader) readers.set(parser, (reader = { parse: (markdown) => parser.parse(markdown), write: (doc) => (ctx.get(kit.serializerCtx) as Reader["write"])(doc) }));
  return reader;
}

const known = new WeakMap<Reader, Map<string, Address[]>>();

/** Put before letters like an address, in what is written only, where they have to be written the engine's own way
 *  (`https\://`). No text holds it: it stands for no character. */
export const THE_ENGINES_WAY = "\ufdd0";

/** The addresses in `text`, which is letters and no Markdown: one of the editor's pieces of text. `escaped`: those that
 *  the reader finds where the letters are written with backslashes, which are fewer. */
export function addressesIn(reader: Reader, text: string, escaped = false): Address[] {
  if (!MAY_HOLD_ONE.test(text)) return [];
  let read = known.get(reader);
  if (!read) known.set(reader, (read = new Map()));
  const found: Address[] = [];
  // An address holds no space, so each word is read alone, and once: a long text is read again at every key.
  for (const word of text.matchAll(/\S+/g)) {
    if (!MAY_HOLD_ONE.test(word[0])) continue;
    const key = (escaped ? "\\ " : "") + word[0];
    let own = read.get(key);
    if (!own) {
      if (read.size > KEPT_ANSWERS) read.clear();
      read.set(key, (own = readWord(reader, word[0], escaped)));
    }
    for (const one of own) found.push({ ...one, from: word.index + one.from, to: word.index + one.to });
  }
  return found;
}

function readWord(reader: Reader, word: string, escaped: boolean): Address[] {
  // What the person typed is letters: `<`, a backtick or `](` must not be read as the start of something else.
  const plain = word.replace(/[<`]/g, " ").replace(/\]\(/g, "  ");
  const found: Address[] = [];
  let after = 0;
  const walk = (node: any) => {
    const words = selfLinkWords(node);
    if (words === null) return void node.children?.forEach(walk);
    const from = (escaped ? word : plain).indexOf(words, after);
    if (from < 0) return;
    after = from + words.length;
    // `Markdown` refuses an address that the browser cannot read, as one with a backslash in its host: no link there.
    if (safeMarkdownUrl(node.url.replace(/\\/g, "%5C")) !== "") found.push({ from, to: after, href: node.url });
  };
  // Escaped, every sign is a letter, as it is on such a line.
  walk(reader.parse(escaped ? word.replace(/[!-/:-@[-`{-~]/g, "\\$&") : plain));
  return found;
}

/** Reading a text: an address written as it stands becomes letters again, not a link. `<address>` stays a link, and so does
 *  `[address](address)`, which is marked so that it is written in that form again. */
export function keepPlainAddresses(tree: any, source: string) {
  const walk = (node: any) => {
    if (!node.children) return;
    node.children = node.children.flatMap((child: any) => {
      walk(child);
      if (selfLinkWords(child) === null) return [child];
      const sign = source[child.position?.start.offset ?? -1];
      if (sign === "[") child.bracketed = true;
      return sign === "[" || sign === "<" ? [child] : child.children;
    });
  };
  walk(tree);
}

/** The engine writes every link that says its address as `<address>`. One that was `[address](address)` is a node of its
 *  own in what is written, and this writes it as the engine writes the links that say more. */
export function bracketedLink(node: any, _parent: any, state: any, info: any): string {
  const link = state.enter("link");
  let part = state.enter("label");
  const words: string = state.containerPhrasing(node, { ...info, before: "[", after: "](" });
  part();
  part = state.enter("destinationRaw");
  const url: string = state.safe(node.url, { ...info, before: "](", after: ")" });
  part();
  link();
  return `[${words}](${url})`;
}
bracketedLink.peek = () => "[";

const linkOrCode = (node: any) => node.marks.some((mark: any) => mark.type.name === "link" || mark.type.spec.code);
const plainText = (node: any) => !!node?.isText && !linkOrCode(node);

/** Whether the pieces of a block from `first` to `last` are all bold, italic and struck alike. */
const marked = (a: any, b: any) => a.marks.length === b.marks.length && a.marks.every((mark: any) => mark.isInSet(b.marks));

type Found = Address & {
  /** Its line is written the engine's own way. */
  engines?: boolean;
  /** Written as it stands, it would not be read as this one address: it is written as a link, `<address>`. */
  asLink: boolean;
};

/** The links that `Markdown` draws and the words it shows for `markdown`: the words, and for each link where it leads and
 *  what it is drawn on. */
function shownBy(reader: Reader, markdown: string) {
  let words = "";
  const links: [string, string][] = [];
  const walk = (node: any, to: string | null) => {
    if (typeof node.value === "string") add(node.value, to);
    const url = node.type === "link" && safeMarkdownUrl(node.url.replace(/\\/g, "%5C")) !== "" ? node.url : null;
    node.children?.forEach((child: any) => walk(child, url ?? to));
  };
  let at = -1;
  const add = (more: string, to: string | null) => {
    if (to !== null && links.at(-1)?.[0] === to && at === words.length) links.at(-1)![1] += more;
    else if (to !== null) links.push([to, more]);
    words += more;
    if (to !== null) at = words.length;
  };
  walk(reader.parse(markdown), null);
  return {
    get words() {
      return words;
    },
    links,
    add,
  };
}

/** Whether one line, written as it stands, is read as it is in the box: the same words, and the same links. It is written
 *  alone, as it will stand in the text, and read again. */
function readsAsItStands(reader: Reader, schema: any, nodes: any[], found: Found[], { hard, cell }: { hard: boolean; cell: boolean }): boolean {
  const key = JSON.stringify([nodes, hard, cell]);
  let read = checked.get(reader);
  if (!read) checked.set(reader, (read = new Map()));
  let same = read.get(key);
  if (same !== undefined) return same;
  // The box's view of the line: its words, and the links of its marks and of its addresses.
  const meant = shownBy(reader, "");
  const written: any[] = [];
  let from = 0;
  for (const node of nodes) {
    const to = from + node.nodeSize;
    const marked = node.marks.find((mark: any) => mark.type.name === "link");
    // In their order, and each once: an address that goes on over an edge of bold words is found after the ones behind it.
    const cuts = [...new Set([from, ...found.flatMap((one) => [one.from, one.to]).filter((at) => at > from && at < to), to])].sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [a, b] = [cuts[i]!, cuts[i + 1]!];
      const one = found.find((other) => other.from <= a && b <= other.to);
      const href: string | null = marked ? String(marked.attrs.href) : (one?.href ?? null);
      // A tag such as `<br>`, and the number of a footnote, are one sign each and cannot be cut. A tag is read as its letters.
      const piece = node.isText ? node.cut(a - from, b - from) : node;
      meant.add(piece.text ?? node.attrs.value ?? "", href !== null && safeMarkdownUrl(href.replace(/\\/g, "%5C")) !== "" ? href : null);
      written.push(one?.asLink ? piece.mark(schema.marks.link.create({ href: one.href }).addToSet(piece.marks)) : piece);
    }
    from = to;
  }
  if (hard) {
    written.push(schema.nodes.hardbreak.create(), schema.text("x"));
    meant.add("x", null);
  }
  const line = schema.nodes.paragraph.create(null, written);
  const held = cell ? schema.nodes.table.create(null, schema.nodes.table_header_row.create(null, schema.nodes.table_header.create(null, line))) : line;
  const got = shownBy(reader, reader.write(schema.topNodeType.create(null, held)));
  same = got.words.trim() === meant.words.trim() && JSON.stringify(got.links) === JSON.stringify(meant.links);
  if (read.size > KEPT_ANSWERS) read.clear();
  read.set(key, same);
  return same;
}

const checked = new WeakMap<Reader, Map<string, boolean>>();

/** The addresses of one block, as they are drawn and written. A line that would not be read as it stands with them is
 *  written the engine's own way, and then the reader finds only what it finds behind backslashes. */
function checkedAddresses(block: any, reader: Reader, cell: boolean): { found: Found[]; engines: number[] } {
  const engines: number[] = []; // the places that get `THE_ENGINES_WAY`
  if (!MAY_HOLD_ONE.test(block.textContent)) return { found: [], engines };
  let found: Found[] = [];
  try {
    found = addressesOfBlock(block, reader);
  } catch (error) {
    addressFault(error);
  }
  let line: { node: any; from: number }[] = [];
  const end = (hard: boolean) => {
    const holds = line.filter(({ node }) => node.isText && !linkOrCode(node) && MAY_HOLD_ONE.test(node.text));
    if (holds.length > 0) {
      const from = line[0]!.from;
      const to = line.at(-1)!.from + line.at(-1)!.node.nodeSize;
      const here = found.filter((one) => one.from >= from && one.to <= to);
      const within = here.map((one) => ({ ...one, from: one.from - from, to: one.to - from }));
      let stands = false; // a line that cannot be tried is written the engine's own way
      try {
        stands = readsAsItStands(reader, block.type.schema, line.map(({ node }) => node), within, { hard, cell });
      } catch (error) {
        addressFault(error);
      }
      if (!stands) {
        for (const one of here) found.splice(found.indexOf(one), 1);
        for (const { node, from: at } of holds) {
          engines.push(at + node.text.search(MAY_HOLD_ONE));
          try {
            for (const one of addressesIn(reader, node.text, true)) found.push({ from: at + one.from, to: at + one.to, href: one.href, asLink: false, engines: true });
          } catch (error) {
            addressFault(error); // the box draws no link there
          }
        }
      }
    }
    line = [];
  };
  block.forEach((node: any, from: number) => {
    if (node.type.name === "hardbreak") end(!node.attrs.isInline && from + 1 < block.content.size);
    else line.push({ node, from });
  });
  end(false);
  return { found, engines };
}

/** The addresses of one block, with places in the block's content. The reader reads each piece that is bold, italic or
 *  struck alike on its own, so an address is looked for there. One that goes on over an edge of such words, as when a half
 *  of it is made bold, is one address still: the words are read as one. */
function addressesOfBlock(block: any, reader: Reader): Found[] {
  // Most blocks hold none, and this is asked at every key.
  if (!MAY_HOLD_ONE.test(block.textContent)) return [];
  const pieces: { node: any; from: number; index: number }[] = [];
  block.forEach((node: any, from: number, index: number) => pieces.push({ node, from, index }));
  const found: Found[] = [];
  for (let i = 0; i < pieces.length; ) {
    if (!plainText(pieces[i]!.node)) {
      i++;
      continue;
    }
    let end = i;
    while (plainText(pieces[end + 1]?.node)) end++;
    const run = pieces.slice(i, end + 1);
    const start = run[0]!.from;
    const across: Found[] = [];
    if (run.length > 1) {
      for (const one of addressesIn(reader, run.map((piece) => piece.node.text).join(""))) {
        const [from, to] = [start + one.from, start + one.to];
        const held = run.filter((piece) => piece.from < to && from < piece.from + piece.node.nodeSize);
        if (held.length > 1) across.push({ from, to, href: one.href, asLink: held.some((piece) => !marked(piece.node, held[0]!.node)) });
      }
    }
    for (const { node, from, index } of run) {
      for (const one of addressesIn(reader, node.text)) {
        const [a, b] = [from + one.from, from + one.to];
        if (across.some((other) => a < other.to && other.from < b)) continue;
        found.push({ from: a, to: b, href: one.href, asLink: runsOn(node, one.to, writtenAfter(block, index)) });
      }
    }
    found.push(...across.map((one) => (one.asLink ? one : { ...one, asLink: runsOn(...endOf(block, one.to)) })));
    i = end + 1;
  }
  return found;
}

/** What is written after the piece at `index`. A break made with Shift and Enter that ends its block is not written. */
function writtenAfter(block: any, index: number) {
  const next = index + 1 < block.childCount ? block.child(index + 1) : null;
  return index + 2 === block.childCount && next.type.name === "hardbreak" ? null : next;
}

/** The piece that an address ends in, where in it, and what comes after that piece. */
function endOf(block: any, to: number): [any, number, any] {
  const { node, index, offset } = block.childBefore(to);
  return [node, to - offset, writtenAfter(block, index)];
}

/** Whether an address that ends at `to` in `node` would take what is written after it as a part of itself. */
function runsOn(node: any, to: number, next: any) {
  const rest: string = node.text.slice(to);
  // The signs that get a backslash where they stand, which the reader would take for a part of the address.
  if (/^[?!.,:;*_~'")\]]*[\\`<&[]|^[?!.,:;*_~'")]*\]\(/.test(rest)) return true;
  // Behind a full stop and the like, what comes next can still run on: `example.com.\` before a break.
  if (!next || !/^[?!.,:;*_~'")\]]*$/.test(rest)) return false;
  const words: string = node.text;
  const mail = !words.includes("://") && words.includes("@") && !/www\./i.test(words);
  if (next.type.name === "hardbreak") return !mail && !next.attrs.isInline; // `\` at a line's end
  if (!next.isText) return false;
  if (next.marks.some((mark: any) => (mark.type.name === "link" || mark.type.spec.code) && !mark.isInSet(node.marks))) return true;
  // Bold, italics or a line through that begins right here, against the address. A mail address ends before their signs,
  // and only a full stop or the like behind a letter is then read as stars.
  if (next.marks.some((mark: any) => !mark.isInSet(node.marks))) return (mail ? /^[\p{P}\p{S}]/u : /^\S/).test(next.text);
  return !(mail ? /^(?![\w@-]|\.\w)/ : /^[?!.,:;*_~'")\]]*(\s|<|$)/).test(next.text);
}

/** What has to be changed in a document before it is written. An address that has something right after it, as a break
 *  made with Shift and Enter, or that is bold in a part only, would be read as another, longer one, or not at all: there it
 *  is written as a link, which ends where it should. And where a line would still not be read as it stands, as a bold
 *  address right behind a Thai letter, it is written the engine's own way (`THE_ENGINES_WAY` before these places). */
export function asReadAgain(doc: any, reader: Reader): { links: Address[]; engines: number[] } {
  const { found, engines } = allOfThem(doc, reader);
  return { links: found.filter((one) => one.asLink), engines };
}

function allOfThem(doc: any, reader: Reader): { found: Found[]; engines: number[] } {
  const found: Found[] = [];
  const engines: number[] = [];
  doc.descendants((block: any, pos: number, parent: any) => {
    if (!block.isTextblock) return true;
    if (block.type.spec.code) return false;
    const own = checkedAddresses(block, reader, /^table_(cell|header)$/.test(parent?.type.name));
    for (const one of own.found) found.push({ ...one, from: pos + 1 + one.from, to: pos + 1 + one.to });
    for (const at of own.engines) engines.push(pos + 1 + at);
    return false;
  });
  return { found, engines };
}

/** The plain addresses of the document: those that are drawn as links without being links. */
export const plainAddresses = (doc: any, reader: Reader): Address[] => allOfThem(doc, reader).found;
