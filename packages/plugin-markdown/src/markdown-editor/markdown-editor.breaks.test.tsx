import { act, cleanup, render, waitFor } from "@testing-library/react";
import { editorViewCtx } from "@milkdown/kit/core";
import { undo } from "@milkdown/kit/prose/history";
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

/** A key as the editor gets it. What it leaves to the browser (a letter, and the taking away of one letter or break) is done as the browser does. */
function press(view: View, key: string, shiftKey = false) {
  const event = new KeyboardEvent("keydown", { key, shiftKey, cancelable: true, keyCode: { Enter: 13, Backspace: 8, Delete: 46 }[key] });
  if (view.someProp("handleKeyDown", (f) => f(view, event))) return;
  const { from, to } = view.state.selection;
  if (key === "x") view.dispatch(view.state.tr.insertText("x"));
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
];
/** Older than single breaks, and here without one too: a space that Enter leaves at the end of a line is written, and such a text opens as Markdown. */
const KNOWN: Record<string, string[]> = { "**one\ntwo** three": ['Enter at 9: "**one\\ntwo** \\n\\nthree" does not open again'] };
const KEYS: [string, boolean?][] = [["x"], ["Enter"], ["Enter", true], ["Backspace"], ["Delete"]];

describe("RichEditor · single breaks under a key", () => {
  it.each(TEXTS)("after any one key in %j the value opens again, and Undo gives the text back", async (text) => {
    const { view, handle, onChange } = await mount(text);
    const first = view.state.doc;
    const places: number[] = [];
    first.descendants((block, pos) => {
      if (block.isTextblock) for (let i = 0; i <= block.content.size; i++) places.push(pos + 1 + i);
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
        // A heading is told of twice, with the same words: that is the engine's own naming of headings.
        if (new Set(onChange.mock.calls.map(([v]) => v)).size > 1) faults.push(`${name}: told of two texts`);
        if (onChange.mock.calls.some(([v]) => v.startsWith("\n"))) faults.push(`${name}: begins with a new line`);
        if ((await richProfileFor(md)) === null) faults.push(`${name}: ${JSON.stringify(md)} does not open again`);
        act(() => void undo(view.state, view.dispatch));
        if (handle.markdown() !== text) faults.push(`${name}: Undo gives ${JSON.stringify(handle.markdown())}`);
      }
    }
    expect(faults).toEqual(KNOWN[text] ?? []);
  }, 60000);
});
