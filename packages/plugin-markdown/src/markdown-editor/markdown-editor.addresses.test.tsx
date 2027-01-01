import { act, cleanup, render, waitFor } from "@testing-library/react";
import { editorViewCtx } from "@milkdown/kit/core";
import { redo, undo } from "@milkdown/kit/prose/history";
import { TextSelection } from "@milkdown/kit/prose/state";
import { Decoration } from "@milkdown/kit/prose/view";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { loadEngineFirst } from "../../test/load-engine";
import { Markdown } from "../markdown/markdown";
import RichEditor, { richProfileFor, type RichHandle } from "./markdown-editor.rich";

/* Plain web and mail addresses (#777). */

loadEngineFirst();
beforeAll(() => {
  for (const P of [Range.prototype, Text.prototype]) Object.assign(P, { getClientRects: () => [new DOMRect()], getBoundingClientRect: () => new DOMRect() });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks(); // a planted fault must not outlive its test
});

async function mount(value: string) {
  const onChange = vi.fn();
  let handle: RichHandle | null = null;
  render(<RichEditor value={value} onChange={onChange} aria-label="x" onReady={(h) => (handle = h)} />);
  await waitFor(() => expect(handle).not.toBeNull());
  return { onChange, handle: handle! as RichHandle, view: (handle! as RichHandle).editor.action((ctx) => ctx.get(editorViewCtx)) };
}
type View = Awaited<ReturnType<typeof mount>>["view"];

/** Where each link of a box leads, and its words; pieces of one link side by side are one. */
function links(box: Element) {
  const found: [string, string][] = [];
  let last: Node | null = null;
  for (const a of box.querySelectorAll("a[href]")) {
    const href = decodeURI(a.getAttribute("href")!);
    const between = last && document.createRange();
    between?.setStartAfter(last!);
    between?.setEndBefore(a);
    if (between && between.toString() === "" && found.at(-1)![0] === href) found.at(-1)![1] += a.textContent;
    else found.push([href, a.textContent!]);
    last = a;
  }
  return found;
}

/** What `Markdown` draws for `markdown`: its links, and its words without the spaces, which it folds. */
function shown(markdown: string) {
  const box = render(<Markdown>{markdown}</Markdown>).container;
  return { links: links(box), words: box.textContent!.replace(/\s/g, "") };
}
const read = (markdown: string) => shown(markdown).links;

/** The box shows the words and the links that `Markdown` draws for what is written, and that opens in Rich again, as it
 *  stands. */
async function same(view: View, handle: RichHandle) {
  const written = handle.markdown();
  expect({ links: links(view.dom), words: view.dom.textContent!.replace(/\s/g, "") }, JSON.stringify(written)).toEqual(shown(written));
  expect(await richProfileFor(written), JSON.stringify(written)).not.toBeNull();
  return written;
}

const at = (view: View, from: number, to = from) => act(() => view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, from, to))));
const insert = (view: View, text: string) => act(() => view.dispatch(view.state.tr.insertText(text)));
/** The place behind `words`, where they stand first. */
function behind(view: View, words: string) {
  let found = -1;
  view.state.doc.descendants((node, pos) => {
    const i = node.isText ? node.text!.indexOf(words) : -1;
    if (found < 0 && i >= 0) found = pos + i + words.length;
  });
  expect(found, words).toBeGreaterThan(0);
  return found;
}
/** Enter, Shift and Enter, and Backspace, as the editor gets them. */
function press(view: View, key: string, shiftKey = false) {
  const event = new KeyboardEvent("keydown", { key, shiftKey, cancelable: true, keyCode: key === "Enter" ? 13 : 8 });
  act(() => {
    if (view.someProp("handleKeyDown", (f) => f(view, event))) return;
    view.dispatch(view.state.tr.delete(view.state.selection.from - 1, view.state.selection.from));
  });
}

const URL_ = "https://example.com";
const KEPT = [
  URL_,
  `see ${URL_} now`,
  "http://example.com/a",
  "www.example.com",
  "mail me@example.com today",
  `<${URL_}>`,
  "<me@example.com>",
  `[${URL_}](${URL_})`,
  "[www.example.com](http://www.example.com)",
  "[me@example.com](mailto:me@example.com)",
  `<${URL_}> ${URL_} [${URL_}](${URL_})`,
  ...[".", ",", "?", "!", ")", "'", '"', ":", "*", "_", "~", "**", "。"].map((sign) => `${URL_}${sign} x`),
  `(${URL_}) "${URL_}"`,
  `${URL_}/a_(b)_c*d~e~&f=1#g%20h|i[0]=2`,
  `${URL_}/a_`,
  `${URL_}/*`,
  `- ${URL_}\n- [ ] www.example.com`,
  `# ${URL_}`,
  `> me@example.com`,
  `**${URL_}** *www.example.com* ~~me@example.com~~`,
  `**a ${URL_} b**`,
  `**${URL_}**.`,
  `${URL_}\nx\n${URL_}`,
  `<${URL_}>\\\nx`,
  `${URL_} ${URL_}`,
  `| a                   |\n| ------------------- |\n| ${URL_} |`,
  `[a ${URL_}](${URL_}/b)`,
  `\`${URL_}\` www\\.x`.replace(" www\\.x", ""),
  "```\nhttps://example.com\n```",
  // `[address](address)` that ends in letters of another script, and in a table's cell.
  ...["ü", "ก", "。", "😀"].map((end) => `[${URL_}/${end}](${URL_}/${end})`),
  `| a                                          |\n| ------------------------------------------ |\n| [${URL_}](${URL_}) |`,
  // The private signs of icon fonts, beside an address and beside none.
  `\ue000 (\ue100) ${URL_} \ue001`,
  "\ue000 \uf8ff (\ue16d)",
  // What only looks like an address.
  "file.name 3.14 a@b http:// ftp://example.com javascript:alert(1) xwww.example.com",
  "https://x",
  "mailto:me@example.com",
];

describe("RichEditor · plain addresses (#777)", () => {
  it.each(KEPT)("%j opens in Rich, comes back as it stands, and shows the links that `Markdown` draws", async (text) => {
    const { view, handle, onChange } = await mount(text);
    expect(await richProfileFor(text)).not.toBeNull();
    expect(await same(view, handle)).toBe(text);
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([
    `see ${URL_} now`,
    "www.example.com",
    "mail me@example.com today",
    `${URL_}/a_b*c~d&e`,
    "a@b http:// www.x file.name",
    "javascript:alert(1) ftp://example.com",
    "\ue000 (\ue100) \uf8ff",
    `\ue000 ${URL_} \ue001`,
  ])("typed, %j is written as it stands, without a backslash", async (text) => {
    const { view, handle, onChange } = await mount("");
    insert(view, text);
    expect(await same(view, handle)).toBe(text);
    expect(onChange.mock.calls).toEqual([[text]]);
  });

  it.each([
    "Ann <ann@example.com> wrote",
    "Ann <ann@example.com>, Bob <bob@example.com>",
    "see <https://example.com/a> now",
    "a\\\\<me@example.com>",
  ])("typed, %j keeps its `<` and `>` in what `Markdown` shows", async (text) => {
    const { view, handle } = await mount("");
    insert(view, text);
    const written = await same(view, handle);
    expect(render(<Markdown>{written}</Markdown>).container.textContent).toBe(text);
  });

  // What the editor itself wrote before: the text is left as it is.
  it.each(["see https\\://example.com now", "www\\.example.com", "mail me\\@example.com"])("%j opens as Markdown", async (text) => {
    expect(await richProfileFor(text)).toBeNull();
  });

  it("follows what is typed, letter by letter, and the cursor stays", async () => {
    const { view, handle, onChange } = await mount("");
    for (const sign of `go to ${URL_}, now`) {
      const from = view.state.selection.from;
      onChange.mockClear();
      insert(view, sign);
      expect(view.state.selection.from).toBe(from + 1);
      expect(onChange.mock.calls.length).toBeLessThan(2);
    }
    expect(await same(view, handle)).toBe(`go to ${URL_}, now`);
  });

  const EDITS: [string, (view: View) => void][] = [
    ["Enter in the middle", (view) => press(view, "Enter")],
    ["Shift and Enter in the middle", (view) => press(view, "Enter", true)],
    ["a space in the middle", (view) => insert(view, " ")],
    ["letters in the middle", (view) => insert(view, "xy")],
    ["Backspace in the middle", (view) => press(view, "Backspace")],
  ];
  it.each(EDITS)("%s of an address leaves the words, and the links of what is written; Undo gives it back", async (_name, edit) => {
    for (const [text, words] of [[`see ${URL_}/ab now`, "exam"], [`${URL_}/ab`, "/a"], ["www.example.com", "exam"], ["me@example.com", "me@"]] as const) {
      const { view, handle } = await mount(text);
      at(view, behind(view, words));
      edit(view);
      await same(view, handle);
      act(() => void undo(view.state, view.dispatch));
      expect(await same(view, handle)).toBe(text);
      act(() => void redo(view.state, view.dispatch));
      await same(view, handle);
      cleanup();
    }
  });

  it.each(["x", "/x", ".", ". x", "*", "_", "&amp;", "<b>", "`", "\\", "](a)"])("%j typed at the end of an address is read by `Markdown` as the box shows it", async (more) => {
    const { view, handle } = await mount(URL_);
    at(view, behind(view, URL_));
    insert(view, more);
    const written = handle.markdown();
    expect(links(view.dom), JSON.stringify(written)).toEqual(read(written));
    // A backslash typed against an address is a part of it for the reader, and is no link there.
    if (more !== "\\") expect(await richProfileFor(written), JSON.stringify(written)).not.toBeNull();
  });

  it("writes `<address>` where a break made with Shift and Enter stands right after it", async () => {
    const { view, handle } = await mount("");
    insert(view, URL_);
    press(view, "Enter", true);
    insert(view, "x");
    expect(await same(view, handle)).toBe(`<${URL_}>\\\nx`);
  });

  // The parts begin and end with a letter: bold that begins with a full stop beside a letter is read as stars anywhere.
  const PARTS = [
    [URL_, [[0, 14], [10, URL_.length], [10, 14]]],
    ["me@example.com", [[0, 6], [5, 14], [3, 6]]],
    ["www.example.com/a", [[0, 7], [6, 17], [4, 11]]],
  ] as const;
  it.each(["strong", "emphasis", "strike_through"])("%s on the whole of an address, on a part of it, and beside it", async (name) => {
    for (const [address, parts] of PARTS) {
      const end = address.length;
      // The last three: the whole, the full stop alone, and a word further on.
      for (const [from, to] of [...parts, [0, end], [end, end + 1], [end + 2, end + 6]]) {
        const { view, handle } = await mount("");
        insert(view, `${address}. word`);
        act(() => view.dispatch(view.state.tr.addMark(1 + from!, 1 + to!, view.state.schema.marks[name]!.create())));
        await same(view, handle);
        cleanup();
      }
    }
  });

  // Letters that `Markdown` reads as a link, or refuses, only where they stand as they are: there the engine's own way
  // stays, `https\://`, which reads right and opens again.
  it.each([
    ["http://localhost:PORT", "http\\://localhost:PORT\\\nx"],
    ["http://localhost:*/x", null],
    ["https://example.com:port/~me", null],
    ["https://example.com:port/__init__.py", null],
    ["https://example.com:port/a&b", null],
  ])("%j, typed, shows no backslash, before a Shift and Enter break too", async (text, broken) => {
    const { view, handle } = await mount("");
    insert(view, text);
    await same(view, handle);
    press(view, "Enter", true);
    insert(view, "x");
    const written = await same(view, handle);
    if (broken) expect(written).toBe(broken);
  });

  // Stars typed as letters around an address: `Markdown` reads them as a part of it, and the box must show the same.
  it.each(["は**www.example.com**まで", "ดูที่ **https://example.com**นะ", "*me@exa**mple.com*"])("%j, typed, shows what `Markdown` shows", async (text) => {
    const { view, handle } = await mount("");
    insert(view, text);
    await same(view, handle);
  });

  it("writes many lines the engine's own way in one text, each at its place", async () => {
    const text = Array.from({ length: 12 }, () => "b は**https\\://example.com**まで").join("\n\n");
    const { view, handle } = await mount(text);
    expect(await same(view, handle)).toBe(text);
  });

  // The engine stopped here, and told the app nothing of this letter or any later one.
  it.each(["strong", "emphasis"])("%s on a part of an address, with another address behind it in the line, is written and goes on", async (name) => {
    for (const [text, from, to] of [
      [`see ${URL_} and www.example.org now`, 13, 20],
      [`me@example.com or ${URL_}`, 1, 3],
      [`x ${URL_}, me@example.com, www.example.com`, 1, 8],
    ] as const) {
      const { view, handle, onChange } = await mount(text);
      act(() => view.dispatch(view.state.tr.addMark(from, to, view.state.schema.marks[name]!.create())));
      await same(view, handle);
      at(view, view.state.doc.content.size - 1);
      insert(view, " more");
      const written = await same(view, handle);
      expect(onChange.mock.calls.at(-1)).toEqual([written]);
      expect(written.endsWith(" more")).toBe(true);
      cleanup();
    }
  });

  it("goes on where a tag or the number of a footnote stands in the line with an address", async () => {
    for (const text of [`a <b>b</b> ${URL_} c`, "hi @ann<br>you", `${URL_}[^1] x`, "a[^1] me@example.com"]) expect(await richProfileFor(text), text).not.toBeNull();
    for (const start of ["a <b>b</b> c", "a[^1] c"]) {
      const { view, handle, onChange } = await mount(start);
      at(view, view.state.doc.content.size - 1);
      insert(view, " me@example.com");
      insert(view, " more");
      expect(handle.markdown()).toBe(`${start} me@example.com more`);
      expect(onChange.mock.calls.at(-1)).toEqual([`${start} me@example.com more`]);
      cleanup();
    }
  });

  // The trial of a line only helps the writing. Whatever goes wrong in it, the words reach the app.
  it("writes a line that it cannot try the engine's own way, tells the app, and says that it happened", async () => {
    const { view, handle, onChange } = await mount("kk");
    const told = vi.spyOn(console, "warn").mockImplementation(() => {});
    // The trial is what makes a paragraph at a key.
    const planted = vi.spyOn(view.state.schema.nodes.paragraph!, "create").mockImplementation(() => {
      throw new Error("planted");
    });
    at(view, behind(view, "kk"));
    insert(view, ` ${URL_}`);
    insert(view, " more");
    expect(handle.markdown()).toBe("kk https\\://example.com more");
    expect(onChange.mock.calls.at(-1)).toEqual(["kk https\\://example.com more"]);
    expect(view.dom.textContent).toBe(`kk ${URL_} more`);
    expect(links(view.dom)).toEqual([[URL_, URL_]]);
    expect(told.mock.calls[0]![0]).toContain("@8gn1/plugin-markdown:");
    planted.mockRestore();
    told.mockRestore();
  });

  it("takes the key when the links of the box cannot be drawn", async () => {
    const { view, handle, onChange } = await mount("kk");
    const told = vi.spyOn(console, "warn").mockImplementation(() => {});
    const planted = vi.spyOn(Decoration, "inline").mockImplementation(() => {
      throw new Error("planted");
    });
    at(view, behind(view, "kk"));
    insert(view, ` ${URL_}`);
    expect(onChange.mock.calls.at(-1)).toEqual([`kk ${URL_}`]);
    expect(view.dom.textContent).toBe(`kk ${URL_}`);
    expect(handle.markdown()).toBe(`kk ${URL_}`);
    expect(told).toHaveBeenCalled();
    planted.mockRestore();
    told.mockRestore();
  });

  // The words are the same here and the links are not: behind a `[` that is never closed, no link is read to a host without a dot.
  it("asks of a line the same links too, not the same words alone", async () => {
    const { view, handle } = await mount("kk");
    at(view, behind(view, "kk"));
    insert(view, " [a https://localhost:3000 now");
    expect(await same(view, handle)).toBe("kk [a https\\://localhost:3000 now");
  });

  it("draws no link on a line written the engine's own way that `Markdown` does not draw there", async () => {
    const { view, handle } = await mount("b は**https\\://example.com**まで");
    at(view, view.state.doc.content.size - 1);
    insert(view, " https://localhost:3000");
    expect(await same(view, handle)).toBe("b は**https\\://example.com**まで https\\://localhost:3000");
  });

  it("keeps a `|` in an address typed in a table's cell inside that cell, and shows no backslash", async () => {
    const { view, handle } = await mount("| a  |\n| -- |\n| kk |");
    at(view, behind(view, "kk"));
    insert(view, ` ${URL_}/a|b`);
    expect(await same(view, handle)).toContain("| kk https\\://example.com/a\\|b |");
  });

  // A bold, italic or struck address with a letter right before it, as is ordinary in Thai and Japanese.
  it.each(["strong", "emphasis", "strike_through"])("%s on an address right behind a Thai or Japanese letter shows no stars", async (name) => {
    for (const [before, address, after] of [
      ["詳細は", URL_, "をご覧"],
      ["ดูที่", URL_, "นะ"],
      ["は", "www.example.com", "まで"],
      ["ดูที่", "me@example.com", ""],
      ["詳細は", URL_, ""],
    ] as const) {
      const { view, handle } = await mount("");
      insert(view, before + address + after);
      act(() => view.dispatch(view.state.tr.addMark(1 + before.length, 1 + before.length + address.length, view.state.schema.marks[name]!.create())));
      await same(view, handle);
      act(() => view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 1 + before.length + address.length))));
      press(view, "Enter", true);
      await same(view, handle);
      cleanup();
    }
  });

  it("writes an address in a link's words as words, so that a `]` in it does not end them", async () => {
    const { view, handle } = await mount("");
    insert(view, `${URL_}/a]b`);
    act(() => view.dispatch(view.state.tr.addMark(1, view.state.doc.content.size - 1, view.state.schema.marks.link!.create({ href: "https://e.x" }))));
    expect(await same(view, handle)).toBe(`[${URL_}/a\\]b](https://e.x)`);
  });

  it("writes a bold address before a full stop as it stands", async () => {
    const { view, handle } = await mount("");
    insert(view, `see ${URL_}.`);
    at(view, 5, 5 + URL_.length);
    act(() => handle.run("bold"));
    expect(await same(view, handle)).toBe(`see **${URL_}**.`);
  });

  it("keeps the panel on a plain address: its address, and no \"Remove\", which could not change anything", async () => {
    for (const text of [`see ${URL_} now`, `see <${URL_}> now`, `see [${URL_}](${URL_}) now`]) {
      const { view, handle } = await mount(text);
      at(view, behind(view, "exam"));
      let here = null as ReturnType<RichHandle["linkHere"]>;
      act(() => void (here = handle.linkHere()));
      expect(here, text).toEqual({ href: URL_, linked: false });
      cleanup();
    }
  });

  it("shows no address in the panel where the choice goes on over the edge of one", async () => {
    const { view, handle } = await mount(`see ${URL_} now`);
    at(view, 2, 10);
    let here = null as ReturnType<RichHandle["linkHere"]>;
    act(() => void (here = handle.linkHere()));
    expect(here).toEqual({ href: "", linked: false });
  });

  it("\"Apply\" with another address makes the whole plain address a link to it", async () => {
    const { view, handle } = await mount(`see ${URL_} now`);
    at(view, behind(view, "exam"));
    act(() => handle.setLink("https://example.com/b", "https://example.com/b"));
    expect(await same(view, handle)).toBe(`see [${URL_}](https://example.com/b) now`);
    // The words and the address disagree now, so "Remove" takes the link off, and the words lead to themselves.
    let here = null as ReturnType<RichHandle["linkHere"]>;
    act(() => void (here = handle.linkHere()));
    expect(here).toEqual({ href: "https://example.com/b", linked: true });
    act(() => handle.removeLink());
    expect(await same(view, handle)).toBe(`see ${URL_} now`);
    act(() => void undo(view.state, view.dispatch));
    expect(await same(view, handle)).toBe(`see [${URL_}](https://example.com/b) now`);
  });

  it("\"Remove\" on a linked address leaves the words, and opens again", async () => {
    const { view, handle } = await mount(`[me@example.com](${URL_})`);
    at(view, 3);
    act(() => handle.removeLink());
    expect(await same(view, handle)).toBe("me@example.com");
  });
});
