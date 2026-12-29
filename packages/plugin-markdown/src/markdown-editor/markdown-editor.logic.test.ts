import { describe, expect, it, vi } from "vitest";
import {
  codeBlock,
  filterSlash,
  insertBlock,
  linkSelection,
  pastedText,
  runSlash,
  SLASH_COMMANDS,
  slashToken,
  tableBlock,
  handedOut,
  heldTexts,
  toggleLinePrefix,
  wrapSelection,
} from "./markdown-editor.logic";

describe("wrapSelection", () => {
  it("wraps the selection and keeps it selected", () => {
    expect(wrapSelection("say hello now", 4, 9, "**", "**", "x")).toEqual({ value: "say **hello** now", start: 6, end: 11 });
  });
  it("inserts a selected placeholder when nothing is selected", () => {
    expect(wrapSelection("ab", 1, 1, "_", "_", "italic text")).toEqual({ value: "a_italic text_b", start: 2, end: 13 });
  });
  it("a second press unwraps", () => {
    const once = wrapSelection("say hello now", 4, 9, "**", "**", "x");
    expect(wrapSelection(once.value, once.start, once.end, "**", "**", "x").value).toBe("say hello now");
  });
});

describe("linkSelection", () => {
  it("makes the selection the link text and selects the url", () => {
    const e = linkSelection("see docs here", 4, 8);
    expect(e.value).toBe("see [docs](https://) here");
    expect(e.value.slice(e.start, e.end)).toBe("https://");
  });
  it("uses a placeholder text when nothing is selected", () => {
    expect(linkSelection("", 0, 0).value).toBe("[link text](https://)");
  });
});

describe("toggleLinePrefix", () => {
  it("prefixes only the lines the selection touches", () => {
    const v = "a\nb\nc\nd";
    const e = toggleLinePrefix(v, 2, 5, () => "- ");
    expect(e.value).toBe("a\n- b\n- c\nd");
  });
  it("takes the prefix off when every touched line has it", () => {
    expect(toggleLinePrefix("- a\n- b", 0, 7, () => "- ").value).toBe("a\nb");
  });
  it("numbers lines in order", () => {
    expect(toggleLinePrefix("a\nb\nc", 0, 5, (i) => `${i + 1}. `).value).toBe("1. a\n2. b\n3. c");
  });
  it("a selection that ends right after a newline does not take the next line", () => {
    expect(toggleLinePrefix("a\nb", 0, 2, () => "> ").value).toBe("> a\nb");
  });
  it("adds to a mixed selection rather than removing", () => {
    expect(toggleLinePrefix("- a\nb", 0, 5, () => "- ").value).toBe("- - a\n- b");
  });
});

describe("blocks", () => {
  it("insertBlock puts a blank line before and after, but not twice", () => {
    expect(insertBlock("one\ntwo", 3, 3, "---").value).toBe("one\n\n---\n\ntwo");
    expect(insertBlock("one\n\n", 5, 5, "---").value).toBe("one\n\n---");
    expect(insertBlock("", 0, 0, "---").value).toBe("---");
  });
  it("codeBlock fences the selection", () => {
    const e = codeBlock("x\n\nconst a = 1", 3, 14);
    expect(e.value).toBe("x\n\n```\nconst a = 1\n```");
    expect(e.value.slice(e.start, e.end)).toBe("const a = 1");
  });
  it("tableBlock writes over nothing: the table goes after the chosen words", () => {
    const table = "| Column | Column |\n| ------ | ------ |\n| Cell   | Cell   |";
    expect(tableBlock("one chosen two", 4, 10).value).toBe(`one chosen\n\n${table}\n\n two`);
    expect(tableBlock("all of it", 0, 9).value).toBe(`all of it\n\n${table}`);
  });

  it("tableBlock inserts a two-by-two GFM table", () => {
    const e = tableBlock("", 0, 0);
    expect(e.value).toBe("| Column | Column |\n| ------ | ------ |\n| Cell   | Cell   |");
  });
});

describe("the slash menu", () => {
  it("opens only at the start of a line", () => {
    expect(slashToken("/", 1)).toEqual({ start: 0, query: "" });
    expect(slashToken("text\n/ta", 8)).toEqual({ start: 5, query: "ta" });
    expect(slashToken("  /code", 7)).toEqual({ start: 2, query: "code" });
    expect(slashToken("a/b", 3)).toBeNull();
    expect(slashToken("http://x", 8)).toBeNull();
    expect(slashToken("/ta b", 5)).toBeNull();
  });
  it("filters by id or label", () => {
    expect(filterSlash("").length).toBe(SLASH_COMMANDS.length);
    expect(filterSlash("ta").map((c) => c.id)).toEqual(["task", "table"]);
    expect(filterSlash("zzz")).toEqual([]);
  });
  it("runs a command in place of the typed text", () => {
    const table = SLASH_COMMANDS.find((c) => c.id === "table")!;
    expect(runSlash("intro\n/ta", 6, 9, table).value).toBe("intro\n\n| Column | Column |\n| ------ | ------ |\n| Cell   | Cell   |");
    const bullet = SLASH_COMMANDS.find((c) => c.id === "bullet")!;
    expect(runSlash("/", 0, 1, bullet).value).toBe("- item");
  });
});

describe("pastedText", () => {
  it("prefers plain text and never keeps markup", () => {
    expect(pastedText("plain", "<b>rich</b>")).toBe("plain");
    expect(pastedText("", "<p>Hello <b>world</b><script>x</script></p>")).toContain("Hello world");
    expect(pastedText("", "<img src=x onerror=alert(1)>")).toBe("");
    expect(pastedText("", "")).toBe("");
  });
});

describe("handedOut", () => {
  it("knows the texts that were handed out as they come back, in order, and asked about twice", () => {
    const out = handedOut();
    for (const text of ["a", "", "a", "ab"]) out.gave(text);
    for (const text of ["a", "a", "", "a", "ab"]) expect(out.has(text), JSON.stringify(text)).toBe(true);
  });

  it("keeps what lies between two texts that are the same: typed, deleted and typed again", () => {
    const out = handedOut();
    for (const text of ["a", "", "a"]) out.gave(text);
    for (const text of ["a", "", "a"]) expect(out.has(text), JSON.stringify(text)).toBe(true);
  });

  it("forgets them all when a text comes from somewhere else, and forgets those already answered", () => {
    const out = handedOut();
    out.gave("a");
    out.gave("ab");
    expect(out.has("ab")).toBe(true);
    expect(out.has("a")).toBe(false); // answered before: now it is a new text, such as a draft put back
    out.gave("x");
    expect(out.has("reset")).toBe(false);
    expect(out.has("x")).toBe(false);
  });

  it("knows its own words when the owner has cut spaces from them, and no other change", () => {
    const out = handedOut();
    out.gave("one two ");
    expect(out.has("one two")).toBe(true);
    out.gave("  a \nb\n");
    expect(out.has("a\nb")).toBe(true);
    out.gave("one two");
    expect(out.has("one  two")).toBe(false);
    out.gave("one two");
    expect(out.has("ONE TWO")).toBe(false);
    out.gave("a\n\nb");
    expect(out.has("a\nb")).toBe(false);
  });

  it("is as quick with a long run of spaces as with words", () => {
    const out = handedOut();
    const text = `a${" ".repeat(20_000)}b`;
    out.gave(`${text} `);
    const start = performance.now();
    expect(out.has(text)).toBe(true);
    expect(performance.now() - start).toBeLessThan(200); // it took more than a second
  });

  it("does not wait for ever: from an owner that keeps the text elsewhere, an older text is a new one", () => {
    vi.useFakeTimers();
    try {
      const out = handedOut();
      for (const text of ["", "draft"]) out.gave(text);
      vi.advanceTimersByTime(11_000);
      expect(out.has("draft")).toBe(true); // what stands there now
      out.gave("draft!");
      expect(out.has("")).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("heldTexts", () => {
  it("holds the texts since the last one from outside, and tells pieces of an older one apart", () => {
    const held = heldTexts("alpha");
    held.add("alpha one");
    expect([held.has("alpha"), held.has("alpha one"), held.has("alphb")]).toEqual([true, true, false]);
    expect(held.has("one alpha")).toBe(false); // the same letters in another order
    held.startWith("bravo");
    expect([held.has("bravo"), held.has("alpha"), held.has("alpha one")]).toEqual([true, false, false]);
    held.startWith("a\r\nb\rc");
    expect(held.has("a\nb\nc")).toBe(true); // as a text box gives it back
  });
});
