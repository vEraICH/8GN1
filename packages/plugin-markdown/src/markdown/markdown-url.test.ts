import { describe, expect, it } from "vitest";
import { editorLinkUrl, safeMarkdownUrl } from "./markdown-url";

describe("editorLinkUrl · what the rich editor may hold in a link", () => {
  it("keeps what the reader keeps", () => {
    for (const ok of ["https://example.com/a?b=1", "http://example.com", "mailto:a@example.com", "#top"]) expect(editorLinkUrl(ok), ok).toBe(ok);
  });

  it("keeps a relative reference as written (the reader draws it as words; it cannot run script)", () => {
    for (const rel of ["docs/guide/x.md", "/settings", "./a", "../b", "page.html#frag", "?q=1"]) expect(editorLinkUrl(rel), rel).toBe(rel);
  });

  it("refuses every scheme the reader refuses, in every spelling the URL parser reads as one", () => {
    for (const bad of [
      "javascript:alert(1)", "JaVaScRiPt:alert(1)", " javascript:alert(1)", "java\nscript:alert(1)", "java\tscript:alert(1)", "\u0001javascript:1",
      "data:text/html;base64,AAAA", "vbscript:msgbox(1)", "file:///etc/passwd", "tel:+10000000", "ftp://example.com/f", "blob:https://x/y",
    ]) expect(editorLinkUrl(bad), JSON.stringify(bad)).toBe("");
  });

  it("refuses a protocol-relative URL (it names another site) and an empty one", () => {
    for (const bad of ["//evil.example/x", "\\\\evil.example/x", "/\\evil.example", "", "   "]) expect(editorLinkUrl(bad), JSON.stringify(bad)).toBe("");
  });

  it("never keeps anything safeMarkdownUrl would not, except a scheme-less relative reference", () => {
    for (const u of ["javascript:1", "data:text/plain,1", "ftp://x", "a/b", "/a"]) {
      const kept = editorLinkUrl(u) !== "";
      const reader = safeMarkdownUrl(u) !== "";
      if (kept && !reader) expect(() => new URL(u)).toThrow(); // only a relative reference is kept beyond the reader's rule
    }
  });
});
