// @vitest-environment node
// A server has no DOM. This renders there, as a server does, and holds that nothing is logged.
// React 19 never warns here; React 18 does, so `pnpm test:plugins:react18` is what gives this its teeth.
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MarkdownEditor } from "../src/markdown-editor/markdown-editor";

describe("server render", () => {
  it("MarkdownEditor logs nothing", () => {
    expect(typeof document).toBe("undefined");
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const warnings = vi.spyOn(console, "warn").mockImplementation(() => {});
    renderToString(<MarkdownEditor value="a" onChange={() => {}} aria-label="Note" />);
    expect(errors).not.toHaveBeenCalled();
    expect(warnings).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });
});
