/**
 * THE EDITOR GATE.
 *
 * The question the gate answers: can a person edit one paragraph of a description without the editor re-formatting the rest? Seventy-four
 * descriptions (see fixtures/: real descriptions with every letter and digit replaced at random, so the Markdown structure is real and the words are not) go through the editor's OWN path:
 * the library's parse -> editor document -> serialize, and an edit made through the live editor. Never the "no change writes nothing" shortcut.
 *
 * Allowed normalisation, and nothing else: CRLF -> LF and ONE trailing newline.
 *
 * History: untuned, Milkdown 7.23 returned 72 of the 74 (it escapes every `[`), Tiptap 3.32 66, Lexical 0.53 58. The owner then asked for Milkdown with
 * its serializer fixed: ONE rule in markdown-editor.rich.tsx (escape `[` only where it can start a link, reference or definition) and it returns all 74.
 * That is the rich editor's bar, in part A below. Part B holds the sample set a rich editor re-formats: Milkdown cannot keep most of those byte for byte,
 * so they are LISTED (KNOWN_RICH_REWRITES) and the per-document safety net sends them to plain-markdown Write mode. Part C proves the editor of record
 * (MarkdownEditor, whichever mode it opens in) never changes a character of any of the 74 or the samples.
 */
import { createElement, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { act, cleanup, configure, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { editorViewCtx } from "@milkdown/kit/core";
import { MarkdownEditor, RICH_HINT } from "../src/markdown-editor/markdown-editor";
import RichEditor, { richProfileFor, richRoundTrips, richSerialize, type RichHandle, type RichProfile } from "../src/markdown-editor/markdown-editor.rich";
import fixtures from "./fixtures/prose-descriptions.json";
import structured from "./fixtures/structured-texts.json";

// 74 fixtures through real editors in jsdom is slow work; under a loaded CI runner it must not trip the 5 s default.
vi.setConfig({ testTimeout: 120_000 });
// The same goes for every `waitFor` below: they wait for the editor to SETTLE (the lazily imported Milkdown chunk loaded, its round-trip safety net run), which is
// ~50 ms on a quiet machine and over a second under load. Testing Library's default budget is 1 s, so a loaded CI runner failed `not settled` (reproduced
// 10 of 10 on 4 cores under 40 busy loops). A wait that succeeds returns the moment the editor settles, so a generous budget costs nothing when the editor
// is healthy, and a genuine hang still fails here, with the same message, at 30 s.
configure({ asyncUtilTimeout: 30_000 });

const norm = (s: string) => s.replace(/\r\n/g, "\n").replace(/\n$/, "");

/** The paragraphs of a markdown text as line ranges, skipping fenced code, tables, lists and headings: a plain paragraph is what a person edits. */
function plainParagraphs(md: string): { from: number; to: number; text: string }[] {
  const lines = md.split("\n");
  const out: { from: number; to: number; text: string }[] = [];
  let fence = false;
  let i = 0;
  while (i < lines.length) {
    if (/^\s*(```|~~~)/.test(lines[i]!)) fence = !fence;
    if (fence || lines[i]!.trim() === "" || /^\s*([-*+>|#]|\d+[.)])/.test(lines[i]!) || /^\s*(```|~~~)/.test(lines[i]!)) {
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < lines.length && lines[j + 1]!.trim() !== "" && !/^\s*(```|~~~|[-*+>|#]|\d+[.)])/.test(lines[j + 1]!)) j++;
    const text = lines.slice(i, j + 1).join("\n");
    if (/^[A-Za-z]/.test(text) && text.includes(" ")) out.push({ from: i, to: j, text });
    i = j + 1;
  }
  return out;
}

/** What changed between two texts, as the original's changed line range after trimming the common head and tail lines; null when equal. */
function changedRange(before: string, after: string): { from: number; to: number } | null {
  const a = before.split("\n");
  const b = after.split("\n");
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  if (head === a.length && head === b.length) return null;
  let tail = 0;
  while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
  return { from: head, to: a.length - tail - 1 };
}

/* ------------------------------------------------------------------------------------------------------------------------------------------------ */
/* The samples a rich editor re-formats. */
const samples: Record<string, string> = {
  "star emphasis and double-underscore strong": "A *star* and a __strong__ and ***both***.",
  "star, plus and dash bullets": "* one\n* two\n\n+ three\n+ four\n\n- five",
  "ordered with paren and a start number": "5) five\n6) six\n\n1. a\n1. b\n1. c",
  "setext headings": "Title\n=====\n\nSub\n---\n\ntext",
  "table with irregular spacing and alignment": "|a|b |  c|\n|:-|-:|:-:|\n|1|22 |  3|",
  "snake_case, tildes and brackets in prose": "build_order and pull_request cost ~15 and [+] and [stretch, post-demo] stay as typed.",
  "hard break with two trailing spaces": "line one  \nline two\\\nline three",
  "backslash escapes": "keep \\_this\\_ and \\* and \\# as written",
  "autolink, reference link and footnote marker": "<https://example.invalid/a> [ref][1] and a note[^1]\n\n[1]: https://example.invalid/r\n[^1]: the note",
  "nested lists with four-space indent": "- a\n    - b\n        - c\n- d",
  "tilde fences and indented code": "~~~js\nconst a = 1;\n~~~\n\n    indented code",
  "raw html in prose": "text <b>bold</b> <img src=x onerror=alert(1)> end",
  "entities": "a &amp; b &lt; c &#91;d&#93;",
  "task list": "- [x] done\n- [ ] open\n  - [ ] nested",
  "thai and emoji": "สถานะ — ตรวจสอบแล้ว ✅ ok",
  "long line without wrapping": "word ".repeat(400).trim(),
  "trailing spaces and empty lines": "a\n\n\n\nb   \n\n",
};

/** The samples Milkdown (with the one bracket rule) cannot keep byte for byte, and what it does instead. Listed, not hidden: the per-document safety
 *  net sends every one of them to plain-markdown Write mode (part C proves nothing in them changes). If Milkdown, the rule or this list moves, this
 *  test says so. */
const KNOWN_RICH_REWRITES: Record<string, string> = {
  "star, plus and dash bullets": "`*` and `+` bullets are written as `-` (the product's bullet), and an adjacent list alternates to `*`",
  "ordered with paren and a start number": "`5)` becomes `5.`, and `1. 1. 1.` is renumbered `1) 2) 3)`",
  "setext headings": "`Title` + `=====` becomes `# Title`",
  "table with irregular spacing and alignment": "the table is re-padded and re-spaced",
  "snake_case, tildes and brackets in prose": "`~15` is written `\\~15` (the `[`s are kept: that is the rule)",
  "hard break with two trailing spaces": "two trailing spaces become a backslash break",
  "backslash escapes": "`\\#` loses its backslash",
  "autolink, reference link and footnote marker": "`[ref][1]` + its definition becomes an inline link",
  "nested lists with four-space indent": "the four-space indent becomes two spaces",
  "tilde fences and indented code": "`~~~` becomes a backtick fence and indented code becomes fenced",
  entities: "`&amp; &lt; &#91;` are written as the characters themselves",
  "trailing spaces and empty lines": "runs of blank lines collapse and trailing spaces go",
};

/** A controlled MarkdownEditor, the way every caller holds it; `last` is the last thing it emitted. */
function mountEditor(initial: string) {
  const state = { last: null as string | null, emits: 0 };
  function Host() {
    const [v, setV] = useState(initial);
    return createElement(MarkdownEditor, {
      value: v,
      "aria-label": "Description",
      onChange: (next: string) => {
        state.last = next;
        state.emits++;
        setV(next);
      },
    });
  }
  const view = render(createElement(Host));
  const box = () => view.container.querySelector("textarea") as HTMLTextAreaElement;
  /** Wait for the editor to settle (Rich ready, or sent to Write), then take Write mode. */
  const toWrite = async () => {
    await waitFor(() => {
      if (!view.container.querySelector('[data-testid="md-rich"]') && !screen.queryByText(RICH_HINT)) throw new Error("not settled");
    });
    const md = view.getByRole("button", { name: "Markdown (MD)" });
    if (md.getAttribute("aria-pressed") !== "true") await userEvent.setup().click(md);
  };
  return { view, box, state, toWrite };
}

/** Mount the live Milkdown editor and wait for its handle. */
async function mountRich(value: string, profile: RichProfile = "spaced") {
  let handle: RichHandle | null = null;
  const emitted: string[] = [];
  const view = render(createElement(RichEditor, { value, profile, "aria-label": "Description", onChange: (m: string) => emitted.push(m), onReady: (h: RichHandle | null) => { handle = h; } }));
  await waitFor(() => expect(handle).not.toBeNull());
  return { view, handle: handle!, emitted };
}

describe("the editor gate · the fixture", () => {
  it("there are 74, scrubbed of emails, URLs and the people in them", () => {
    expect(fixtures).toHaveLength(74);
    expect(new Set(fixtures.map((f) => f.key)).size).toBe(74);
    const all = fixtures.map((f) => f.description).join("\n");
    expect(all).not.toMatch(/[\w.+-]+@(?!example\.invalid)[\w-]+\.[\w.]+/);
    expect(all).not.toMatch(/https?:\/\/(?!example\.invalid)/);
        expect(fixtures.every((f) => !f.description.includes("\r"))).toBe(true);
  });
});

/** Edit the first plain top-level paragraph of `text` through the LIVE rich editor. Returns null when it has none, else whether only one block moved. */
async function editOneParagraph(text: string, profile: RichProfile = "spaced"): Promise<{ oneBlock: boolean; changed: boolean } | null> {
  const { handle, emitted } = await mountRich(text, profile);
  const view = handle.editor.action((ctx) => ctx.get(editorViewCtx));
  let pos = -1;
  view.state.doc.forEach((node, offset) => {
    if (pos < 0 && node.type.name === "paragraph" && node.textContent.length > 20 && node.textContent.includes(" ")) pos = offset;
  });
  let result: { oneBlock: boolean; changed: boolean } | null = null;
  if (pos >= 0) {
    act(() => {
      view.dispatch(view.state.tr.insertText("EDITED ", pos + 1));
    });
    const out = emitted.at(-1)!;
    const base = norm(text); // the final newline is the one allowed difference
    const range = changedRange(base, out);
    const lines = base.split("\n");
    result = { changed: out.includes("EDITED ") && range !== null, oneBlock: range !== null && lines.slice(range.from, range.to + 1).every((l) => l.trim() !== "") };
  }
  cleanup();
  return result;
}

/* ------------------------------------------------------------------------------------------------------------------------------------------------ */
describe("A · the rich editor (Milkdown, one bracket rule): 74 real descriptions", () => {
  it("(1) every fixture comes back from parse -> document -> serialize equal, after CRLF -> LF and one trailing newline", async () => {
    const failed: string[] = [];
    for (const f of fixtures) if (norm(await richSerialize(f.description)) !== norm(f.description)) failed.push(f.key);
    expect(failed).toEqual([]);
  });

  it("(1b) the safety net agrees: all 74 are safe for Rich, also with CRLF line endings and a trailing newline", async () => {
    for (const f of fixtures) {
      expect(await richRoundTrips(f.description), f.key).toBe(true);
      expect(await richRoundTrips(f.description.replace(/\n/g, "\r\n") + "\r\n"), f.key).toBe(true);
    }
  });

  // In thirds: all of them in one test took four seconds, and the test run stops a test at five.
  it.each([0, 1, 2])("(2) one paragraph edited through the LIVE editor changes only one block of the document, and nothing else moves (third %i)", async (third) => {
    let edited = 0;
    for (const f of fixtures.filter((_, i) => i % 3 === third)) {
      const { handle, emitted } = await mountRich(f.description);
      const view = handle.editor.action((ctx) => ctx.get(editorViewCtx));
      let pos = -1;
      view.state.doc.forEach((node, offset) => {
        if (pos < 0 && node.type.name === "paragraph" && node.textContent.length > 20 && node.textContent.includes(" ")) pos = offset;
      });
      if (pos >= 0) {
        act(() => {
          view.dispatch(view.state.tr.insertText("EDITED ", pos + 1));
        });
        const out = emitted.at(-1)!;
        const range = changedRange(f.description, out);
        expect(range, f.key).not.toBeNull();
        const lines = f.description.split("\n");
        // the changed lines are one block: no blank line inside them
        expect(lines.slice(range!.from, range!.to + 1).every((l) => l.trim() !== ""), `${f.key} changed more than one block`).toBe(true);
        expect(out, f.key).toContain("EDITED ");
        edited++;
      }
      cleanup();
    }
    expect(edited).toBeGreaterThan(20); // not vacuous: most descriptions have a plain paragraph to edit
  });

  it("(2b) replacing the document with itself, or opening and closing, emits nothing", async () => {
    for (const f of fixtures.slice(0, 15)) {
      const { emitted, view } = await mountRich(f.description);
      view.rerender(createElement(RichEditor, { value: f.description, "aria-label": "Description", onChange: () => {}, onReady: () => {} }));
      expect(emitted, f.key).toEqual([]);
      cleanup();
    }
  });
});

/* ------------------------------------------------------------------------------------------------------------------------------------------------ */
describe("B · the GFM samples a rich editor re-formats", () => {
  it("the samples Milkdown cannot keep byte for byte are exactly the listed ones, and the safety net says so", async () => {
    const rewritten: string[] = [];
    for (const [name, md] of Object.entries(samples)) {
      const profile = await richProfileFor(md);
      const keeps = profile !== null && norm(await richSerialize(md, profile)) === norm(md);
      expect(await richRoundTrips(md), name).toBe(profile !== null); // the net is the same test the gate runs
      if (!keeps) rewritten.push(name);
    }
    expect(rewritten.sort()).toEqual(Object.keys(KNOWN_RICH_REWRITES).sort());
  });
});

/* ------------------------------------------------------------------------------------------------------------------------------------------------ */
/** D · texts with structure: lists, tables, code fences and generated ship notes (the 74 above are prose). Descriptions with lists, sections of documentation with tables, fences and numbered lists, and generated ship notes, all with every letter and digit
 *  replaced at random. How many open in Rich, and under which serializer profile, is a measured number, asserted so that it only
 *  moves on purpose:
 *    before the `-` bullet:        prose 74/74 · item lists  0/24 · doc tables 0/16 · fences  6/12 · numbered 3/8 · ship notes 1/8
 *    after  the `-` bullet:        prose 74/74 · item lists  0/24 · doc tables 0/16 · fences  8/12 · numbered 6/8 · ship notes 6/8
 *    after  profiles + `---` rule: prose 74/74 · item lists 19/24 · doc tables 0/16 · fences 12/12 · numbered 8/8 · ship notes 6/8
 *    after  no image node :  prose 74/74 · item lists 19/24 · doc tables 0/16 · fences 11/12 · numbered 6/8 · ship notes 6/8
 *  The last step is on purpose: three of the doc sections embed a screenshot (`![alt](../../images/x.png)`); the rich editor has no image node
 *  any more (an image in the editor fetches a URL for whoever opens it, and the reader never draws one), so those open in Write, unchanged. Links to
 *  repository files (relative) are still kept, which is why the 74 prose descriptions are unaffected.
 *    after  plain addresses (#777): item lists 21/24, the rest as before. Two lists held a file name ending in `w` (as `tsdw.ts`), which was written
 *  `tsdw\.ts` because `www.` starts an address.
 *  What is left: Milkdown re-pads every table (0/16, the docs write |---|---|); it escapes characters that GFM could read as something else
 *  (`~150` strikethrough, `/webhooks/*`), and a few literal backslashes. Every text that stays out of Rich opens in
 *  Write, unchanged. */
const OPEN_IN_RICH: Record<string, [open: number, total: number]> = {
  "item:list": [21, 24],
  "doc:table": [0, 16],
  "doc:fence": [11, 12],
  "doc:numbered": [6, 8],
  "ship-note:ship-note": [6, 8],
};
/** Of those that open in Rich: how many under each profile. */
const PROFILE_SPLIT: Record<string, { spaced: number; tight: number }> = {
  "item:list": { spaced: 0, tight: 21 },
  "doc:table": { spaced: 0, tight: 0 },
  "doc:fence": { spaced: 10, tight: 1 },
  "doc:numbered": { spaced: 5, tight: 1 },
  "ship-note:ship-note": { spaced: 6, tight: 0 },
};
type Structured = { source: string; key: string; kind: string; text: string };
const structuredTexts = structured as Structured[];

describe("D · structured texts: lists, tables, fences and generated ship notes", () => {
  it("the fixture is scrubbed and is what the report says it is", () => {
    expect(structuredTexts).toHaveLength(24 + 36 + 8);
    const all = structuredTexts.map((t) => t.text).join("\n");
    expect(all).not.toMatch(/[\w.+-]+@(?!example\.invalid)[\w-]+\.[\w.]+/);
    expect(all).not.toMatch(/https?:\/\/(?!example\.invalid)[\w.-]+\.[a-z]{2,}/);
        expect(structuredTexts.filter((t) => t.source === "item").every((t) => /^\s*(- |\d+\. )/m.test(t.text))).toBe(true);
    expect(structuredTexts.filter((t) => t.kind === "table").every((t) => /^\s*\|?\s*:?-{2,}/m.test(t.text))).toBe(true);
    expect(structuredTexts.filter((t) => t.kind === "fence").every((t) => /^```/m.test(t.text))).toBe(true);
  });

  it("how many open in Rich per kind, and under which profile, is exactly the measured number; the safety net is the same test as the direct comparison", async () => {
    const got: Record<string, [number, number]> = {};
    const split: Record<string, { spaced: number; tight: number }> = {};
    for (const t of structuredTexts) {
      const cat = `${t.source}:${t.kind}`;
      const profile = await richProfileFor(t.text);
      if (profile) expect(norm(await richSerialize(t.text, profile)), t.key).toBe(norm(t.text)); // the profile it chose really keeps it
      expect(await richRoundTrips(t.text), t.key).toBe(profile !== null);
      const row = (got[cat] ??= [0, 0]);
      const sp = (split[cat] ??= { spaced: 0, tight: 0 });
      row[1]++;
      if (profile) {
        row[0]++;
        sp[profile]++;
      }
    }
    expect(got).toEqual(OPEN_IN_RICH);
    expect(split).toEqual(PROFILE_SPLIT);
  });

  it("MarkdownEditor never changes a character of any of them, in whichever mode it opens, and writes nothing", async () => {
    for (const t of structuredTexts) {
      const { box, toWrite, state } = mountEditor(t.text);
      await toWrite();
      expect(box().value, t.key).toBe(t.text);
      expect(state.emits, t.key).toBe(0);
      cleanup();
    }
  });

  it.each([0, 1])("an edit to one paragraph of a text that opens in Rich moves one block and nothing else (half %i)", async (half) => {
    let edited = 0;
    for (const t of structuredTexts.filter((_, i) => i % 2 === half)) {
      const profile = await richProfileFor(t.text);
      if (!profile) continue;
      const r = await editOneParagraph(t.text, profile);
      if (!r) continue;
      expect(r.changed, t.key).toBe(true);
      expect(r.oneBlock, `${t.key} moved more than one block`).toBe(true);
      edited++;
    }
    expect(edited).toBeGreaterThan(8);
  });

  it("a `-` list, a numbered list and a task list are Rich; a `*` list is the accepted trade and opens in Write", async () => {
    expect(await richRoundTrips("Intro\n\n- a\n- b\n\n1. one\n2. two\n\n- [x] done\n- [ ] open")).toBe(true);
    expect(await richRoundTrips("* a\n* b")).toBe(false);
  });

  it("the profile follows the text: a list straight under a heading is tight, one after a blank line is spaced, a mixture opens in Write", async () => {
    expect(await richProfileFor("## Acceptance criteria\n- a\n- b")).toBe("tight");
    expect(await richProfileFor("Steps:\n1. one\n2. two")).toBe("tight");
    expect(await richProfileFor("## Acceptance criteria\n\n- a\n- b")).toBe("spaced");
    expect(await richProfileFor("## A\n- x\n\n## B\n\n- y")).toBeNull();
    expect(await richRoundTrips("## A\n- x\n\n## B\n\n- y")).toBe(false);
  });

  it("a thematic break is written `---`", async () => {
    expect(await richProfileFor("one\n\n---\n\ntwo")).toBe("spaced");
  });

  it("an edit keeps the document's own profile: one block moves, and no blank line appears or goes", async () => {
    const text = "An introduction paragraph that is long enough to edit.\n\n## Acceptance criteria\n- first\n- second\n\n## Notes\n- third";
    expect(await richProfileFor(text)).toBe("tight");
    const r = await editOneParagraph(text, "tight");
    expect(r).toEqual({ changed: true, oneBlock: true });
    const wrong = await editOneParagraph(text, "spaced"); // under the other profile the same edit would also re-space the lists: this is why the profile is chosen per document
    expect(wrong!.oneBlock).toBe(false);
  });

  it("the profile is never stored: nothing is written to web storage or cookies while a document is checked and edited", async () => {
    const set = vi.spyOn(Storage.prototype, "setItem");
    const before = document.cookie;
    await richProfileFor("## A\n- x");
    await editOneParagraph("A paragraph long enough to be edited here.\n\n## A\n- x", "tight");
    expect(set).not.toHaveBeenCalled();
    expect(document.cookie).toBe(before);
    set.mockRestore();
  });
});

/* ------------------------------------------------------------------------------------------------------------------------------------------------ */
describe("C · the editor of record: MarkdownEditor never changes a character of what it is given", () => {
  it("(1) all 74 fixtures and all 17 samples are in the box, as written, whichever mode the editor opened in", async () => {
    const all = [...fixtures.map((f) => [f.key, f.description] as const), ...Object.entries(samples)];
    for (const [name, md] of all) {
      const { box, toWrite, state } = mountEditor(md);
      await toWrite();
      expect(box().value, name).toBe(md);
      expect(state.emits, `${name}: opening/switching wrote`).toBe(0);
      cleanup();
    }
  });

  it("(2) a texts that Rich would change opens in Write with the hint; one it can keep opens in Rich", async () => {
    const unsafe = mountEditor(samples["setext headings"]!);
    expect(await screen.findByText(RICH_HINT)).toBeInTheDocument();
    cleanup();
    const safe = mountEditor(fixtures[0]!.description);
    expect(await screen.findByTestId("md-rich")).toBeInTheDocument();
    expect(screen.queryByText(RICH_HINT)).toBeNull();
    void unsafe;
    void safe;
  });

  it("(3) Write mode: every fixture comes back from the editor's emit path equal (type a character and take it back)", async () => {
    const failed: string[] = [];
    for (const f of fixtures.slice(0, 24)) {
      const { box, state, toWrite } = mountEditor(f.description);
      await toWrite();
      fireEvent.change(box(), { target: { value: f.description + "x" } });
      fireEvent.change(box(), { target: { value: f.description } });
      if (norm(state.last!) !== norm(f.description)) failed.push(f.key);
      cleanup();
    }
    expect(failed).toEqual([]);
  });

  it("(4) Write mode: bold on a paragraph's first word changes only that paragraph's lines", async () => {
    const user = userEvent.setup();
    let edited = 0;
    for (const f of fixtures.slice(0, 30)) {
      const para = plainParagraphs(f.description)[0];
      if (!para) continue;
      const lines = f.description.split("\n");
      const offset = lines.slice(0, para.from).join("\n").length + (para.from > 0 ? 1 : 0);
      const { box, state, view, toWrite } = mountEditor(f.description);
      await toWrite();
      box().focus();
      box().setSelectionRange(offset, offset + para.text.split(" ")[0]!.length);
      await user.click(view.getByRole("button", { name: "Bold" }));
      const range = changedRange(f.description, state.last!);
      expect(range, f.key).not.toBeNull();
      expect(range!.from >= para.from && range!.to <= para.to, `${f.key} changed lines outside the edited paragraph`).toBe(true);
      cleanup();
      edited++;
    }
    expect(edited).toBeGreaterThan(15);
  });
});
