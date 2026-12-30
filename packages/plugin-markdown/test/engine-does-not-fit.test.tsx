// An engine that is installed and does not fit, such as a much older version. The editor must say that Rich could not be loaded, and never blame the text.
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadEngineFirst } from "./load-engine";

const CORE = "@milkdown/kit/core";
const HISTORY = "@milkdown/kit/plugin/history";

loadEngineFirst();
beforeEach(() => vi.resetModules());
afterEach(() => {
  vi.doUnmock(CORE);
  vi.doUnmock(HISTORY);
  vi.resetModules();
});

/** An `Editor` that is made and then gives this parser. */
const editorWith = (parse: (text: string) => unknown) => {
  const made = { action: () => ({ parse, serialize: String }) };
  const maker = { config: () => maker, use: () => maker, create: async () => made };
  return { make: () => maker };
};

describe("an engine that does not fit", () => {
  it.each<[string, () => void]>([
    ["cannot be made", () => vi.doMock(CORE, async (original) => ({ ...(await original<object>()), Editor: { make: () => { throw new Error("no such part"); } } }))],
    ["is made and reads no text", () => vi.doMock(CORE, async (original) => ({ ...(await original<object>()), Editor: editorWith(() => { throw new Error("no parser for it"); }) }))],
    ["is made and gives another text back", () => vi.doMock(CORE, async (original) => ({ ...(await original<object>()), Editor: editorWith(() => "") }))],
    ["lacks a name that only the open editor uses", () => vi.doMock(HISTORY, () => ({ history: undefined }))],
  ])("%s: the editor says so, and opens in Markdown", async (_how, breakIt) => {
    breakIt();
    const { MarkdownEditor, RICH_HINT } = await import("../src/markdown-editor/markdown-editor");
    render(<MarkdownEditor aria-label="Description" value="plain words" onChange={() => {}} />);
    expect(await screen.findByText("The rich editor could not be loaded, so this opens as plain markdown.")).toBeInTheDocument();
    expect(screen.queryByText(RICH_HINT)).toBeNull();
    expect(screen.getByRole("button", { name: "Markdown (MD)" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Markdown (MD)" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("textbox", { name: "Description" })).toHaveValue("plain words");
  });
});
