import * as React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { written, writtenInRich } from "../written-text";
import { MarkdownEditor, RICH_HINT } from "./markdown-editor";
import { table as TableSample } from "./markdown-editor.samples";

function Host({ initial = "", onChange, onKeyDown }: { initial?: string; onChange?: (v: string) => void; onKeyDown?: React.KeyboardEventHandler<HTMLElement> }) {
  const [v, setV] = React.useState(initial);
  return (
    <MarkdownEditor
      aria-label="Description"
      value={v}
      onChange={(n) => {
        onChange?.(n);
        setV(n);
      }}
      onKeyDown={onKeyDown}
    />
  );
}
/** The editor opens in Rich when it can; these tests are about the Write mode, so they open it. */
async function openWrite(user = userEvent.setup()) {
  await user.click(screen.getByRole("tab", { name: "Write" }));
  return user;
}
const box = () => screen.getByRole("textbox", { name: "Description" }) as HTMLTextAreaElement;
const select = (from: number, to: number) => {
  box().focus();
  box().setSelectionRange(from, to);
};

describe("MarkdownEditor", () => {
  it("is Rich / Write / Preview, with a formatting toolbar in Write", async () => {
    render(<Host />);
    expect(screen.getByRole("tab", { name: "Rich" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Preview" })).toBeInTheDocument();
    await openWrite();
    expect(screen.getByRole("tab", { name: "Write" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("toolbar", { name: "Formatting" })).toBeInTheDocument();
    for (const name of ["Bold", "Italic", "Code", "Link", "Heading", "Bulleted list", "Numbered list", "Task list", "Quote", "Code block", "Table"]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
  });

  it("typing emits the text as typed", async () => {
    const onChange = vi.fn();
    render(<Host onChange={onChange} />);
    await openWrite();
    fireEvent.change(box(), { target: { value: "hello *world*" } });
    expect(onChange).toHaveBeenLastCalledWith("hello *world*");
  });

  it("the toolbar wraps the selection and leaves it selected, and a second press undoes it", async () => {
    const user = userEvent.setup();
    render(<Host initial="say hello now" />);
    await openWrite(user);
    select(4, 9);
    await user.click(screen.getByRole("button", { name: "Bold" }));
    expect(box().value).toBe("say **hello** now");
    expect(box().selectionStart).toBe(6);
    expect(box().selectionEnd).toBe(11);
    await user.click(screen.getByRole("button", { name: "Bold" }));
    expect(box().value).toBe("say hello now");
  });

  it("list, quote and heading buttons prefix the selected lines only", async () => {
    const user = userEvent.setup();
    render(<Host initial={"a\nb\nc"} />);
    await openWrite(user);
    select(2, 3);
    await user.click(screen.getByRole("button", { name: "Bulleted list" }));
    expect(box().value).toBe("a\n- b\nc");
    await user.click(screen.getByRole("button", { name: "Quote" }));
    expect(box().value).toBe("a\n> - b\nc");
  });

  it("Ctrl+B and Ctrl+I format the selection", async () => {
    const user = userEvent.setup();
    render(<Host initial="word" />);
    await openWrite(user);
    select(0, 4);
    await user.keyboard("{Control>}b{/Control}");
    expect(box().value).toBe("**word**");
    select(2, 6);
    await user.keyboard("{Control>}i{/Control}");
    expect(box().value).toBe("**_word_**");
  });

  it("the / menu inserts a block as text, filters as you type, and closes on Escape", async () => {
    const user = userEvent.setup();
    render(<Host initial={"intro\n"} />);
    await openWrite(user);
    box().focus();
    box().setSelectionRange(6, 6);
    await user.keyboard("/");
    expect(screen.getByRole("listbox", { name: "Insert a block" })).toBeInTheDocument();
    await user.keyboard("ta");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(expect.arrayContaining([expect.stringContaining("Task list"), expect.stringContaining("Table")]));
    await user.keyboard("{ArrowDown}{Enter}");
    expect(box().value).toBe("intro\n\n| Column | Column |\n| ------ | ------ |\n| Cell   | Cell   |");
    expect(screen.queryByRole("listbox")).toBeNull();

    await user.clear(box());
    await user.keyboard("/");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(box().value).toBe("/");
  });

  it("a slash in the middle of a line is just a slash", async () => {
    const user = userEvent.setup();
    render(<Host />);
    await openWrite(user);
    box().focus();
    await user.keyboard("a/b http://x");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(box().value).toBe("a/b http://x");
  });

  it("a paste inserts plain text only: HTML is never stored", async () => {
    render(<Host initial="ab" />);
    await openWrite();
    select(1, 1);
    fireEvent.paste(box(), { clipboardData: { getData: (t: string) => (t === "text/plain" ? "PLAIN" : "<b>RICH</b><script>x</script>") } });
    expect(box().value).toBe("aPLAINb");
    select(0, 0);
    fireEvent.paste(box(), { clipboardData: { getData: (t: string) => (t === "text/html" ? "<p>only <i>html</i></p>" : "") } });
    expect(box().value).toBe("only htmlaPLAINb");
    expect(box().value).not.toContain("<");
  });

  it("Preview draws the text with the safe renderer; empty text says so; switching tabs never calls onChange", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Host initial={"**bold** and <img src=x onerror=alert(1)> [x](javascript:alert(1))"} onChange={onChange} />);
    await user.click(screen.getByRole("tab", { name: "Preview" }));
    expect(document.querySelector("strong")).toHaveTextContent("bold");
    expect(document.querySelector("img")).toBeNull();
    expect(document.querySelector("a")).toBeNull();
    expect(screen.queryByRole("toolbar")).toBeNull();
    await user.click(screen.getByRole("tab", { name: "Write" }));
    expect(box().value).toContain("**bold**");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("an empty value previews as 'Nothing to preview yet.'", async () => {
    const user = userEvent.setup();
    render(<Host />);
    await user.click(screen.getByRole("tab", { name: "Preview" }));
    expect(screen.getByText("Nothing to preview yet.")).toBeInTheDocument();
  });

  it("passes keys it did not use (Ctrl+Enter, Escape with no menu) to the caller", async () => {
    const user = userEvent.setup();
    const onKeyDown = vi.fn();
    render(<Host onKeyDown={onKeyDown} />);
    await openWrite(user);
    box().focus();
    await user.keyboard("{Control>}{Enter}{/Control}{Escape}");
    expect(onKeyDown.mock.calls.map((c) => (c[0] as React.KeyboardEvent).key)).toEqual(expect.arrayContaining(["Enter", "Escape"]));
  });

  it("a disabled editor disables the box and the toolbar", async () => {
    render(<MarkdownEditor aria-label="Description" value="x" onChange={() => {}} disabled />);
    await openWrite();
    expect(box()).toBeDisabled();
    expect(screen.getByRole("button", { name: "Bold" })).toBeDisabled();
  });

  /* ---- Rich mode and the per-document safety net ---- */

  it("a text the rich editor can hand back unchanged opens in Rich, with no hint, and opening it writes nothing", async () => {
    const onChange = vi.fn();
    render(<Host initial={"# Title\n\nHello **world**"} onChange={onChange} />);
    expect(await screen.findByTestId("md-rich")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Rich" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("status")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("a text the rich editor would change (a known failing fixture) opens in Write with the one-line hint, Rich stays off, and the text is untouched", async () => {
    const onChange = vi.fn();
    const text = "Title\n=====\n\n- one\n- two\n\n|a|b|\n|-|-|\n|1|2|";
    render(<Host initial={text} onChange={onChange} />);
    expect(await screen.findByText(RICH_HINT)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Write" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Rich" })).toBeDisabled();
    expect(screen.queryByTestId("md-rich")).toBeNull();
    expect(box().value).toBe(text);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("editing a text in Write so the rich editor can keep it turns Rich back on; editing it back off turns it off again", async () => {
    const user = userEvent.setup();
    render(<Host initial={"* a\n* b"} />);
    await screen.findByText(RICH_HINT);
    fireEvent.change(box(), { target: { value: "- a\n- b" } });
    await waitFor(() => expect(screen.getByRole("tab", { name: "Rich" })).not.toBeDisabled());
    await user.click(screen.getByRole("tab", { name: "Rich" }));
    expect(await screen.findByTestId("md-rich")).toBeInTheDocument();
    expect(screen.queryByText(RICH_HINT)).toBeNull();
    await user.click(screen.getByRole("tab", { name: "Write" }));
    fireEvent.change(box(), { target: { value: "Title\n=====" } });
    await waitFor(() => expect(screen.getByRole("tab", { name: "Rich" })).toBeDisabled());
  });

  it("a list straight under a heading (the tight habit) opens in Rich with no hint; a text that mixes both habits opens in Write with it", async () => {
    const onChange = vi.fn();
    const { unmount } = render(<Host initial={"## Acceptance criteria\n- a\n- b"} onChange={onChange} />);
    expect(await screen.findByTestId("md-rich")).toBeInTheDocument();
    expect(screen.queryByText(RICH_HINT)).toBeNull();
    unmount();
    render(<Host initial={"## A\n- x\n\n## B\n\n- y"} onChange={onChange} />);
    expect(await screen.findByText(RICH_HINT)).toBeInTheDocument();
    expect(box().value).toBe("## A\n- x\n\n## B\n\n- y");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("switching Rich -> Write -> Preview -> Rich writes nothing", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Host initial={"# Title\n\ntext"} onChange={onChange} />);
    await screen.findByTestId("md-rich");
    await user.click(screen.getByRole("tab", { name: "Write" }));
    await user.click(screen.getByRole("tab", { name: "Preview" }));
    await user.click(screen.getByRole("tab", { name: "Rich" }));
    await screen.findByTestId("md-rich");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("typing in Rich emits the markdown (a string) for the caller to hold", async () => {
    const onChange = vi.fn();
    render(<Host initial={"hello"} onChange={onChange} />);
    // The frame is drawn before the box inside it, so wait for the box itself (#417).
    const rich = await screen.findByTestId("md-rich");
    const editorEl = await within(rich).findByRole("textbox", { name: "Description" });
    expect(onChange).not.toHaveBeenCalled();
    // jsdom has no typing in a contenteditable: a paste of one line goes in as typed text does, at the cursor.
    fireEvent.paste(editorEl, { clipboardData: { getData: (type: string) => (type === "text/plain" ? "so " : "") } });
    expect(onChange).toHaveBeenLastCalledWith("so hello");
  });
});

describe("the rich editor's links", () => {
  it("are written in the brand colour's text shade", () => {
    expect(writtenInRich.a).toContain("[&_a]:text-accent-text");
  });
});

const richBox = async () => within(await screen.findByTestId("md-rich")).findByRole("textbox");

describe("the box of the rich editor", () => {
  it("is itself as high as `rows` says, not only the element around it (#158)", async () => {
    render(<MarkdownEditor aria-label="Description" value="short" onChange={() => {}} rows={6} />);
    expect(screen.getByRole("status")).toHaveStyle({ "--rich-rows": "6" }); // while it loads
    expect(screen.getByRole("status")).toHaveClass("min-h-[max(var(--rich-rows)*1lh,--spacing(13)-2px)]");
    const host = await screen.findByTestId("md-rich");
    expect(host).toHaveStyle({ "--rich-rows": "6" });
    const box = await within(host).findByRole("textbox");
    expect(box).toHaveClass("min-h-[max(var(--rich-rows)*1lh,--spacing(13)-2px)]", "box-content", "border", "whitespace-pre-wrap");
  });

  it("is a field: the focus ring, and on a phone the text step below which an iPhone zooms the page", async () => {
    render(<MarkdownEditor aria-label="Description" value="short" onChange={() => {}} />);
    expect(await richBox()).toHaveClass("focus-ring", "focus:border-primary", "text-body", "max-sm:text-title", "max-sm:[&_:is(h1,h2,h3)]:text-title!");
  });

  it("wears the look of written text, every class of it", async () => {
    render(<MarkdownEditor aria-label="Description" value="short" onChange={() => {}} />);
    expect(await richBox()).toHaveClass(...written.text.split(" "), ...Object.values(writtenInRich).join(" ").split(" "));
  });

  // Nothing around the engine's table scrolls. `break-words` does not let a column get narrower than its longest word, so a table left the box
  // and the page on a phone. The picture of the sample `table` shows it on a phone.
  it("lets the columns of a table get narrower than their words, and nothing inside takes that back", async () => {
    render(<MarkdownEditor aria-label="Description" value="short" onChange={() => {}} />);
    const rich = await richBox();
    expect(rich).toHaveClass("wrap-anywhere");
    expect(rich.className).not.toMatch(/break-words|wrap-break-word|wrap-normal/);
  });

  it("the sample `table` opens in Rich, so its picture shows the table and not its text", async () => {
    render(<TableSample />);
    expect(within(await richBox()).getAllByRole("columnheader")).toHaveLength(5);
  });
});

it("MarkdownEditor · writes its name on its element", () => {
  const { container } = render(<MarkdownEditor aria-label="Description" value="" onChange={() => {}} />);
  expect(container.querySelectorAll("[data-8gn1-markdown-editor]")).toHaveLength(1);
});
