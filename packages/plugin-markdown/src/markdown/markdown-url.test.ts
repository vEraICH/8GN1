import { describe, expect, it } from "vitest";
import { editorLinkUrl, safeMarkdownUrl, typedLinkUrl } from "./markdown-url";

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

describe("typedLinkUrl · the address a person types in the rich editor", () => {
  it.each([
    ["example.com", "https://example.com"],
    ["  www.example.com/a?b=1#c  ", "https://www.example.com/a?b=1#c"],
    ["example.com:8080", "https://example.com:8080"],
    ["localhost:3000/x", "https://localhost:3000/x"],
    ["a.person@example.com", "mailto:a.person@example.com"],
    ["localhost/x", "https://localhost/x"],
  ])("adds what is missing: %j is %j", (typed, made) => {
    expect(typedLinkUrl(typed)).toBe(made);
  });

  it.each(["https://example.com/a", "HTTPS://Example.com", "http://example.com", "mailto:a@example.com", "#top", "/settings", "./guide.md", "../b", "docs/guide/x.md"])("keeps %j as typed", (typed) => {
    expect(typedLinkUrl(typed)).toBe(typed);
  });

  it.each([
    "javascript:alert(1)", "JaVaScRiPt:alert(1)", "  javascript:alert(1)", "java script:alert(1)", "java\tscript:alert(1)", "java\nscript:alert(1)", "javascript :alert(1)",
    "\u0001javascript:alert(1)", "javascript:1", "javascript://example.com/%0Aalert(1)", "data:text/html,<b>x</b>", "DATA:text/html;base64,AAAA", "vbscript:x", "file:///etc/passwd",
    "tel:+10000000", "ftp://example.com", "blob:https://x/y", "\uff4aavascript:alert(1)", "//example.com", "\\\\example.com", "/\\example.com",
    "two words", "https://exa mple.com", "https://example.com/my file.pdf", "https://", "", "   ",
  ])("refuses %j", (typed) => {
    expect(typedLinkUrl(typed)).toBe("");
  });
});
