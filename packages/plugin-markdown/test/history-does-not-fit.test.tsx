// A newer version of the editor's history part, which the engine asks for as `^1.5.0`, may change the inner form that
// Undo is begun anew with. Typing, Undo and a new `value` must still work, and nothing may throw (#557).
import { act, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RichHandle } from "../src/markdown-editor/markdown-editor.rich";
import { loadEngineFirst } from "./load-engine";

const PROSE = "@milkdown/kit/prose/history";
const PLUGIN = "@milkdown/kit/plugin/history";

loadEngineFirst();
beforeEach(() => vi.resetModules());
afterEach(() => {
  vi.doUnmock(PROSE);
  vi.doUnmock(PLUGIN);
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.resetModules();
});

type Undo = typeof import("@milkdown/kit/prose/history");
/** A history whose own message has another form: it takes the new state under `next`, not under `historyState`. */
function changedForm(real: Undo) {
  const plugin = real.history();
  const field = plugin.spec.state!;
  const apply = field.apply;
  field.apply = function (tr, value, before, after) {
    const message = tr.getMeta("history$") as { next?: unknown; redo?: boolean } | undefined;
    return message && !("redo" in message) ? (message.next as typeof value) : apply.call(this, tr, value, before, after);
  };
  return plugin;
}
/** The live editor and the check both get that history. */
function changeTheHistory() {
  vi.doMock(PROSE, async (original) => {
    const real = await original<Undo>();
    return { ...real, history: () => changedForm(real) };
  });
  vi.doMock(PLUGIN, async () => {
    const { $prose } = await import("@milkdown/kit/utils");
    const real = await vi.importActual<Undo>(PROSE);
    return { history: [$prose(() => changedForm(real))] };
  });
}

async function mount() {
  const { default: RichEditor } = await import("../src/markdown-editor/markdown-editor.rich");
  const { editorViewCtx } = await import("@milkdown/kit/core");
  const onChange = vi.fn();
  let handle: RichHandle | null = null;
  const editor = (value: string) => <RichEditor value={value} onChange={onChange} aria-label="Description" onReady={(h) => void (handle = h)} />;
  const view = render(editor("alpha"));
  await waitFor(() => expect(handle).not.toBeNull());
  const pm = handle!.editor.action((ctx) => ctx.get(editorViewCtx));
  const type = (words: string) => act(() => pm.dispatch(pm.state.tr.insertText(words, 1)));
  /** As the browser's menu asks: the history itself answers it. */
  const undo = () => act(() => void pm.dom.dispatchEvent(new InputEvent("beforeinput", { inputType: "historyUndo", bubbles: true, cancelable: true })));
  pm.setProps({ handleScrollToSelection: () => true }); // jsdom measures nothing
  return { pm, onChange, type, undo, handle: handle!, put: (value: string) => view.rerender(editor(value)) };
}

describe("a history part with another inner form", () => {
  it("typing, Undo and a new value work, the focus stays, and the console is told once", async () => {
    changeTheHistory();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { pm, onChange, type, undo, handle, put } = await mount();
    type("one ");
    expect(onChange).toHaveBeenLastCalledWith("one alpha");
    undo();
    expect(onChange).toHaveBeenLastCalledWith("alpha");
    type("two ");
    act(() => pm.focus());
    onChange.mockClear();
    put("bravo");
    expect(handle.markdown()).toBe("bravo");
    expect(onChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(pm.dom);
    expect(pm.dom.isConnected).toBe(true);
    undo(); // the record before does not come back
    expect(handle.markdown()).toBe("bravo");
    // The cursor is at the end, as after any new value.
    act(() => pm.dispatch(pm.state.tr.insertText(" three")));
    expect(onChange).toHaveBeenLastCalledWith("bravo three");
    undo();
    expect(onChange).toHaveBeenLastCalledWith("bravo");
    put("charlie");
    expect(handle.markdown()).toBe("charlie");
    expect(warn.mock.calls.filter(([line]) => String(line).includes("prosemirror-history"))).toHaveLength(1);
  });

  it("a new value does not take the focus from where it is", async () => {
    changeTheHistory();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { handle, put } = await mount();
    const own = document.body.appendChild(document.createElement("input"));
    own.focus();
    put("bravo");
    expect(handle.markdown()).toBe("bravo");
    expect(document.activeElement).toBe(own);
    own.remove();
  });

  it("a live app hears nothing on the console", async () => {
    changeTheHistory();
    vi.stubEnv("NODE_ENV", "production");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { handle, put } = await mount();
    put("bravo");
    expect(handle.markdown()).toBe("bravo");
    expect(warn).not.toHaveBeenCalled();
  });

  it("the history as it is fits, and nothing is said", async () => {
    const warn = vi.spyOn(console, "warn");
    const { loadKit } = await import("../src/markdown-editor/markdown-editor.engine");
    expect((await loadKit()).forgetsUndo).toBe(true);
    expect(warn).not.toHaveBeenCalled();
  });

  it.each<[string, (real: Undo) => Partial<Undo>]>([
    ["no message is heard", (real) => ({ history: () => { const plugin = real.history(); const apply = plugin.spec.state!.apply; plugin.spec.state!.apply = function (tr, value, before, after) { return tr.getMeta("history$") ? value : apply.call(this, tr, value, before, after); }; return plugin; } })],
    ["the empty state is not there to ask for", (real) => ({ history: () => { const plugin = real.history(); delete (plugin.spec as { state?: unknown }).state; return plugin; } })],
  ])("the check says no when %s", async (_what, change) => {
    const real = await vi.importActual<Undo>(PROSE);
    const { canForgetUndo, loadKit } = await import("../src/markdown-editor/markdown-editor.engine");
    const kit = await loadKit();
    expect(canForgetUndo(kit)).toBe(true);
    expect(canForgetUndo({ ...kit, undoHistory: change(real).history! })).toBe(false);
  });
});
