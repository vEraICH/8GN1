import { afterEach, describe, expect, it } from "vitest";
import { writeAsTyped } from "./markdown-editor.typed";

// jsdom has no `execCommand`. This one writes over the choice as a browser does, and says what it was asked. That a real
// browser takes it back with Undo is in packages/ui/screenshots/editor-tools.spec.ts.
const asked: { command: string; over: string; text?: string; limit: string | null }[] = [];
function box(value: string, from: number, to: number) {
  const el = document.body.appendChild(document.createElement("textarea"));
  el.value = value;
  el.focus();
  el.setSelectionRange(from, to);
  document.execCommand = (command: string, _ui?: boolean, text?: string) => {
    asked.push({ command, over: el.value.slice(el.selectionStart, el.selectionEnd), text, limit: el.getAttribute("maxlength") });
    el.setRangeText(text ?? "", el.selectionStart, el.selectionEnd, "end");
    return true;
  };
  return el;
}
const edit = (value: string) => ({ value, start: 0, end: 0 });

afterEach(() => {
  asked.length = 0;
  document.body.innerHTML = "";
  delete (document as { execCommand?: unknown }).execCommand;
});

describe("writeAsTyped", () => {
  it("writes over what changes and nothing more", () => {
    const el = box("a\nsome words\n", 0, 13);
    expect(writeAsTyped(el, edit("- a\n- some words\n"))).toBe(true);
    expect(el.value).toBe("- a\n- some words\n");
    // Without the last line break: Chromium's Redo forgets the first line when it was written over.
    expect(asked).toEqual([{ command: "insertText", over: "a\n", text: "- a\n- ", limit: null }]);
  });

  it("takes something away with `delete`", () => {
    const el = box("- item", 2, 2);
    expect(writeAsTyped(el, edit("item"))).toBe(true);
    expect(asked[0]).toMatchObject({ command: "delete", over: "- " });
  });

  it("does not cut a sign of two halves in two", () => {
    const el = box("😀", 0, 0);
    writeAsTyped(el, edit("😂"));
    expect(asked[0]).toMatchObject({ over: "😀", text: "😂" });
    expect(el.value).toBe("😂");
  });

  it("writes past `maxLength`, as a tool always did, and leaves the limit in place", () => {
    const el = box("word", 0, 4);
    el.setAttribute("maxlength", "4");
    expect(writeAsTyped(el, edit("**word**"))).toBe(true);
    expect(asked[0]!.limit).toBeNull();
    expect(el.getAttribute("maxlength")).toBe("4");
  });

  it("writes into a box in a shadow root, where the page sees only the root's host as focused", () => {
    const el = box("word", 0, 4);
    const host = document.body.appendChild(document.createElement("div"));
    host.attachShadow({ mode: "open" }).append(el);
    el.focus();
    el.setSelectionRange(0, 4);
    expect(document.activeElement).toBe(host);
    expect(writeAsTyped(el, edit("**word**"))).toBe(true);
    expect(el.value).toBe("**word**");
  });

  it("writes nothing into a box without the focus, and nothing where there is nothing to change", () => {
    const el = box("word", 0, 4);
    expect(writeAsTyped(el, edit("word"))).toBe(false);
    el.blur();
    expect(writeAsTyped(el, edit("other"))).toBe(false);
    expect(asked).toEqual([]);
  });
});
