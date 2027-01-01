/**
 * Plain web and mail addresses, as `https://example.com`, `www.example.com` and `me@example.com` (#777). `Markdown` draws
 * each as a link, however it is escaped, so no link has to be written for one. In the editor's document it stays plain
 * letters, with no link mark: it is written as it stands, and the box only draws it as a link (markdown-editor.as-read.tsx).
 * What is an address is what the parser itself reads as one, so that the box and the reader say the same.
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- the parser's tree and the engine's nodes */
import { safeMarkdownUrl } from "../markdown/markdown-url";

/** The parser of the editor, which reads `Markdown`'s way. */
export type Reader = { parse(markdown: string): any };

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

const known = new WeakMap<Reader, Map<string, Address[]>>();

/** The addresses in `text`, which is letters and no Markdown: one of the editor's pieces of text. */
export function addressesIn(reader: Reader, text: string): Address[] {
  if (!MAY_HOLD_ONE.test(text)) return [];
  let read = known.get(reader);
  if (!read) known.set(reader, (read = new Map()));
  const found: Address[] = [];
  // An address holds no space, so each word is read alone, and once: a long text is read again at every key.
  for (const word of text.matchAll(/\S+/g)) {
    if (!MAY_HOLD_ONE.test(word[0])) continue;
    let own = read.get(word[0]);
    if (!own) {
      if (read.size > 5000) read.clear();
      read.set(word[0], (own = readWord(reader, word[0])));
    }
    for (const one of own) found.push({ ...one, from: word.index + one.from, to: word.index + one.to });
  }
  return found;
}

function readWord(reader: Reader, word: string): Address[] {
  // What the person typed is letters: `<`, a backtick or `](` must not be read as the start of something else.
  const plain = word.replace(/[<`]/g, " ").replace(/\]\(/g, "  ");
  const found: Address[] = [];
  let after = 0;
  const walk = (node: any) => {
    const words = selfLinkWords(node);
    if (words === null) return void node.children?.forEach(walk);
    const from = plain.indexOf(words, after);
    if (from < 0) return;
    after = from + words.length;
    // `Markdown` refuses an address that the browser cannot read, as one with a backslash in its host: no link there.
    if (safeMarkdownUrl(node.url.replace(/\\/g, "%5C")) !== "") found.push({ from, to: after, href: node.url });
  };
  walk(reader.parse(plain));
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
  /** Written as it stands, it would not be read as this one address: it is written as a link, `<address>`. */
  asLink: boolean;
};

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
        found.push({ from: a, to: b, href: one.href, asLink: runsOn(node, one.to, index + 1 < block.childCount ? block.child(index + 1) : null) });
      }
    }
    found.push(...across.map((one) => (one.asLink ? one : { ...one, asLink: runsOn(...endOf(block, one.to)) })));
    i = end + 1;
  }
  return found;
}

/** The piece that an address ends in, where in it, and what comes after that piece. */
function endOf(block: any, to: number): [any, number, any] {
  const { node, index, offset } = block.childBefore(to);
  return [node, to - offset, index + 1 < block.childCount ? block.child(index + 1) : null];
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

/** An address that has something right after it, as a break made with Shift and Enter, or that is bold in a part only,
 *  would be read as another, longer one, or not at all. There it is written as a link, which ends where it should. */
export function closedAddresses(doc: any, reader: Reader): { from: number; to: number; href: string }[] {
  return allOfThem(doc, reader).filter((one) => one.asLink);
}

function allOfThem(doc: any, reader: Reader): Found[] {
  const found: Found[] = [];
  doc.descendants((block: any, pos: number) => {
    if (!block.isTextblock) return true;
    if (block.type.spec.code) return false;
    for (const one of addressesOfBlock(block, reader)) found.push({ ...one, from: pos + 1 + one.from, to: pos + 1 + one.to });
    return false;
  });
  return found;
}

/** The plain addresses of the document: those that are drawn as links without being links. */
export const plainAddresses = (doc: any, reader: Reader): Address[] => allOfThem(doc, reader);
