// The editor in a project that has not installed `@milkdown/kit`. The vitest config makes the package missing for this file only.
import * as React from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Markdown, MarkdownEditor } from "@8gn1/plugin-markdown";

const LEVELS = ["error", "warn", "info", "log", "debug"] as const;
let said: unknown[][] = [];
beforeEach(() => {
  said = [];
  for (const level of LEVELS) vi.spyOn(console, level).mockImplementation((...words) => void said.push(words));
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.resetModules();
  expect(said).toEqual([]); // nothing is logged, in any test here
});

function Host({ initial = "", onChange, Editor = MarkdownEditor }: { initial?: string; onChange?: (v: string) => void; Editor?: typeof MarkdownEditor }) {
  const [value, setValue] = React.useState(initial);
  return (
    <Editor
      aria-label="Description"
      id="description"
      value={value}
      onChange={(next) => {
        onChange?.(next);
        setValue(next);
      }}
    />
  );
}
const button = (name: string) => screen.getByRole("button", { name });
/** The switches at the right end of the row. Without the engine there is Preview, and no MD. */
const switches = () => screen.queryAllByRole("button", { name: /^(Preview|Markdown)$/ }).map((b) => b.textContent);
const box = () => screen.getByRole("textbox", { name: "Description" }) as HTMLTextAreaElement;

describe("MarkdownEditor without the rich engine", () => {
  it("really has no engine here", async () => {
    await expect(import("@milkdown/kit/core")).rejects.toThrow("@milkdown/kit/core");
  });

  // First, because it needs the page as it is before any editor has asked for the engine.
  it("is the Markdown mode with Preview, has no MD, and shows nothing as broken", async () => {
    render(<Host initial="The map **predates** the new quay." />);
    await waitFor(() => expect(switches()).toEqual(["Preview"]));
    expect(button("Preview")).toHaveAttribute("aria-pressed", "false");
    expect(box()).toHaveValue("The map **predates** the new quay.");
    expect(box()).toHaveAttribute("id", "description");
    expect(screen.getByRole("toolbar", { name: "Formatting" })).toBeInTheDocument();
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByText(/rich/i)).toBeNull();
  });

  it("the next editor on the page never shows Rich", () => {
    render(<Host />);
    expect(switches()).toEqual(["Preview"]);
    expect(screen.queryByText("Loading editor…")).toBeNull();
  });

  it("writes, formats and previews, and opening it writes nothing", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Host initial="say hello" onChange={onChange} />);
    expect(onChange).not.toHaveBeenCalled();
    box().focus();
    box().setSelectionRange(4, 9);
    await user.click(screen.getByRole("button", { name: "Bold" }));
    expect(onChange).toHaveBeenLastCalledWith("say **hello**");
    await user.click(button("Preview"));
    expect(document.querySelector("strong")).toHaveTextContent("hello");
    await user.click(button("Preview"));
    fireEvent.change(box(), { target: { value: "* a\n* b" } });
    // Longer than the wait before a text is checked again: still no Rich and no note about it.
    await new Promise((done) => setTimeout(done, 400));
    expect(switches()).toEqual(["Preview"]);
    expect(screen.queryByRole("status")).toBeNull();
    expect(box()).toHaveValue("* a\n* b");
  });

  it("pressing MD in the moment before the page knows leaves a person with the text, and no note", async () => {
    vi.resetModules(); // a page that has not asked yet
    const { MarkdownEditor: Fresh } = await import("@8gn1/plugin-markdown");
    render(<Host initial="text" Editor={Fresh} />);
    fireEvent.click(button("Markdown (MD)"));
    await waitFor(() => expect(switches()).toEqual(["Preview"]));
    await act(async () => {});
    expect(screen.queryByRole("status")).toBeNull();
    expect(box()).toHaveValue("text");
  });

  it("a page made on a server starts without a complaint", async () => {
    // The server does not know, so it draws Rich. The page already knows, and must still accept what the server drew.
    const page = document.createElement("div");
    document.body.append(page);
    page.innerHTML = renderToString(<Host initial="text" />);
    // This "server" has a DOM, which a real one has not, and React 18 remarks on that. The real one is in server-render.test.tsx.
    said = said.filter(([words]) => !String(words).includes("useLayoutEffect does nothing on the server"));
    expect(page.textContent).toContain("MD"); // the server draws the row of Rich, off
    const root = await act(async () => hydrateRoot(page, <Host initial="text" />));
    await waitFor(() => expect([...page.querySelectorAll("[aria-pressed]")].map((b) => b.textContent)).toEqual(["Preview"]));
    await act(async () => root.unmount());
    page.remove();
  });

  it("Markdown is not touched by it", () => {
    render(<Markdown>**bold**</Markdown>);
    expect(document.querySelector("strong")).toHaveTextContent("bold");
  });
});
