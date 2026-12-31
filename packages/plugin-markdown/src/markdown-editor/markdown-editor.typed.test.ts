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
    const plain = command === "insertHTML" ? text!.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&") : (text ?? "");
    el.setRangeText(plain, el.selectionStart, el.selectionEnd, "end");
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

  // Over many lines `insertText` is slow (#528). `insertHTML` here writes its text as a browser does with what is escaped.
  const lines = (mark: string, n = 60) => Array.from({ length: n }, (_, i) => `${mark}line <${i}> &`).join("\n");

  it("writes many lines in one piece: whole lines, with the signs of HTML escaped", () => {
    const el = box(`top\n${lines("")}\nend`, 0, 0);
    expect(writeAsTyped(el, edit(`top\n${lines("- ")}\nend`))).toBe(true);
    expect(asked).toHaveLength(1);
    expect(asked[0]).toMatchObject({ command: "insertHTML", over: lines("") });
    expect(asked[0]!.text).toContain("- line &lt;0&gt; &amp;\n");
  });

  it.each([
    ["begins with a line break", "", `\n${lines("")}`],
    ["ends with a line break", "", `${lines("")}\n`],
    ["holds a space that does not break", lines(""), lines("-\u00a0")],
  ])("types many lines as before where the text %s", (_, before, after) => {
    const el = box(before, 0, 0);
    expect(writeAsTyped(el, edit(after))).toBe(true);
    expect(asked.map((one) => one.command)).toEqual(["insertText"]);
    expect(el.value).toBe(after);
  });

  it("types many lines as before where the browser takes no `insertHTML`, as Firefox does not", () => {
    const el = box(lines(""), 0, 0);
    const write = document.execCommand;
    document.execCommand = (command, ui, text) => (command === "insertHTML" ? false : write(command, ui, text));
    expect(writeAsTyped(el, edit(lines("- ")))).toBe(true);
    expect(asked.map((one) => one.command)).toEqual(["insertText"]);
    expect(el.value).toBe(lines("- "));
  });

  it("takes back what a browser wrote otherwise, and types it as before", () => {
    const el = box(lines(""), 0, 0);
    let held = "";
    const write = document.execCommand;
    document.execCommand = (command, ui, text) => {
      if (command === "undo") {
        asked.push({ command, over: "", limit: null });
        el.value = held;
        return true;
      }
      held = el.value;
      return write(command, ui, command === "insertHTML" ? `${text}!` : text);
    };
    expect(writeAsTyped(el, edit(lines("- ")))).toBe(true);
    expect(asked.map((one) => one.command)).toEqual(["insertHTML", "undo", "insertText"]);
    expect(el.value).toBe(lines("- "));
  });

  // As a browser does: each step says `input`.
  const taking = (el: HTMLTextAreaElement, html: (text: string) => string | null) => {
    const heard: string[] = [];
    el.addEventListener("input", () => heard.push(el.value));
    let held = el.value;
    const write = document.execCommand;
    document.execCommand = (command, ui, text) => {
      if (command === "undo") asked.push({ command, over: "", limit: null }), (el.value = held);
      else {
        held = el.value;
        const given = command === "insertHTML" ? html(text!) : text!;
        if (given === null) return true;
        write(command, ui, given);
      }
      return el.dispatchEvent(new Event("input", { bubbles: true }));
    };
    return heard;
  };

  it("tells nobody of a text that is taken back", () => {
    const el = box(lines(""), 0, 0);
    const heard = taking(el, (text) => `${text}!`);
    expect(writeAsTyped(el, edit(lines("- ")))).toBe(true);
    expect(asked.map((one) => one.command)).toEqual(["insertHTML", "undo", "insertText"]);
    expect(heard).toEqual([lines("- ")]);
  });

  it("takes nothing back where a browser says yes and writes nothing: that would be the person's own step", () => {
    const el = box(lines(""), 0, 0);
    const heard = taking(el, () => null);
    expect(writeAsTyped(el, edit(lines("- ")))).toBe(true);
    expect(asked.map((one) => one.command)).toEqual(["insertText"]);
    expect(heard).toEqual([lines("- ")]);
  });

  it("types many lines as before where a page with Trusted Types makes `insertHTML` throw, and leaves the limit in place", () => {
    const el = box(lines(""), 0, 0);
    el.setAttribute("maxlength", "4");
    const write = document.execCommand;
    document.execCommand = (command, ui, text) => {
      if (command === "insertHTML") throw new TypeError("This document requires 'TrustedHTML' assignment.");
      return write(command, ui, text);
    };
    expect(writeAsTyped(el, edit(lines("- ")))).toBe(true);
    expect(el.value).toBe(lines("- "));
    expect(el.getAttribute("maxlength")).toBe("4");
  });

  it("writes nothing into a box without the focus, and nothing where there is nothing to change", () => {
    const el = box("word", 0, 4);
    expect(writeAsTyped(el, edit("word"))).toBe(false);
    el.blur();
    expect(writeAsTyped(el, edit("other"))).toBe(false);
    expect(asked).toEqual([]);
  });
});
