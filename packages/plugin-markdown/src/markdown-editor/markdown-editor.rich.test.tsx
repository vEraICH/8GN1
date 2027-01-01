import * as React from "react";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { loadEngineFirst } from "../../test/load-engine";
import { editorViewCtx } from "@milkdown/kit/core";
import RichEditor, { normalizeMarkdown, richRoundTrips, richSerialize, type RichHandle } from "./markdown-editor.rich";

loadEngineFirst();

/** Mount the live rich editor and wait until its handle is ready. */
async function mount(value: string, extra: Partial<React.ComponentProps<typeof RichEditor>> = {}) {
  const onChange = vi.fn();
  let handle: RichHandle | null = null;
  const props = (v: string) => ({ value: v, onChange, "aria-label": "Description", onReady: (h: RichHandle | null) => { handle = h; }, ...extra });
  const view = render(<RichEditor {...props(value)} />);
  await waitFor(() => expect(handle).not.toBeNull());
  return { onChange, handle: () => handle!, view, rerender: (v: string) => view.rerender(<RichEditor {...props(v)} />) };
}
const pm = (h: RichHandle) => h.editor.action((ctx) => ctx.get(editorViewCtx));

describe("the safety net · richRoundTrips", () => {
  it("is true for text the rich editor hands back unchanged", async () => {
    for (const md of ["", "plain text", "# Title\n\nA paragraph with **bold**, _italic_ and `code`.\n\n- a\n- b", "[stretch, post-demo] and [+] stay"]) {
      expect(await richRoundTrips(md), md).toBe(true);
    }
  });

  it("is true for a table written the way the rich editor writes tables (its own output is stable)", async () => {
    const own = (await richSerialize("| a | b |\n|---|---|\n| 1 | 2 |")).replace(/\n$/, "");
    expect(await richRoundTrips(own)).toBe(true);
  });

  it("is false for text it would re-format (a known failing fixture: `*` and `+` bullets, setext headings, odd table spacing)", async () => {
    for (const md of ["* one\n* two", "+ one", "Title\n=====\n\ntext", "|a|b|\n|-|-|\n|1|2|", "1) one\n2) two", "~~~js\ncode\n~~~"]) {
      expect(await richRoundTrips(md), md).toBe(false);
    }
  });

  it("`-` is the bullet (the product's convention); a `*` list is the accepted trade and opens in Write", async () => {
    expect(await richRoundTrips("- a\n  - b")).toBe(true);
    expect(await richRoundTrips("1. a\n2. b")).toBe(true);
    expect(await richRoundTrips("- [x] done\n- [ ] open")).toBe(true);
    expect(await richRoundTrips("* a\n* b")).toBe(false);
  });

  it("only CRLF -> LF and one trailing newline are forgiven", async () => {
    expect(await richRoundTrips("a\r\n\r\nb\r\n")).toBe(true);
    expect(await richRoundTrips("a\n\n\n\nb")).toBe(false);
    expect(normalizeMarkdown("a\r\nb\n")).toBe("a\nb");
  });

  it("the bracket rule: a `[` is escaped only where it could start a link, a reference or a definition", async () => {
    expect(await richSerialize("[stretch, post-demo] x")).toBe("[stretch, post-demo] x\n");
    // literal text that WOULD become a link or a reference when read back stays escaped, and reading it back changes nothing further
    for (const literal of ["\\[a\\](https://example.invalid)", "\\[c\\]\\[d\\]", "\\[x\\]: y"]) {
      const out = await richSerialize(literal);
      expect(out, literal).not.toMatch(/(^|[^\\])\[[^\]]*\]\(/);
      expect(await richSerialize(out), literal).toBe(out);
    }
    expect(await richRoundTrips("\\[a\\](https://example.invalid)")).toBe(false); // written differently, so it is not a safe round trip: it opens as plain markdown
  });
});

describe("RichEditor", () => {
  it("shows the document and never calls onChange just for opening it", async () => {
    const { onChange, view } = await mount("# Title\n\nHello **world**");
    expect(view.container.querySelector("h1")).toHaveTextContent("Title");
    expect(view.container.querySelector("strong")).toHaveTextContent("world");
    expect(view.container.querySelector('[role="textbox"]')).toHaveAttribute("aria-label", "Description");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("carries the id, and a click on the label that points at it puts the cursor in the editor", async () => {
    const label = document.createElement("label");
    label.htmlFor = "desc";
    label.textContent = "Description";
    document.body.append(label);
    const { view } = await mount("Hello", { id: "desc" });
    const box = view.container.querySelector('[role="textbox"]')!;
    expect(box).toHaveAttribute("id", "desc");
    expect(document.activeElement).not.toBe(box);
    label.click();
    expect(document.activeElement).toBe(box);
    label.remove();
  });

  it("emits the markdown of the document at once on every change (not debounced)", async () => {
    const { onChange, handle } = await mount("first\n\nsecond");
    const view = pm(handle());
    act(() => {
      view.dispatch(view.state.tr.insertText("X", 1));
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith("Xfirst\n\nsecond");
    expect(handle().markdown()).toBe("Xfirst\n\nsecond");
  });

  it("the toolbar commands format the selection", async () => {
    const { onChange, handle } = await mount("word");
    const view = pm(handle());
    const { TextSelection } = await import("@milkdown/kit/prose/state");
    act(() => {
      view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 1, 5)));
      handle().run("bold");
    });
    expect(onChange).toHaveBeenLastCalledWith("**word**");
    act(() => {
      handle().run("bullets");
    });
    expect(onChange).toHaveBeenLastCalledWith("- **word**");
  });

  it.each([
    ["the chosen words", "one chosen two", 5, 11, ["one chosen", " two"]],
    ["the whole text", "one two", 1, 8, ["one two"]],
    ["a choice over two paragraphs", "first\n\nsecond", 1, 14, ["first\n\nsecond"]],
    ["a choice that ends before the next paragraph's first letter", "first\n\nsecond", 1, 8, ["first", "second"]],
  ])("a table writes over nothing: it goes after %s", async (_what, md, from, to, around) => {
    const { onChange, handle } = await mount(md);
    const view = pm(handle());
    view.setProps({ handleScrollToSelection: () => true });
    const { TextSelection } = await import("@milkdown/kit/prose/state");
    act(() => {
      view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, from, to)));
      handle().run("table");
    });
    const written = onChange.mock.lastCall![0] as string;
    const [before, after] = written.split(/\n*(?:\|.*\|\n?)+\n*/);
    expect(written).toContain("| :- |");
    expect(before).toBe(around[0]);
    expect((after ?? "").replace("&#x20;", " ")).toBe(around[1] ?? "");
  });

  it.each([
    ["at the cursor in a cell", 1],
    ["with words of a cell chosen", 2],
  ])("a table asked for %s goes under the table, which stays whole", async (_what, length) => {
    const own = "| ab | cd |\n| -- | -- |\n| ef | gh |";
    const { onChange, handle } = await mount(own);
    const view = pm(handle());
    view.setProps({ handleScrollToSelection: () => true });
    const { TextSelection } = await import("@milkdown/kit/prose/state");
    let at = 0;
    view.state.doc.descendants((node, pos) => {
      if (node.text === "ef") at = pos;
    });
    act(() => {
      view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, at, at + (length === 1 ? 0 : length))));
      handle().run("table");
    });
    const written = onChange.mock.lastCall![0] as string;
    expect(written.startsWith(`${own}\n\n|`), written).toBe(true);
    expect(written.match(/\| :- \|/g), written).toHaveLength(1);
    const undo = new KeyboardEvent("keydown", { key: "z", ctrlKey: true });
    act(() => void view.someProp("handleKeyDown", (handle) => handle(view, undo)));
    expect(onChange).toHaveBeenLastCalledWith(own);
  });

  it.each(["quote", "table", "codeblock", "heading", "bullets"] as const)("one Undo takes back %s, and not the words typed just before it", async (tool) => {
    const { onChange, handle } = await mount("word");
    const view = pm(handle());
    view.setProps({ handleScrollToSelection: () => true });
    act(() => view.dispatch(view.state.tr.insertText("typed ", 1)));
    act(() => handle().run(tool));
    expect(onChange).not.toHaveBeenLastCalledWith("typed word");
    const undo = new KeyboardEvent("keydown", { key: "z", ctrlKey: true });
    act(() => void view.someProp("handleKeyDown", (handle) => handle(view, undo)));
    expect(onChange).toHaveBeenLastCalledWith("typed word");
  });

  it("a tool takes the words that are marked, also before the engine has heard of them", async () => {
    const { onChange, handle, view } = await mount("one two");
    pm(handle()).setProps({ handleScrollToSelection: () => true });
    const words = view.container.querySelector("p")!.firstChild!;
    act(() => {
      getSelection()!.setBaseAndExtent(words, 4, words, 7); // the browser says so a moment later
      handle().run("bold");
    });
    expect(onChange).toHaveBeenLastCalledWith("one **two**");
  });

  it("the quote command quotes the paragraph, and Ctrl+Z takes it back", async () => {
    const { onChange, handle } = await mount("word");
    const view = pm(handle());
    view.setProps({ handleScrollToSelection: () => true }); // both scroll to the cursor, and jsdom measures nothing
    act(() => handle().run("quote"));
    expect(onChange).toHaveBeenLastCalledWith("> word");
    const undo = new KeyboardEvent("keydown", { key: "z", ctrlKey: true });
    act(() => void view.someProp("handleKeyDown", (handle) => handle(view, undo)));
    expect(onChange).toHaveBeenLastCalledWith("word");
  });

  it("a value that did not come from the editor replaces the document without echoing it back", async () => {
    const { onChange, rerender, view } = await mount("one");
    rerender("# two");
    await waitFor(() => expect(view.container.querySelector("h1")).toHaveTextContent("two"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("after a value from outside there is nothing to undo or to do again: the old text may be another record's", async () => {
    const { onChange, handle, rerender } = await mount("alpha");
    const view = pm(handle());
    const { undoDepth, redoDepth, undo, closeHistory } = await import("@milkdown/kit/prose/history");
    act(() => view.dispatch(view.state.tr.insertText("one ", 1)));
    act(() => view.dispatch(closeHistory(view.state.tr).insertText("two ", 1)));
    act(() => void undo(view.state, view.dispatch));
    expect([undoDepth(view.state), redoDepth(view.state)]).toEqual([1, 1]);
    onChange.mockClear();
    rerender("bravo");
    expect([handle().markdown(), undoDepth(view.state), redoDepth(view.state)]).toEqual(["bravo", 0, 0]);
    expect(onChange).not.toHaveBeenCalled();
    // What is done now is undone as before.
    act(() => view.dispatch(view.state.tr.insertText("new ", 1)));
    act(() => void undo(view.state, view.dispatch));
    expect([handle().markdown(), undoDepth(view.state)]).toEqual(["bravo", 0]);
  });

  it("a value that moved on while the editor was being made can not be undone past", async () => {
    let handle: RichHandle | null = null;
    const props = (value: string) => ({ value, onChange: vi.fn(), "aria-label": "Description", onReady: (h: RichHandle | null) => void (handle = h) });
    const view = render(<RichEditor {...props("alpha")} />);
    expect(handle).toBeNull();
    view.rerender(<RichEditor {...props("bravo")} />);
    await waitFor(() => expect(handle).not.toBeNull());
    const { undoDepth } = await import("@milkdown/kit/prose/history");
    expect([handle!.markdown(), undoDepth(pm(handle!).state)]).toEqual(["bravo", 0]);
  });

  it("a value from outside is in place before the screen is drawn, so that no key can edit the old text for it", async () => {
    let handle: RichHandle | null = null;
    const seen: string[] = [];
    // Its layout effect runs after the editor's own and before anything is drawn.
    function Looks({ value }: { value: string }) {
      React.useLayoutEffect(() => {
        if (handle) seen.push(`${value}: ${handle.markdown()}`);
      }, [value]);
      return null;
    }
    const both = (value: string) => (
      <>
        <RichEditor value={value} onChange={() => {}} aria-label="Description" onReady={(h) => void (handle = h)} />
        <Looks value={value} />
      </>
    );
    const view = render(both("alpha"));
    await waitFor(() => expect(handle).not.toBeNull());
    view.rerender(both("bravo"));
    expect(seen).toEqual(["bravo: bravo"]);
  });

  it("an owner that answers late hands back older words, which are not put over the newer ones", async () => {
    const { onChange, handle, rerender } = await mount("");
    const view = pm(handle());
    act(() => view.dispatch(view.state.tr.insertText("a")));
    act(() => view.dispatch(view.state.tr.insertText("b")));
    act(() => view.dispatch(view.state.tr.insertText("c")));
    rerender("a");
    rerender("ab");
    expect(handle().markdown()).toBe("abc");
    rerender("abc");
    expect(onChange).toHaveBeenCalledTimes(3);
    // And a text that is not one of them still comes in, also one that was handed out and answered long ago.
    rerender("other");
    expect(handle().markdown()).toBe("other");
    rerender("a");
    expect(handle().markdown()).toBe("a");
  });

  it("a paste inserts the clipboard's text only: HTML is never turned into content", async () => {
    const { onChange, handle, view } = await mount("ab");
    const ed = view.container.querySelector('[role="textbox"]') as HTMLElement;
    const v = pm(handle());
    const { TextSelection } = await import("@milkdown/kit/prose/state");
    act(() => {
      v.dispatch(v.state.tr.setSelection(TextSelection.create(v.state.doc, 2, 2)));
    });
    act(() => {
      fireEvent.paste(ed, { clipboardData: { getData: (t: string) => (t === "text/plain" ? "PLAIN" : "<b>RICH</b><script>x</script>") } });
    });
    expect(onChange).toHaveBeenLastCalledWith("aPLAINb");
    expect(view.container.querySelector("script")).toBeNull();
    expect(view.container.querySelector("b")).toBeNull();
  });

  it("leaves Escape to what is around it, and the caller hears it", async () => {
    const onKeyDown = vi.fn();
    const { view } = await mount("x", { onKeyDown });
    // `true`: nothing stopped the key, so a popover around the editor closes on it.
    expect(fireEvent.keyDown(view.container.querySelector('[role="textbox"]')!, { key: "Escape", keyCode: 27 })).toBe(true);
    expect(onKeyDown).toHaveBeenCalled();
  });

  it("leaves an Escape that ends a word of an input method to the engine, which keeps it from what is around", async () => {
    const { view } = await mount("x");
    expect(fireEvent.keyDown(view.container.querySelector('[role="textbox"]')!, { key: "Escape", keyCode: 27, isComposing: true })).toBe(false);
  });

  it("a disabled editor is not editable", async () => {
    const { view } = await mount("x", { disabled: true });
    expect(view.container.querySelector('[role="textbox"]')).toHaveAttribute("contenteditable", "false");
  });

  it("passes keydown to the caller (Ctrl+Enter to send)", async () => {
    const onKeyDown = vi.fn();
    const { view } = await mount("x", { onKeyDown });
    fireEvent.keyDown(view.container.querySelector('[role="textbox"]')!, { key: "Enter", ctrlKey: true });
    expect(onKeyDown).toHaveBeenCalled();
  });
});


/* ---------- the unsafe-content table's link and image cases, through the rich editor ---------- */

/** Nothing the editor draws may be an image, a script, a frame or carry a script-bearing URL or an event handler (the reader's own rule, markdown.test.tsx). */
function expectInert(c: HTMLElement) {
  for (const sel of ["script", "iframe", "object", "embed", "svg", "style", "form", "link", "meta", "base"]) expect(c.querySelector(sel), sel).toBeNull();
  // An image the editor DREW would be an <img> with a src (ProseMirror's own separator <img> has none).
  expect(c.querySelector("img[src]"), "img[src]").toBeNull();
  for (const el of c.querySelectorAll("*")) {
    for (const attr of el.getAttributeNames()) expect(attr.startsWith("on"), `${el.tagName} ${attr}`).toBe(false);
    for (const attr of ["href", "src", "action", "formaction", "xlink:href"]) expect(/^\s*(javascript|data|vbscript):/i.test(el.getAttribute(attr) ?? ""), `${el.tagName} ${attr}`).toBe(false);
  }
}
const hrefsOf = (c: HTMLElement) => [...c.querySelectorAll("a")].map((a) => a.getAttribute("href") ?? "");

const IMAGE_CASES: Array<[string, string]> = [
  ["a markdown image", "![alt text](https://example.com/pixel.png)"],
  ["a markdown image with a javascript: url", "![x](javascript:window.__pwned=1)"],
  ["a reference-style image", "![x][r]\n\n[r]: https://example.com/p.png"],
];
const LINK_CASES: Array<[string, string]> = [
  ["javascript:", "[x](javascript:alert(1))"],
  ["mixed-case javascript:", "[x](JaVaScRiPt:alert(1))"],
  ["leading space javascript:", "[x]( javascript:alert(1))"],
  ["javascript: with an html-entity letter", "[x](&#106;avascript:alert(1))"],
  ["javascript: with an encoded newline", "[x](java&#10;script:alert(1))"],
  ["data:", "[x](data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==)"],
  ["vbscript:", "[x](vbscript:msgbox(1))"],
  ["file:", "[x](file:///etc/passwd)"],
  ["an autolink javascript:", "<javascript:alert(1)>"],
  ["a reference definition javascript:", "[x][r]\n\n[r]: javascript:alert(1)"],
  ["a protocol-relative link", "[x](//evil.example/x)"],
  ["a backslash protocol-relative link", "[x](\\\\evil.example/x)"],
  ["tel: (the reader drops it too)", "[x](tel:+10000000)"],
  ["ftp:", "[x](ftp://example.com/f)"],
];

describe("RichEditor · images are not held", () => {
  it.each(IMAGE_CASES)("opening %s draws no image, keeps its words, and the document does not come back unchanged (so it opens in Write)", async (_name, md) => {
    const { view, handle } = await mount(md);
    expectInert(view.container);
    expect(view.container.querySelector("img[src]")).toBeNull();
    expect(handle().markdown()).not.toMatch(/(^|[^\\])!\[/); // no image syntax is written back
    expect(await richRoundTrips(md)).toBe(false);
  });

  it.each(IMAGE_CASES)("a parse that met %s does not leave the next parse failing (Milkdown keeps its parser state between calls)", async (_name, md) => {
    await richRoundTrips(md);
    expect(await richRoundTrips("plain text")).toBe(true);
    expect(await richSerialize("# Title\n\n- a")).toBe("# Title\n\n- a\n");
  });

  it.each(IMAGE_CASES)("pasting %s inserts it as text, never an image", async (_name, md) => {
    const { view, handle, onChange } = await mount("ab");
    const ed = view.container.querySelector('[role="textbox"]') as HTMLElement;
    act(() => {
      fireEvent.paste(ed, { clipboardData: { getData: (t: string) => (t === "text/plain" ? `before\n\n${md}` : "") } });
    });
    expectInert(view.container);
    expect(onChange).toHaveBeenCalled();
    expect(handle().markdown()).not.toMatch(/(^|[^\\])!\[/);
  });

  it("the schema has no image node and no image commands", async () => {
    const { handle } = await mount("x");
    const schema = pm(handle()).state.schema;
    expect(schema.nodes.image).toBeUndefined();
    expect(schema.marks.link).toBeDefined();
  });
});

describe("RichEditor · a link is held only with a URL the reader keeps", () => {
  it.each(LINK_CASES)("opening %s: the text stays, no link is made, nothing unsafe is drawn or written back", async (_name, md) => {
    const { view, handle } = await mount(md);
    expectInert(view.container);
    expect(hrefsOf(view.container).filter((h) => h !== "" && !h.startsWith("#"))).toEqual([]);
    expect(handle().markdown()).not.toMatch(/\]\((javascript|data|vbscript|file|tel|\/)/i);
  });

  it.each(LINK_CASES)("pasting %s makes no link", async (_name, md) => {
    const { view, handle } = await mount("ab");
    const ed = view.container.querySelector('[role="textbox"]') as HTMLElement;
    act(() => {
      fireEvent.paste(ed, { clipboardData: { getData: (t: string) => (t === "text/plain" ? `line\n\n${md}` : "") } });
    });
    expectInert(view.container);
    expect(hrefsOf(view.container).filter((h) => h !== "" && !h.startsWith("#"))).toEqual([]);
    expect(handle().markdown()).not.toMatch(/\]\((javascript|data|vbscript|file|tel|\/)/i);
  });

  it("a link with an allowed URL, or a relative one, is kept and written back exactly (ten of the 74 real descriptions link to repository files)", async () => {
    for (const md of ["[docs](https://example.com/a?b=1)", "[mail](mailto:a@example.com)", "[top](#top)", "[spec](docs/design/timeline-v3-spec.md)", "[x](/settings)"]) {
      expect(await richRoundTrips(md), md).toBe(true);
      const { view } = await mount(md);
      expect(hrefsOf(view.container)).toEqual([md.match(/\((.*)\)/)![1]]);
      cleanup();
    }
  });

  it("an <a href=javascript:> that arrives as HTML (parseDOM) is not made into a link either", async () => {
    const { handle } = await mount("x");
    const view = pm(handle());
    const { DOMParser: PMParser } = await import("@milkdown/kit/prose/model");
    const dom = document.createElement("div");
    dom.innerHTML = '<p><a href="javascript:alert(1)">bad</a> <a href="https://example.com">good</a></p>';
    const doc = PMParser.fromSchema(view.state.schema).parse(dom);
    const hrefs: string[] = [];
    doc.descendants((n) => {
      for (const m of n.marks) if (m.type.name === "link") hrefs.push(m.attrs.href);
    });
    expect(hrefs).toEqual(["https://example.com"]);
  });

  it("a link mark made some other way (a command) is drawn and written with the safe URL only", async () => {
    const { handle, view } = await mount("word");
    const v = pm(handle());
    const { TextSelection } = await import("@milkdown/kit/prose/state");
    act(() => {
      const type = v.state.schema.marks.link!;
      v.dispatch(v.state.tr.setSelection(TextSelection.create(v.state.doc, 1, 5)).addMark(1, 5, type.create({ href: "javascript:alert(1)" })));
    });
    expect(hrefsOf(view.container).filter((h) => h !== "")).toEqual([]);
    expect(handle().markdown()).not.toMatch(/javascript/i);
  });
});

describe("the task list, which the engine has no command for", () => {
  it.each([
    ["a paragraph", "word", "- [ ] word"],
    ["an item of a list", "- word", "- [ ] word"],
    ["an item of a numbered list", "1. word", "1. [ ] word"],
    ["a task that is done", "- [x] word", "- [x] word"],
  ])("from %s", async (_from, start, end) => {
    const { handle, onChange } = await mount(start);
    pm(handle()).setProps({ handleScrollToSelection: () => true });
    act(() => handle().run("tasks"));
    expect(handle().markdown()).toBe(end);
    if (start !== end) expect(onChange).toHaveBeenLastCalledWith(end);
    else expect(onChange).not.toHaveBeenCalled();
  });

  it("from the second item of a list, which stays one list", async () => {
    const { handle } = await mount("- one\n- two");
    const view = pm(handle());
    view.setProps({ handleScrollToSelection: () => true });
    const { TextSelection } = await import("@milkdown/kit/prose/state");
    act(() => view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, 11)))); // in "two"
    act(() => handle().run("tasks"));
    expect(handle().markdown()).toBe("- one\n- [ ] two");
  });
});

describe("RichEditor · reads as it edits", () => {
  const cursorAt = async (live: ReturnType<typeof pm>, at: number) => {
    const { TextSelection } = await import("@milkdown/kit/prose/state");
    act(() => live.dispatch(live.state.tr.setSelection(TextSelection.create(live.state.doc, at))));
  };

  it("draws a single line break as one, and writes it back as it was", async () => {
    const md = "one\ntwo **bo\nld**\n\n- item\n  goes on\n\n> quote\n> line";
    const { view, handle, onChange } = await mount(md);
    expect(view.container.querySelectorAll('br[data-is-inline="true"]')).toHaveLength(4);
    expect(handle().markdown()).toBe(md);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("draws a single break in a heading as the space that Markdown draws, also when a tool makes the heading", async () => {
    const { view, handle, onChange } = await mount("a\nb");
    expect(view.container.querySelector("p br[data-is-inline]")).not.toBeNull();
    for (const P of [Range.prototype, Text.prototype] as any[]) Object.assign(P, { getClientRects: () => [new DOMRect()], getBoundingClientRect: () => new DOMRect() }); // jsdom lays nothing out
    act(() => handle().run("heading"));
    expect(view.container.querySelector("h2")!.textContent).toBe("a b");
    expect(view.container.querySelector("h2 br")).toBeNull();
    expect(onChange).toHaveBeenLastCalledWith("a\nb\n-");
    // And back: a paragraph again, with its line again.
    const live = pm(handle());
    act(() => live.dispatch(live.state.tr.setBlockType(1, 2, live.state.schema.nodes.paragraph!)));
    expect(view.container.querySelector("p br[data-is-inline]")).not.toBeNull();
  });

  it("reads its own drawn break back as a single one, and a `<br>` of another kind as a hard break", async () => {
    const { handle } = await mount("one");
    const { DOMParser: PMParser } = await import("@milkdown/kit/prose/model");
    const read = (html: string) => {
      const box = document.createElement("div");
      box.innerHTML = html;
      const found: boolean[] = [];
      PMParser.fromSchema(pm(handle()).state.schema).parse(box).descendants((node) => void (node.type.name === "hardbreak" && found.push(node.attrs.isInline)));
      return found;
    };
    expect(read('<p>a<br data-type="hardbreak" data-is-inline="true">b</p>')).toEqual([true]);
    expect(read("<p>a<br>b</p>")).toEqual([false]);
    expect(read('<p>a<span data-type="hardbreak"> </span>b</p>')).toEqual([true]);
  });

  it("writes an empty line made before a single break as two breaks, and not as a backslash and a new paragraph", async () => {
    const { handle, onChange } = await mount("one\ntwo");
    const live = pm(handle());
    act(() => live.dispatch(live.state.tr.insert(4, live.state.schema.nodes.hardbreak!.create())));
    expect(onChange).toHaveBeenLastCalledWith("one\\\n\\\ntwo");
    expect(await richRoundTrips("one\\\n\\\ntwo")).toBe(true);
  });

  it("a single break at the edge of words made bold stays outside them, and one inside them stays in", async () => {
    const { handle, onChange } = await mount("one\ntwo\nthree");
    const live = pm(handle());
    const bold = (from: number, to: number) => act(() => live.dispatch(live.state.tr.addMark(from, to, live.state.schema.marks.strong!.create())));
    bold(1, 5); // "one" and the break behind it
    expect(onChange).toHaveBeenLastCalledWith("**one**\ntwo\nthree");
    bold(4, 8); // the break before "two", which is now inside
    expect(onChange).toHaveBeenLastCalledWith("**one\ntwo**\nthree");
  });

  it("a paragraph that is parted at a single break keeps no empty line, and the change is told once", async () => {
    const { handle, onChange, view } = await mount("one\ntwo");
    const { TextSelection } = await import("@milkdown/kit/prose/state");
    const { undo } = await import("@milkdown/kit/prose/history");
    const live = pm(handle());
    act(() => live.dispatch(live.state.tr.setSelection(TextSelection.create(live.state.doc, 5)).split(5)));
    expect(onChange.mock.calls).toEqual([["one\n\ntwo"]]);
    expect(view.container.querySelector("br[data-is-inline]")).toBeNull();
    act(() => void undo(live.state, live.dispatch.bind(live)));
    expect(handle().markdown()).toBe("one\ntwo");
  });

  it("Enter at the end of a line that a single break ends is written at once as two paragraphs, told once and undone once", async () => {
    const { handle, onChange, view } = await mount("one\ntwo");
    const live = pm(handle());
    await cursorAt(live, 4);
    fireEvent.keyDown(live.dom, { key: "Enter", keyCode: 13 });
    expect(onChange.mock.calls).toEqual([["one\n\ntwo"]]);
    expect(view.container.querySelector("br[data-is-inline]")).not.toBeNull(); // the empty line to write on
    act(() => live.dispatch(live.state.tr.insertText("x")));
    expect(handle().markdown()).toBe("one\n\nx\ntwo");
    const { undo } = await import("@milkdown/kit/prose/history");
    act(() => void undo(live.state, live.dispatch.bind(live)));
    expect(handle().markdown()).toBe("one\ntwo");
  });

  it("two first lines emptied in one step are never written as a new line at the start", async () => {
    const { handle, onChange } = await mount("aa\nbb\ncc");
    const live = pm(handle());
    await cursorAt(live, 1);
    act(() => live.dispatch(live.state.tr.delete(1, 3).delete(2, 4)));
    expect(onChange.mock.calls).toEqual([["cc"]]);
  });

  it("two lines emptied in the middle are written as one empty line, not as two", async () => {
    const { handle } = await mount("a\nb\nc\nd");
    const live = pm(handle());
    act(() => live.dispatch(live.state.tr.delete(3, 4).delete(4, 5)));
    expect(handle().markdown()).toBe("a\n\nd");
  });

  it("the first of two lines, emptied to be written anew, stays with the cursor on it", async () => {
    const { handle, onChange, view } = await mount("one\ntwo");
    const live = pm(handle());
    await cursorAt(live, 1);
    act(() => live.dispatch(live.state.tr.delete(1, 4)));
    expect(onChange).toHaveBeenLastCalledWith("two");
    expect(view.container.querySelector("br[data-is-inline]")).not.toBeNull();
    expect(live.state.selection.from).toBe(1);
    act(() => live.dispatch(live.state.tr.insertText("new")));
    expect(onChange).toHaveBeenLastCalledWith("new\ntwo");
  });

  it("Undo gives back a line that was emptied, after its empty line was taken away by a later step", async () => {
    const { handle } = await mount("one\nb\n\nz");
    const { undo } = await import("@milkdown/kit/prose/history");
    const live = pm(handle());
    await cursorAt(live, 6);
    act(() => live.dispatch(live.state.tr.delete(5, 6)));
    await cursorAt(live, live.state.doc.content.size - 1);
    await new Promise((done) => setTimeout(done, 600)); // a step of its own in the history
    act(() => live.dispatch(live.state.tr.insertText("Q")));
    act(() => void undo(live.state, live.dispatch.bind(live)));
    act(() => void undo(live.state, live.dispatch.bind(live)));
    expect(handle().markdown()).toBe("one\nb\n\nz");
  });

  it("a text with a break at the edge of a link's words opens as Markdown, for the editor would move that break", async () => {
    for (const md of ["[a\n](https://e.x) b", "[\na](https://e.x) b"]) expect(await richRoundTrips(md), md).toBe(false);
    expect(await richRoundTrips("[a\nb](https://e.x)\nc")).toBe(true);
  });

  it("a value from outside is shown as it is said, with a break at the edge of a link too", async () => {
    const { handle, rerender, view } = await mount("first");
    rerender("[a\n](https://e.x) b");
    await waitFor(() => expect(view.container.textContent).toContain("b"));
    expect(view.container.querySelector("a br[data-is-inline]")).not.toBeNull();
  });

  it("an emptied line stays while the cursor is on it", async () => {
    const { handle, view } = await mount("one\nb");
    const { TextSelection } = await import("@milkdown/kit/prose/state");
    const live = pm(handle());
    act(() => live.dispatch(live.state.tr.setSelection(TextSelection.create(live.state.doc, 6))));
    act(() => live.dispatch(live.state.tr.delete(5, 6)));
    expect(view.container.querySelector("br[data-is-inline]")).not.toBeNull();
    act(() => live.dispatch(live.state.tr.insertText("c")));
    expect(handle().markdown()).toBe("one\nc");
  });

  it("draws a box for each task and none for another item, and a press on it ticks it", async () => {
    const { view, onChange } = await mount("- [x] a\n- [ ] b\n- c");
    const boxes = () => [...view.container.querySelectorAll<HTMLElement>('[role="checkbox"]')];
    expect(boxes().map((box) => [box.getAttribute("aria-checked"), box.getAttribute("aria-label"), box.querySelector("input")!.checked])).toEqual([["true", "done", true], ["false", "done", false]]);
    act(() => void fireEvent.click(boxes()[1]!));
    expect(onChange).toHaveBeenLastCalledWith("- [x] a\n- [x] b\n- c");
    act(() => void fireEvent.keyDown(boxes()[0]!, { key: "Enter" }));
    expect(onChange).toHaveBeenLastCalledWith("- [ ] a\n- [x] b\n- c");
    act(() => void fireEvent.keyDown(boxes()[0]!, { key: " ", repeat: true }));
    act(() => void fireEvent.keyDown(boxes()[0]!, { key: "a" }));
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("a tick is a step of Undo of its own, apart from what is typed just before and just after in the same task", async () => {
    const { view, handle } = await mount("- [ ] a");
    const { undo } = await import("@milkdown/kit/prose/history");
    const live = pm(handle());
    const type = (letters: string) => act(() => live.dispatch(live.state.tr.insertText(letters, 3)));
    const back = () => act(() => void undo(live.state, live.dispatch.bind(live)));
    const box = () => view.container.querySelector<HTMLElement>('[role="checkbox"]')!;
    type("x");
    act(() => void fireEvent.click(box()));
    type("y");
    back();
    expect(handle().markdown()).toBe("- [x] xa");
    back();
    expect(handle().markdown()).toBe("- [ ] xa");
    back();
    expect(handle().markdown()).toBe("- [ ] a");
  });

  it("a press on a box takes neither the focus nor the cursor from the text", async () => {
    const { view } = await mount("- [ ] a");
    expect(fireEvent.mouseDown(view.container.querySelector('[role="checkbox"]')!)).toBe(false); // the browser's own answer is stopped
  });

  it("a box looks as one that can be ticked, and the drawn one is never met by itself", async () => {
    const { view } = await mount("- [x] a");
    const drawn = view.container.querySelector("input")!;
    expect(drawn).toBeEnabled();
    expect(drawn).toHaveAttribute("inert");
  });

  it("a box of a disabled editor says so and ticks nothing", async () => {
    const { view, onChange } = await mount("- [ ] a", { disabled: true });
    const box = view.container.querySelector<HTMLElement>('[role="checkbox"]')!;
    expect(box).toHaveAttribute("aria-disabled", "true");
    act(() => void fireEvent.click(box));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("ticks with Ctrl and Cmd with Shift and Enter in a task only, and leaves every other key", async () => {
    const onKeyDown = vi.fn();
    const { handle, onChange, view } = await mount("- [ ] a\n\nplain", { onKeyDown });
    const { TextSelection } = await import("@milkdown/kit/prose/state");
    const live = pm(handle());
    const press = (more: KeyboardEventInit) => act(() => void fireEvent.keyDown(live.dom, { key: "Enter", ctrlKey: true, shiftKey: true, ...more }));
    act(() => live.dispatch(live.state.tr.setSelection(TextSelection.create(live.state.doc, 3))));
    for (const other of [{ shiftKey: false }, { altKey: true }, { isComposing: true }, { key: "q" }]) press(other);
    expect(onChange).not.toHaveBeenCalledWith("- [x] a\n\nplain");
    onKeyDown.mockClear();
    press({});
    expect(onChange).toHaveBeenLastCalledWith("- [x] a\n\nplain");
    expect(onKeyDown).not.toHaveBeenCalled(); // used, so the app does not get it
    press({ ctrlKey: false, metaKey: true, repeat: true });
    expect(view.container.querySelector('[role="checkbox"]')).toHaveAttribute("aria-checked", "true");
    act(() => live.dispatch(live.state.tr.setSelection(TextSelection.atEnd(live.state.doc))));
    onKeyDown.mockClear();
    press({});
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });

  it("gives a numbered list room for a number of three digits, and follows its items", async () => {
    const { view, handle } = await mount("99. a");
    const list = () => view.container.querySelector("ol")!;
    expect(list().style.paddingInlineStart).toBe("");
    const live = pm(handle());
    act(() => live.dispatch(live.state.tr.insert(live.state.doc.content.size - 1, live.state.schema.nodes.list_item!.createAndFill()!)));
    expect(list().style.paddingInlineStart).toBe("calc(3ch + 0.8em)");
  });
});
