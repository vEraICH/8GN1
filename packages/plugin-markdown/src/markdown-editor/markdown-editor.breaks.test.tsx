import { act, cleanup, render, waitFor } from "@testing-library/react";
import { editorViewCtx, parserCtx } from "@milkdown/kit/core";
import { closeHistory, redo, undo } from "@milkdown/kit/prose/history";
import { TextSelection } from "@milkdown/kit/prose/state";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { loadEngineFirst } from "../../test/load-engine";
import { Markdown } from "../markdown/markdown";
import RichEditor, { richProfileFor, type RichHandle } from "./markdown-editor.rich";

loadEngineFirst();
// jsdom lays nothing out, and a key that moves the cursor asks where it is.
beforeAll(() => {
  for (const P of [Range.prototype, Text.prototype]) Object.assign(P, { getClientRects: () => [new DOMRect()], getBoundingClientRect: () => new DOMRect() });
});
afterEach(cleanup);

async function mount(value: string) {
  const onChange = vi.fn();
  let handle: RichHandle | null = null;
  render(<RichEditor value={value} onChange={onChange} aria-label="x" onReady={(h) => (handle = h)} />);
  await waitFor(() => expect(handle).not.toBeNull());
  return { onChange, handle: handle! as RichHandle, view: (handle! as RichHandle).editor.action((ctx) => ctx.get(editorViewCtx)) };
}
type View = Awaited<ReturnType<typeof mount>>["view"];

/** A key as the editor gets it. What it leaves to the browser (a letter, a space, and the taking away of one letter or break) is done as the browser does. */
function press(view: View, key: string, shiftKey = false) {
  const event = new KeyboardEvent("keydown", { key, shiftKey, cancelable: true, keyCode: { Enter: 13, Backspace: 8, Delete: 46 }[key] });
  if (view.someProp("handleKeyDown", (f) => f(view, event))) return;
  const { from, to } = view.state.selection;
  if (["x", "k", " ", "\t"].includes(key)) view.dispatch(view.state.tr.insertText(key));
  else if (from !== to) view.dispatch(view.state.tr.deleteSelection());
  else if (key === "Backspace" && view.state.selection.$from.parentOffset > 0) view.dispatch(view.state.tr.delete(from - 1, from));
  else if (key === "Delete" && view.state.selection.$from.parentOffset < view.state.selection.$from.parent.content.size) view.dispatch(view.state.tr.delete(from, from + 1));
}
const at = (view: View, from: number, to = from) => act(() => view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, from, to))));

const TEXTS = [
  "one\ntwo",
  "one\ntwo\nthree",
  "a\nb\nc\n\nz",
  "**one**\ntwo",
  "**one\ntwo** three",
  "[one](https://e.x)\ntwo",
  "one\\\ntwo\nthree",
  "- a\n  b\n- c",
  "> a\n> b",
  "# h\n\nab\ncd",
  // Spaces and tabs that an edit can leave at the end of a line (#766), and the ones that are written and stay.
  "one two\nthree four",
  "# h i\n\n- j k\n\n> l m",
  "**one** two\nthree",
  "`a `\n`b `",
  "| ab | cd |\n| -- | -- |\n| e  | f  |",
  // A line that is split before bold words, a link or code, and what then stands at its start (#770).
  "a b **c** d",
  "- a [b](https://e.x) c",
  "a `b`\nc d *e*",
];
const KEYS: [string, boolean?][] = [["x"], [" "], ["Enter"], ["Enter", true], ["Backspace"], ["Delete"]];

describe("RichEditor · single breaks under a key", () => {
  it.each(TEXTS)("after any one key in %j the value opens again, and Undo gives the text back", async (text) => {
    const { view, handle, onChange } = await mount(text);
    const first = view.state.doc;
    const places: number[] = [];
    first.descendants((block, pos) => {
      if (!block.isTextblock) return;
      for (let i = 0; i <= block.content.size; i++) places.push(pos + 1 + i);
    });
    const faults: string[] = [];
    for (const place of places) {
      for (const [key, shift] of KEYS) {
        at(view, place);
        onChange.mockClear();
        act(() => press(view, key, shift));
        const name = `${shift ? "Shift+" : ""}${key} at ${place}`;
        if (view.state.doc.eq(first)) continue; // nothing to take away
        const md = handle.markdown();
        if (onChange.mock.calls.length > 1) faults.push(`${name}: told twice`);
        if (onChange.mock.calls.some(([v]) => v === text)) faults.push(`${name}: told of the text that was there`);
        if (onChange.mock.calls.some(([v]) => v.startsWith("\n"))) faults.push(`${name}: begins with a new line`);
        if ((await richProfileFor(md)) === null) faults.push(`${name}: ${JSON.stringify(md)} does not open again`);
        act(() => void undo(view.state, view.dispatch));
        if (handle.markdown() !== text) faults.push(`${name}: Undo gives ${JSON.stringify(handle.markdown())}`);
      }
    }
    expect(faults).toEqual([]);
  }, 60000);
});

/** The place behind `words`, where they stand first. */
function behind(view: View, words: string) {
  let found = -1;
  view.state.doc.descendants((node, pos) => {
    const i = node.isText ? node.text!.indexOf(words) : -1;
    if (found < 0 && i >= 0) found = pos + i + words.length;
  });
  expect(found).toBeGreaterThan(0);
  return found;
}
const type = (view: View, keys: string[]) => keys.forEach((key) => act(() => press(view, key)));

describe("RichEditor · spaces at the end of a line (#766)", () => {
  // The text, the words the cursor stands behind, and what is written after two spaces and Enter there.
  it.each([
    ["one\n\ntwo", "one", "one\n\n<br />\n\ntwo"],
    ["one\n\ntwo", "two", "one\n\ntwo"],
    ["one\ntwo", "one", "one\n\ntwo"],
    ["- a\n- b", "a", "- a\n- <br />\n- b"],
    ["- [ ] a", "a", "- [ ] a\n- [ ] <br />"],
    ["# Head\n\nx", "Head", "# Head\n\n<br />\n\nx"],
    ["> q", "q", "> q\n>\n> <br />"],
    ["a **b**", "b", "a **b**"],
    ["a [b](https://e.x)", "b", "a [b](https://e.x)"],
    ["a `b`", "b", "a `b`"],
  ])("in %j behind %j, what is written opens again, and a space alone is not told", async (text, words, after) => {
    const { view, handle, onChange } = await mount(text);
    at(view, behind(view, words));
    const box = () => view.state.doc.textContent.length;
    const before = box();
    type(view, [" ", " "]);
    expect(box()).toBe(before + 2); // they stay under the cursor
    expect(onChange).not.toHaveBeenCalled();
    expect(handle.markdown()).toBe(text);
    type(view, ["Enter"]);
    expect(handle.markdown()).toBe(after);
    expect(await richProfileFor(handle.markdown())).not.toBeNull();
  });

  it("writes the spaces that stand in code, in a code block and in inline code", async () => {
    for (const [text, words, written] of [["```\nab\n```", "ab", "```\nab  \n```"], ["a `bc` d", "b", "a `b  c` d"]] as const) {
      const { view, handle } = await mount(text);
      at(view, behind(view, words));
      type(view, [" ", " "]);
      expect(handle.markdown()).toBe(written);
      expect(await richProfileFor(written)).not.toBeNull();
      cleanup();
    }
    expect(await richProfileFor("a `b ` \\\nc")).not.toBeNull();
  });

  it("keeps the space under the cursor, so that the next word comes after it", async () => {
    const { view, onChange } = await mount("one");
    at(view, behind(view, "one"));
    type(view, [" "]);
    act(() => view.dispatch(view.state.tr.insertText("two")));
    expect(onChange.mock.calls).toEqual([["one two"]]);
  });

  it("writes none of the tabs, and none of the spaces across the end of bold words", async () => {
    const { view, handle } = await mount("a **b**");
    at(view, behind(view, "b"));
    act(() => view.dispatch(view.state.tr.insertText("\t ")));
    act(() => view.dispatch(view.state.tr.removeStoredMark(view.state.schema.marks.strong!).insertText(" \t")));
    expect(view.state.doc.firstChild!.childCount).toBe(3);
    expect(handle.markdown()).toBe("a **b**");
    expect(await richProfileFor(handle.markdown())).not.toBeNull();
  });

  it("writes no space before a break made with Shift and Enter that nothing stands behind yet", async () => {
    const { view, handle } = await mount("ab");
    at(view, behind(view, "ab"));
    type(view, [" "]);
    act(() => press(view, "Enter", true));
    expect(handle.markdown()).toBe("ab");
  });

  it("takes one Undo for the spaces and the Enter behind them", async () => {
    const { view, handle } = await mount("one\n\ntwo");
    at(view, behind(view, "one"));
    type(view, [" ", "Enter"]);
    act(() => void undo(view.state, view.dispatch));
    expect(handle.markdown()).toBe("one\n\ntwo");
  });

  it("writes no space at the end of a cell, a heading or a task, and none on a line of its own", async () => {
    for (const [text, words] of [["| a | b |\n| - | - |\n| c | d |", "a"], ["# h", "h"], ["- [ ] a", "a"]] as const) {
      const { view, handle } = await mount(text);
      at(view, behind(view, words));
      type(view, [" ", " ", " "]);
      expect(handle.markdown()).toBe(text);
      cleanup();
    }
    const { view, handle } = await mount("a");
    at(view, behind(view, "a"));
    type(view, ["Enter", " ", " ", "Enter", "x"]);
    expect(handle.markdown()).toBe("a\n\n<br />\n\nx");
    expect(await richProfileFor(handle.markdown())).not.toBeNull();
  });

  // Decided with #766: a text from elsewhere that holds such a space is not opened in Rich, where the first edit would take it out.
  it.each(["one \n\ntwo", "one\n\ntwo ", "one \ntwo", "- a \n- b", "# Head \n\nx", "one  \ntwo"])("leaves %j to Markdown mode", async (text) => {
    expect(await richProfileFor(text)).toBeNull();
  });
});

describe("RichEditor · Shift and Enter in a paragraph that ends with a break (#763)", () => {
  const letters = (view: View) => view.state.doc.textContent.replaceAll("\n", "");
  it.each(["abcd", "- abcd", "> abcd", "# abcd", "**abcd**", "abcd\nefgh"])("takes no letter at any place of %j, and one Undo takes it back", async (text) => {
    const { view, handle } = await mount(text);
    // A break at the end of the first block, as Shift and Enter there leaves it.
    const end = view.state.doc.resolve(behind(view, "d")).end();
    at(view, text.includes("\n") ? behind(view, "h") : end);
    act(() => press(view, "Enter", true));
    const first = view.state.doc;
    const all = letters(view);
    const places: number[] = [];
    first.descendants((block, pos) => {
      if (block.isTextblock && block.content.size) for (let i = 0; i <= block.content.size; i++) places.push(pos + 1 + i);
    });
    const written = handle.markdown();
    for (const place of places) {
      act(() => view.dispatch(closeHistory(view.state.tr)));
      at(view, place);
      act(() => press(view, "Enter", true));
      if (view.state.doc.eq(first)) continue;
      expect(letters(view), `at ${place}`).toBe(all);
      expect(await richProfileFor(handle.markdown()), `at ${place}: ${JSON.stringify(handle.markdown())}`).not.toBeNull();
      act(() => void undo(view.state, view.dispatch));
      expect(handle.markdown(), `Undo at ${place}`).toBe(written);
    }
  });

  it("leaves Ctrl, Shift and Enter to the task, also where the line ends with a break", async () => {
    const { view, handle } = await mount("- [ ] ab");
    at(view, behind(view, "ab"));
    act(() => press(view, "Enter", true));
    at(view, behind(view, "a"));
    const event = new KeyboardEvent("keydown", { key: "Enter", ctrlKey: true, shiftKey: true, keyCode: 13, cancelable: true });
    act(() => void view.someProp("handleKeyDown", (f) => f(view, event)));
    expect(handle.markdown()).toBe("- [x] ab");
  });
});

/** The signs that are read, block by block, each with its bold and italics. A space shows none, and one that ends a line
 *  is not written. */
function reads(doc: View["state"]["doc"]) {
  const out: string[] = [];
  doc.descendants((block) => {
    if (!block.isTextblock) return true;
    let line = "";
    block.forEach((node) => {
      if (!node.isText) line += node.type.name === "hardbreak" ? "\n" : `<${node.type.name}>`;
      else for (const sign of node.text!) line += /\s/.test(sign) ? sign : `${sign}${node.marks.filter((mark) => !isAnAddress(mark)).map((mark) => mark.type.name[0]).sort().join("")}.`;
    });
    // A single break at an edge is not written, and two side by side part two paragraphs.
    for (const part of line.replace(/[ \t]+$/gm, "").replace(/^\n+|\n+$/g, "").split(/\n\n+/)) if (part && !part.startsWith("<html")) out.push(`${block.type.name} ${part}`);
    return false;
  });
  return out;
}

/** An address is a link in what is read whether it is written as one or not (#777): the random test asks for that apart. */
const isAnAddress = (mark: { type: { name: string }; attrs: Record<string, unknown> }) => mark.type.name === "link" && mark.attrs.href !== "https://e.x";

const parser = (handle: RichHandle) => handle.editor.action((ctx) => ctx.get(parserCtx));

/** What is written opens in Rich again, and reads as what stands in the box. */
async function opensAsItStands(view: View, handle: RichHandle, name = "") {
  const written = handle.markdown();
  expect(await richProfileFor(written), `${name} ${JSON.stringify(written)}`).not.toBeNull();
  expect(reads(parser(handle)(written)), `${name} ${JSON.stringify(written)}`).toEqual(reads(view.state.doc));
  return written;
}

const LINES = [
  ["a paragraph", (words: string) => words],
  ["an item", (words: string) => `- ${words}`],
  ["a nested item", (words: string) => `- a\n  - ${words}`],
  ["a task", (words: string) => `- [ ] ${words}`],
  ["a quote", (words: string) => `> ${words}`],
  ["a heading", (words: string) => `# ${words}`],
  ["a table's cell", (words: string) => `| a |\n| - |\n| ${words} |`],
  ["the line behind a single break", (words: string) => `a\n${words}`],
  ["the line behind a hard break", (words: string) => `a\\\n${words}`],
] as const;
const FIRST = ["kk", "**kk** m", "*kk* m", "~~kk~~ m", "[kk](https://e.x) m", "`kk` m", "kk **m**"];

describe("RichEditor · spaces at the start of a line (#770)", () => {
  it.each(LINES)("at the start of %s, every kind of space opens again before every kind of word", async (_kind, line) => {
    for (const words of FIRST) {
      const { view, handle } = await mount(line(words));
      const place = behind(view, "kk") - 2;
      for (const spaces of [" ", "  ", "    ", "\t", " \t", "\u00a0", "\u3000"]) {
        at(view, place);
        act(() => view.dispatch(view.state.tr.insertText(spaces)));
        await opensAsItStands(view, handle, `${JSON.stringify(spaces)} in ${JSON.stringify(line(words))}:`);
        act(() => view.dispatch(view.state.tr.delete(place, place + spaces.length)));
      }
      cleanup();
    }
  });

  it.each([
    ["I like this **very** much", "I", "I\n\n&#x20;like this **very** much"],
    ["- I like this **very** much", "I", "- I\n- &#x20;like this **very** much"],
    ["a [b](https://e.x) c", "a", "a\n\n&#x20;[b](https://e.x) c"],
    ["a `b` c", "a", "a\n\n&#x20;`b` c"],
  ])("Enter in %j behind %j writes the space so that it is read, and Undo gives the text back", async (text, words, after) => {
    const { view, handle, onChange } = await mount(text);
    at(view, behind(view, words));
    type(view, ["Enter"]);
    expect(onChange.mock.calls).toEqual([[after]]);
    await opensAsItStands(view, handle);
    // `Markdown` reads the same words, and not the letters of the sign.
    const read = render(<Markdown>{after}</Markdown>).container.textContent!;
    expect(read).toMatch(/ [bl]/); // the space is there, before `like`, `b`
    expect(read).not.toContain("&#");
    act(() => void undo(view.state, view.dispatch));
    expect(handle.markdown()).toBe(text);
    act(() => void redo(view.state, view.dispatch));
    expect(handle.markdown()).toBe(after);
  });

  it("writes it at the start of a table's cell, also when its first word is deleted", async () => {
    const { view, handle } = await mount("| aa **b** | c |\n| -------- | - |\n| d        | e |");
    const end = behind(view, "aa");
    act(() => view.dispatch(view.state.tr.delete(end - 2, end)));
    expect(handle.markdown()).toContain("| &#x20;**b** |");
    await opensAsItStands(view, handle);
  });

  it("writes nothing for a cell of only spaces, and no space at a cell's end", async () => {
    const { view, handle } = await mount("| aa | c |\n| -- | - |\n| d  | e |");
    const end = behind(view, "aa");
    act(() => view.dispatch(view.state.tr.insertText("   ", end - 2, end)));
    expect(handle.markdown()).toBe("|   | c |\n| - | - |\n| d | e |");
    await opensAsItStands(view, handle);
  });

  it("keeps letters that name a sign as letters, also before bold words", async () => {
    for (const words of ["&#x20;", "&#9;", "&amp;", "&nbsp;"]) {
      const { view, handle } = await mount("a **b**");
      act(() => view.dispatch(view.state.tr.insertText(`${words} R&D; `, 1)));
      expect(handle.markdown()).toBe(`\\${words} R&D; a **b**`);
      await opensAsItStands(view, handle);
      expect(render(<Markdown>{handle.markdown()}</Markdown>).container.textContent).toBe(`${words} R&D; a b`);
      cleanup();
    }
  });

  it.each(LINES)("at the start of %s, a sign that would begin a block stays a letter before bold words, a link and code", async (_kind, line) => {
    for (const words of ["**b**", "[b](https://e.x)", "`b`"]) {
      const { view, handle } = await mount(line(`kk ${words} c`));
      const place = behind(view, "kk") - 2;
      for (const sign of ["-", "+", "#", "###", ">", ">>", "1.", "1)", "7.", "~~~", "```", "- [b](c)", "&amp; [b](c)"]) {
        act(() => view.dispatch(view.state.tr.insertText(sign, place, place + 2)));
        await opensAsItStands(view, handle, `${JSON.stringify(sign)} in ${JSON.stringify(line(words))}:`);
        act(() => view.dispatch(view.state.tr.insertText("kk", place, place + sign.length)));
      }
      cleanup();
    }
  });

  it("Enter before a dash and bold words makes no list", async () => {
    const { view, handle } = await mount("Price - **50**");
    at(view, behind(view, "Price "));
    type(view, ["Enter"]);
    expect(handle.markdown()).toBe("Price\n\n\\- **50**");
    await opensAsItStands(view, handle);
  });

  it("writes the backticks of three as letters before code that holds one", async () => {
    const { view, handle } = await mount("kk ``x`y`` c");
    act(() => view.dispatch(view.state.tr.insertText("```", 1, 3)));
    await opensAsItStands(view, handle);
  });

  it("keeps `&semi;` and `&#x41;` typed before bold words as letters", async () => {
    for (const words of ["&semi;", "&#x41;"]) {
      const { view, handle } = await mount("a **b**");
      act(() => view.dispatch(view.state.tr.insertText(`${words} `, 1)));
      expect(handle.markdown()).toBe(`\\${words} a **b**`);
      await opensAsItStands(view, handle);
      cleanup();
    }
  });

  it.each([" ", " \u00a0", "\u00a0 "])("%j at the end of a bold link, and where two links touch, leaves each link its words", async (space) => {
    for (const text of ["see **[guide](https://e.x)** now", "see [guide](https://e.x/1)[book](https://e.x/2) now", "see **[guide](https://e.x/1)[book](https://e.x/2)** now", "see ~~[guide](https://e.x/1)[book](https://e.x/2)~~ now"]) {
      const { view, handle } = await mount(text);
      const end = behind(view, "guide");
      // The space takes the marks of the words before it, as one typed inside them.
      act(() => view.dispatch(view.state.tr.replaceWith(end, end, view.state.schema.text(space, view.state.doc.resolve(end - 1).marks()))));
      await opensAsItStands(view, handle);
      expect(handle.markdown(), space).not.toContain("[](");
      expect(handle.markdown(), space).not.toMatch(/\[\s+\]/);
      cleanup();
    }
  });

  it("leaves no link around spaces that are bold, which would have no words", async () => {
    const { view, handle } = await mount("a **x [bc](https://e.x) y** d");
    const end = behind(view, "bc");
    act(() => view.dispatch(view.state.tr.replaceWith(end - 2, end, view.state.schema.text(" ", view.state.doc.resolve(end - 1).marks()))));
    await opensAsItStands(view, handle);
  });

  it("takes a link's own space also where another link follows it", async () => {
    const { view, handle } = await mount("see **[guide](https://e.x/1)**[book](https://e.x/2) now");
    const end = behind(view, "guide");
    const { schema } = view.state;
    act(() => view.dispatch(view.state.tr.replaceWith(end, end, schema.text(" ", [schema.marks.link!.create({ href: "https://e.x/1" })]))));
    await opensAsItStands(view, handle);
  });

  it("keeps a `|` typed in a table's cell before bold words in that cell", async () => {
    const { view, handle } = await mount("| a       | b |\n| ------- | - |\n| c **d** | e |");
    act(() => view.dispatch(view.state.tr.insertText(" | x", behind(view, "c"))));
    expect(handle.markdown()).toContain("| c \\| x **d** | e |");
    await opensAsItStands(view, handle);
  });

  it.each(["bold", "italic"] as const)("takes %s from the spaces at the edges of the chosen words, and from spaces alone", async (tool) => {
    const stars = tool === "bold" ? "**" : "*";
    for (const [space, written] of [[" ", "&#x20;"], ["\t", "&#x9;"], ["\u3000", "\u3000"]]) {
      const { view, handle } = await mount("ab");
      act(() => view.dispatch(view.state.tr.insertText(`${space}cd${space}`, 1)));
      at(view, 1, 5);
      act(() => handle.run(tool));
      expect(await opensAsItStands(view, handle)).toBe(`${written}${stars}cd${stars}${space}ab`);
      at(view, 4, 5);
      act(() => handle.run(tool));
      await opensAsItStands(view, handle);
      cleanup();
    }
    const { view, handle } = await mount("abc");
    for (const [from, to] of [[1, 2], [2, 3]]) {
      act(() => view.dispatch(view.state.tr.insertText("    ", from, to)));
      at(view, from!, from! + 4);
      act(() => handle.run(tool));
      await opensAsItStands(view, handle);
      act(() => void undo(view.state, view.dispatch));
      act(() => void undo(view.state, view.dispatch));
    }
  });

  it.each(["bold", "italic"] as const)("%s words that are a link too keep both, and a space chosen with them makes no second link", async (tool) => {
    const stars = tool === "bold" ? "**" : "*";
    for (const first of ["tool", "link"]) {
      for (const [from, to, written] of [
        [9, 15, `See the ${stars}[guide](https://e.x)${stars} now`],
        [8, 14, `See the ${stars}[guide](https://e.x)${stars} now`],
        [8, 15, `See the ${stars}[guide](https://e.x)${stars} now`],
      ] as const) {
        const { view, handle } = await mount("See the guide now");
        at(view, from, to);
        act(() => (first === "tool" ? handle.run(tool) : handle.setLink("https://e.x", "")));
        act(() => (first === "tool" ? handle.setLink("https://e.x", "") : handle.run(tool)));
        expect(await opensAsItStands(view, handle)).toBe(written);
        cleanup();
      }
    }
  });

  it("a space typed at the end of a bold link, and a word deleted at its edge, leave one link", async () => {
    const { view, handle } = await mount("see **[my guide](https://e.x)** now");
    const end = behind(view, "guide");
    act(() => view.dispatch(view.state.tr.insertText(" ", end)));
    expect(await opensAsItStands(view, handle)).toBe("see **[my guide](https://e.x)**  now");
    act(() => view.dispatch(view.state.tr.insertText("x", end + 1)));
    expect(await opensAsItStands(view, handle)).toBe("see **[my guide x](https://e.x)** now");
    act(() => view.dispatch(view.state.tr.delete(5, 7)));
    expect(await opensAsItStands(view, handle)).toBe("see  **[guide x](https://e.x)** now");
  });

  it("leaves no link around spaces alone, which would have no words", async () => {
    const { view, handle } = await mount("a [bc](https://e.x) d");
    act(() => view.dispatch(view.state.tr.insertText(" ", 3, 5)));
    await opensAsItStands(view, handle);
  });

  it.each(["```\n\tx &#x20;\n```", "a `&#x20; &#9;` b", "not \\&#x20; here", "| `  a` |\n| ----- |\n| b     |", "AT&T; **x**", "a\n2. **b**", "a - **b** | c **d**", "**` a`** b", "*`a `*", "~~` a`~~", "[` `](https://e.x) b", "[\u00a0a](https://e.x) b", "a &notit; **b**", "| a **b** c **d** |\n| --------------- |\n| e               |"])("leaves %j as it is", async (text) => {
    expect(await richProfileFor(text)).not.toBeNull();
    const { handle, onChange } = await mount(text);
    expect(handle.markdown()).toBe(text);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("RichEditor · keys at random (#770)", () => {
  const KEYED = [...TEXTS.slice(-7), "see **[my guide](https://e.x)** now", "~~[a](https://e.x) b~~ **c** `d`", "I like *this* **very** much", "- [ ] a `code` b\n  - c ~~d~~ e", "> say **it** now\n> and *again* then"];
  // A line through is in the texts and is not a key: laid over a part of bold words it can be written so that it does not
  // open again, on `develop` too. The editor has no tool for it.
  const HAND = ["k", " ", " ", " ", "\t", "Enter", "Enter", "Shift", "Backspace", "Backspace", "Delete", "bold", "italic", "code", "link"];
  // With plain addresses (#777), and one more key that types one. Apart, so that the keys of the texts above are as before.
  const ADDRESSES = ["see https://example.com now\nand www.example.com, or me@example.com.", "- **https://example.com** x\n- <https://example.com> [https://example.com](https://example.com)", "| a                   |\n| ------------------- |\n| www.example.com     |",
    // Thai and Japanese letters right at an address, and at bold ones.
    "詳細はhttps://example.comをご覧\nดูที่**https://example.com**นะ www.example.comまで", "は**www.example.com**まで ดูที่*me@example.com*"];

  // A tag, the number of a footnote and an address that is bold or italic in a part, which a text cannot hold as it stands.
  const MIXED = ["a <b>b</b> c[^1] see https://example.com and www.example.org now", "me@example.com or https://example.com<br>www.example.com[^2] x"];
  // The letters that are made bold or italic: letters only, for a sign beside a letter is then read as stars, which is older.
  const HALF: Record<string, [string, number, string]> = { [MIXED[0]!]: ["https://exam", 4, "strong"], [MIXED[1]!]: ["me@exa", 3, "emphasis"] };

  it.each([...KEYED, ...ADDRESSES, ...MIXED].map((text, seed) => [text, seed, ADDRESSES.includes(text) || MIXED.includes(text) ? [...HAND, "address", "address"] : HAND] as const))("after each of 40 keys in %j, what is written opens as it stands", async (text, seed, hand) => {
    const { view, handle } = await mount(text);
    const half = HALF[text];
    if (half) {
      const end = behind(view, half[0]);
      act(() => view.dispatch(view.state.tr.addMark(end - half[1], end, view.state.schema.marks[half[2]]!.create())));
      await opensAsItStands(view, handle, "at the start");
    }
    let next = seed + 1;
    const below = (n: number) => (next = (Math.imul(next, 1103515245) + 12345) >>> 0) % (n * 256) >> 8;
    const done: string[] = [];
    for (let i = 0; i < 40; i++) {
      const from = below(view.state.doc.content.size);
      const to = below(5) === 0 ? Math.min(view.state.doc.content.size, from + below(10)) : from;
      act(() => view.dispatch(closeHistory(view.state.tr).setSelection(TextSelection.between(view.state.doc.resolve(from), view.state.doc.resolve(to)))));
      const key = hand[below(hand.length)]!;
      done.push(`${JSON.stringify(key)} at ${from}-${to}`);
      act(() => {
        if (key === "bold" || key === "italic" || key === "code") handle.run(key);
        else if (key === "link") handle.setLink("https://e.x", "w");
        else if (key === "address") view.dispatch(view.state.tr.insertText(["https://example.com", "www.example.com", "me@example.com"][below(3)]!));
        else if (key === "Shift") press(view, "Enter", true);
        else press(view, key);
      });
      // An empty block, a break that ends or begins a paragraph, and two side by side have faults of their own (#764, #771).
      if (hasOtherFault(view.state.doc)) act(() => void undo(view.state, view.dispatch));
      else await opensAsItStands(view, handle, done.join(", "));
    }
  });
});

function hasOtherFault(doc: View["state"]["doc"]) {
  let found = false;
  doc.descendants((block) => {
    if (!block.isTextblock) return true;
    const lines: string[] = [""];
    block.forEach((node) => {
      if (node.type.name === "hardbreak" && !node.attrs.isInline) lines.push("");
      else lines[lines.length - 1] += node.isText ? node.text! : "x";
    });
    found ||= lines.some((line) => !line.trim());
    // Bold or italics that begin or end with a link or with code right beside a letter: the engine writes stars that are not
    // read as stars. That is older, and no matter of spaces.
    const signs: { sign: string; marks: string[] }[] = [];
    block.forEach((node) => {
      const starts = node.marks.some((mark) => mark.type.name === "link") ? "[" : node.marks.some((mark) => mark.type.name === "inlineCode") ? "`" : "";
      [...(node.text ?? "\n")].forEach((sign) => signs.push({ sign: starts || sign, marks: node.marks.map((mark) => mark.type.name) }));
    });
    signs.forEach((one, i) => {
      for (const other of [signs[i - 1], signs[i + 1]])
        if (other && /[\p{L}\p{N}]/u.test(other.sign) && /[^\p{L}\p{N}\s]/u.test(one.sign))
          found ||= ["strong", "emphasis"].some((name) => one.marks.includes(name) && !other.marks.includes(name));
    });
    return false;
  });
  return found;
}
