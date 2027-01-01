import { act, cleanup, render, waitFor } from "@testing-library/react";
import { editorViewCtx } from "@milkdown/kit/core";
import { closeHistory, undo } from "@milkdown/kit/prose/history";
import { TextSelection } from "@milkdown/kit/prose/state";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { loadEngineFirst } from "../../test/load-engine";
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
  if (key === "x" || key === " ") view.dispatch(view.state.tr.insertText(key));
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
];
const KEYS: [string, boolean?][] = [["x"], [" "], ["Enter"], ["Enter", true], ["Backspace"], ["Delete"]];

describe("RichEditor · single breaks under a key", () => {
  it.each(TEXTS)("after any one key in %j the value opens again, and Undo gives the text back", async (text) => {
    const { view, handle, onChange } = await mount(text);
    const first = view.state.doc;
    const places: number[] = [];
    // A space at the START of a line is not in this rule: behind bold, a link or code, and in a table's cell, it is written as it is, and such a
    // text opens as Markdown. That is older, and another fault than #766.
    const starts = new Set<number>();
    first.descendants((block, pos) => {
      if (!block.isTextblock) return;
      starts.add(pos + 1);
      block.forEach((node, offset) => node.type.name === "hardbreak" && starts.add(pos + 2 + offset));
      for (let i = 0; i <= block.content.size; i++) places.push(pos + 1 + i);
    });
    const faults: string[] = [];
    for (const place of places) {
      for (const [key, shift] of KEYS) {
        if (key === " " && starts.has(place)) continue;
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
});
