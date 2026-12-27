// @vitest-environment node
// A server has no DOM. This renders there, as a server does, and holds that nothing is logged.
// React 19 never warns here; React 18 does, so `pnpm test:react18` is what gives this its teeth.
import * as React from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MarkdownEditor } from "../src/components/markdown-editor/markdown-editor";
import { ToasterProvider } from "../src/components/toaster/toaster";

describe("server render", () => {
  it.each([
    ["MarkdownEditor", <MarkdownEditor value="a" onChange={() => {}} aria-label="Note" />],
    ["ToasterProvider", <ToasterProvider>page</ToasterProvider>],
  ])("%s logs nothing", (_name, element) => {
    expect(typeof document).toBe("undefined");
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const warnings = vi.spyOn(console, "warn").mockImplementation(() => {});
    renderToString(element);
    expect(errors).not.toHaveBeenCalled();
    expect(warnings).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });
});
