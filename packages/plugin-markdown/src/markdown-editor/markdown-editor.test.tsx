import * as React from "react";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { loadEngineFirst } from "../../test/load-engine";
import { written, writtenInRich } from "../written-text";
import { MarkdownEditor, RICH_HINT } from "./markdown-editor";
import { table as TableSample } from "./markdown-editor.samples";

loadEngineFirst();
// The whole component too, with its toolbar asked for by role as the first test does: the first of each is slow.
beforeAll(async () => {
  const view = render(<MarkdownEditor aria-label="first" value="" onChange={() => {}} />);
  await within(await view.findByTestId("md-rich", {}, { timeout: 25_000 })).findByRole("textbox", {}, { timeout: 25_000 });
  within(view.getByRole("toolbar")).getAllByRole("button");
  view.unmount();
  view.container.remove();
}, 30_000);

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
const button = (name: string) => screen.getByRole("button", { name });
const md = () => button("Markdown (MD)");
/** The editor opens in Rich when it can; these tests are about the Markdown mode, so they open it. */
async function openMarkdown(user = userEvent.setup()) {
  if (md().getAttribute("aria-pressed") !== "true") await user.click(md());
  return user;
}
/** The names of the buttons in the row, left to right, and which of them are off. */
const row = () => within(screen.getByRole("toolbar", { name: "Formatting" })).getAllByRole("button");
const names = () => row().map((b) => b.getAttribute("aria-label") ?? b.textContent);
const off = () => row().filter((b) => (b as HTMLButtonElement).disabled).map((b) => b.getAttribute("aria-label") ?? b.textContent);
async function insert(block: string, user = userEvent.setup()) {
  await user.click(button("Insert"));
  await user.click(await screen.findByRole("menuitem", { name: block }));
}
const box = () => screen.getByRole("textbox", { name: "Description" }) as HTMLTextAreaElement;
const select = (from: number, to: number) => {
  box().focus();
  box().setSelectionRange(from, to);
};

describe("MarkdownEditor", () => {
  it("is one row in Rich, with the switch MD and no tabs: eight tools at rest, and the text", async () => {
    const { container } = render(<Host />);
    await waitFor(() => expect(off()).toEqual([]));
    expect(names()).toEqual(["Bold", "Italic", "Code", "Link", "Bulleted list", "Numbered list", "Insert", "Markdown (MD)"]);
    expect(md()).toHaveTextContent("MD");
    expect(md()).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.queryByRole("tab")).toBeNull();
    await within(await screen.findByTestId("md-rich")).findByRole("textbox");
    // What the look count takes for a thing to press. "More" is in the page, out of sight, until the row does not fit.
    expect(container.querySelectorAll('button:not([hidden] button), a[href], input, textarea, [role="textbox"]')).toHaveLength(9);
  });

  it("in Markdown mode has Preview besides, and MD says it is on; a second press goes back to Rich", async () => {
    const user = userEvent.setup();
    render(<Host initial="plain words" />);
    await openMarkdown(user);
    expect(names()).toEqual(["Bold", "Italic", "Code", "Link", "Bulleted list", "Numbered list", "Insert", "Preview", "Markdown (MD)"]);
    expect(md()).toHaveAttribute("aria-pressed", "true");
    expect(button("Preview")).toHaveAttribute("aria-pressed", "false");
    await user.click(md());
    expect(await screen.findByTestId("md-rich")).toBeInTheDocument();
    expect(md()).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("button", { name: "Preview" })).toBeNull();
  });

  it("Insert opens a menu of the five blocks, each with a drawing and a word", async () => {
    const user = userEvent.setup();
    render(<Host />);
    await openMarkdown(user);
    expect(button("Insert")).toHaveAttribute("aria-haspopup", "menu");
    await user.click(button("Insert"));
    const items = await screen.findAllByRole("menuitem");
    expect(items.map((i) => i.textContent)).toEqual(["Heading", "Quote", "Code block", "Table", "Task list"]);
    for (const item of items) expect(item.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it.each([
    ["Heading", "## say"],
    ["Quote", "> say"],
    ["Code block", "```\n\n```\n\nsay"],
    ["Table", "| Column | Column |\n| ------ | ------ |\n| Cell   | Cell   |\n\nsay"],
    ["Task list", "- [ ] say"],
  ])("%s from the menu writes it at the cursor, and the focus is in the text", async (block, written) => {
    render(<Host initial="say" />);
    const user = await openMarkdown();
    select(0, 0);
    await insert(block, user);
    expect(box().value).toBe(written);
    expect(document.activeElement).toBe(box());
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("typing emits the text as typed", async () => {
    const onChange = vi.fn();
    render(<Host onChange={onChange} />);
    await openMarkdown();
    fireEvent.change(box(), { target: { value: "hello *world*" } });
    expect(onChange).toHaveBeenLastCalledWith("hello *world*");
  });

  it("the toolbar wraps the selection and leaves it selected, and a second press undoes it", async () => {
    const user = userEvent.setup();
    render(<Host initial="say hello now" />);
    await openMarkdown(user);
    select(4, 9);
    await user.click(button("Bold"));
    expect(box().value).toBe("say **hello** now");
    expect(box().selectionStart).toBe(6);
    expect(box().selectionEnd).toBe(11);
    await user.click(button("Bold"));
    expect(box().value).toBe("say hello now");
  });

  it("the lists and Quote prefix the selected lines only", async () => {
    const user = userEvent.setup();
    render(<Host initial={"a\nb\nc"} />);
    await openMarkdown(user);
    select(2, 3);
    await user.click(button("Bulleted list"));
    expect(box().value).toBe("a\n- b\nc");
    await insert("Quote", user);
    expect(box().value).toBe("a\n> - b\nc");
  });

  it("Ctrl+B and Ctrl+I format the selection", async () => {
    const user = userEvent.setup();
    render(<Host initial="word" />);
    await openMarkdown(user);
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
    await openMarkdown(user);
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
    await openMarkdown(user);
    box().focus();
    await user.keyboard("a/b http://x");
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(box().value).toBe("a/b http://x");
  });

  it("a paste inserts plain text only: HTML is never stored", async () => {
    render(<Host initial="ab" />);
    await openMarkdown();
    select(1, 1);
    // With plain text on the clipboard the paste is the browser's own (jsdom has none): a text box takes no HTML, and
    // what the browser then writes, and takes back, is in packages/ui/screenshots/editor-tools.spec.ts.
    expect(fireEvent.paste(box(), { clipboardData: { getData: (t: string) => (t === "text/plain" ? "PLAIN" : "<b>RICH</b><script>x</script>") } })).toBe(true);
    select(0, 0);
    fireEvent.paste(box(), { clipboardData: { getData: (t: string) => (t === "text/html" ? "<p>only <i>html</i></p>" : "") } });
    expect(box().value).toBe("only htmlab");
    expect(box().value).not.toContain("<");
  });

  it("a paste with no text in it, such as of a picture, writes over nothing", async () => {
    render(<Host initial="old words" />);
    await openMarkdown();
    select(0, 3);
    fireEvent.paste(box(), { clipboardData: { getData: () => "" } });
    expect(box().value).toBe("old words");
  });

  it("a paste longer than `maxLength` allows is not cut: the editor writes it, as it did", async () => {
    render(<MarkdownEditor aria-label="Description" value="ab" maxLength={3} onChange={() => {}} />);
    await openMarkdown();
    select(1, 1);
    expect(fireEvent.paste(box(), { clipboardData: { getData: () => "long" } })).toBe(false);
  });

  it("Preview draws the text with the safe renderer, turns the tools off and never calls onChange", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Host initial={"**bold** and <img src=x onerror=alert(1)> [x](javascript:alert(1))"} onChange={onChange} />);
    await openMarkdown(user);
    await user.click(button("Preview"));
    expect(button("Preview")).toHaveAttribute("aria-pressed", "true");
    const preview = screen.getByRole("group", { name: "Preview" });
    expect(preview.querySelector("strong")).toHaveTextContent("bold");
    expect(preview.querySelector("img")).toBeNull();
    expect(preview.querySelector("a")).toBeNull();
    expect(off()).toEqual(["Bold", "Italic", "Code", "Link", "Bulleted list", "Numbered list", "Insert"]);
    expect(screen.queryByRole("textbox")).toBeNull();
    await user.click(button("Preview"));
    expect(off()).toEqual([]);
    expect(box().value).toContain("**bold**");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("an empty value previews as 'Nothing to preview yet.'", async () => {
    const user = userEvent.setup();
    render(<Host />);
    await openMarkdown(user);
    await user.click(button("Preview"));
    expect(screen.getByText("Nothing to preview yet.")).toBeInTheDocument();
  });

  it("passes keys it did not use (Ctrl+Enter, Escape with no menu) to the caller", async () => {
    const user = userEvent.setup();
    const onKeyDown = vi.fn();
    render(<Host onKeyDown={onKeyDown} />);
    await openMarkdown(user);
    box().focus();
    await user.keyboard("{Control>}{Enter}{/Control}{Escape}");
    expect(onKeyDown.mock.calls.map((c) => (c[0] as React.KeyboardEvent).key)).toEqual(expect.arrayContaining(["Enter", "Escape"]));
  });

  it("a disabled editor has its box and its tools off; MD and Preview still show the text", async () => {
    render(<MarkdownEditor aria-label="Description" value="x" onChange={() => {}} disabled />);
    await openMarkdown();
    expect(box()).toBeDisabled();
    expect(off()).toEqual(["Bold", "Italic", "Code", "Link", "Bulleted list", "Numbered list", "Insert"]);
  });

  /* ---- Rich mode and the per-document safety net ---- */

  it("a text the rich editor can hand back unchanged opens in Rich, with no hint, and opening it writes nothing", async () => {
    const onChange = vi.fn();
    render(<Host initial={"# Title\n\nHello **world**"} onChange={onChange} />);
    expect(await screen.findByTestId("md-rich")).toBeInTheDocument();
    expect(md()).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("status")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("a text the rich editor would change (a known failing fixture) opens in Markdown with its line; MD is on, cannot be turned off and says why", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const text = "Title\n=====\n\n- one\n- two\n\n|a|b|\n|-|-|\n|1|2|";
    render(<Host initial={text} onChange={onChange} />);
    const line = await screen.findByText(RICH_HINT);
    expect(md()).toHaveAttribute("aria-pressed", "true");
    expect(md()).toHaveAttribute("aria-disabled", "true");
    expect(md()).not.toBeDisabled(); // it stays in the row, to be reached and heard
    expect(md()).toHaveAccessibleDescription(RICH_HINT);
    expect(line).toHaveAttribute("role", "status");
    act(() => md().focus());
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Markdown: Rich would change this text");
    await user.click(md());
    await user.keyboard("{Enter} ");
    expect(md()).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByTestId("md-rich")).toBeNull();
    expect(box().value).toBe(text);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("editing the text so the rich editor can keep it frees MD again; editing it back locks it", async () => {
    const user = userEvent.setup();
    render(<Host initial={"* a\n* b"} />);
    await screen.findByText(RICH_HINT);
    fireEvent.change(box(), { target: { value: "- a\n- b" } });
    await waitFor(() => expect(md()).not.toHaveAttribute("aria-disabled"));
    expect(screen.queryByText(RICH_HINT)).toBeNull();
    await user.click(md());
    expect(await screen.findByTestId("md-rich")).toBeInTheDocument();
    expect(screen.queryByText(RICH_HINT)).toBeNull();
    await user.click(md());
    fireEvent.change(box(), { target: { value: "Title\n=====" } });
    await waitFor(() => expect(md()).toHaveAttribute("aria-disabled", "true"));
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

  it("switching Rich -> Markdown -> Preview -> Rich writes nothing", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Host initial={"# Title\n\ntext"} onChange={onChange} />);
    await screen.findByTestId("md-rich");
    await user.click(md());
    await user.click(button("Preview"));
    await user.click(md());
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
    expect(screen.getByRole("status")).toHaveClass("min-h-[max(var(--rich-rows)*1lh,--spacing(13))]");
    const host = await screen.findByTestId("md-rich");
    expect(host).toHaveStyle({ "--rich-rows": "6" });
    const box = await within(host).findByRole("textbox");
    expect(box).toHaveClass("min-h-[max(var(--rich-rows)*1lh,--spacing(13))]", "box-content", "whitespace-pre-wrap");
  });

  it("has no border of its own: the frame around the tools and the text takes the focus ring", async () => {
    const { container } = render(<MarkdownEditor aria-label="Description" value="short" onChange={() => {}} />);
    const rich = await richBox();
    expect(rich).toHaveClass("outline-none", "text-body", "max-sm:text-title", "max-sm:[&_:is(h1,h2,h3)]:text-title!");
    expect(rich.className).not.toMatch(/(^| )border( |$)|focus-ring/);
    const frame = container.querySelector("[data-8gn1-markdown-editor] > div")!;
    expect(frame).toHaveClass("border", "border-border-strong", "has-[[data-editor-text]:focus-within]:outline-2");
    expect(frame.querySelector('[role="toolbar"]')).not.toBeNull();
    expect(rich.closest("[data-editor-text]")?.parentElement).toBe(frame);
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

describe("the row of tools · keys", () => {
  const focused = () => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent;
  const stops = () => row().filter((b) => b.tabIndex === 0).map((b) => b.getAttribute("aria-label") ?? b.textContent);

  async function inMarkdown() {
    render(<Host initial="word" />);
    return openMarkdown();
  }

  it("is one stop for Tab, and the arrow keys, Home and End move inside it", async () => {
    const user = await inMarkdown();
    box().focus();
    await user.tab({ shift: true });
    expect(stops()).toHaveLength(1);
    await user.keyboard("{Home}");
    expect(focused()).toBe("Bold");
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(focused()).toBe("Code");
    await user.keyboard("{ArrowLeft}");
    expect(focused()).toBe("Italic");
    await user.keyboard("{End}");
    expect(focused()).toBe("Markdown (MD)");
    await user.keyboard("{ArrowRight}");
    expect(focused()).toBe("Bold");
    await user.keyboard("{ArrowLeft}");
    expect(focused()).toBe("Markdown (MD)");
    expect(stops()).toEqual(["Markdown (MD)"]);
    await user.tab();
    expect(document.activeElement).toBe(box());
    await user.tab({ shift: true });
    expect(focused()).toBe("Markdown (MD)"); // the tool that had the focus last
  });

  it("passes over the tools that are off", async () => {
    const user = await inMarkdown();
    await user.click(button("Preview"));
    expect(stops()).toEqual(["Preview"]);
    button("Preview").focus();
    await user.keyboard("{ArrowRight}");
    expect(focused()).toBe("Markdown (MD)");
    await user.keyboard("{ArrowRight}");
    expect(focused()).toBe("Preview");
  });

  it("the arrows follow the row's direction, right to left", async () => {
    render(
      <div style={{ direction: "rtl" }}>
        <Host initial="word" />
      </div>,
    );
    const user = await openMarkdown();
    screen.getByRole("toolbar").style.direction = "rtl"; // jsdom hands it down to nobody
    act(() => button("Bold").focus());
    await user.keyboard("{ArrowLeft}");
    expect(focused()).toBe("Italic");
    await user.keyboard("{ArrowRight}");
    expect(focused()).toBe("Bold");
  });

  it("Tab out of the menu goes on from Insert, not from the text it was opened from", async () => {
    render(<Host initial="word" />);
    const user = await openMarkdown();
    select(0, 4);
    await user.click(button("Insert"));
    fireEvent.keyDown(await screen.findByRole("menu"), { key: "Tab" }); // the browser moves on by itself, from here
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(document.activeElement).toBe(button("Insert"));
  });

  it("a menu that was open when the tools went off stays closed when they come back", async () => {
    const show = (disabled: boolean) => <MarkdownEditor aria-label="Description" value="* a" onChange={() => {}} disabled={disabled} />;
    const { rerender } = render(show(false));
    await screen.findByText(RICH_HINT);
    await userEvent.setup().click(button("Insert"));
    await screen.findByRole("menu");
    rerender(show(true));
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    rerender(show(false));
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("a tool closes the menu that came with a slash", async () => {
    render(<Host />);
    const user = await openMarkdown();
    box().focus();
    await user.keyboard("/");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    await user.click(button("Bold"));
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("MD from the preview goes to Rich, and back to the text, not to the preview", async () => {
    render(<Host initial="word" />);
    const user = await openMarkdown();
    await user.click(button("Preview"));
    await user.click(md());
    await screen.findByTestId("md-rich");
    await user.click(md());
    expect(button("Preview")).toHaveAttribute("aria-pressed", "false");
    expect(box()).toHaveValue("word");
  });

  it("takes its stop to a tool that is there, when the one that had it goes", async () => {
    render(<Host initial="word" />);
    const user = await openMarkdown();
    button("Preview").focus();
    await user.click(md()); // Rich has no Preview
    await within(await screen.findByTestId("md-rich")).findByRole("textbox");
    await waitFor(() => expect(stops()).toEqual(["Bold"]));
  });

  it("opens the menu with Down on Insert, and the arrows inside the menu stay there", async () => {
    const user = await inMarkdown();
    button("Insert").focus();
    await user.keyboard("{ArrowDown}");
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    expect(focused()).toBe("Heading");
    await user.keyboard("{ArrowDown}{End}");
    expect(focused()).toBe("Task list");
    await user.keyboard("{Home}{Enter}");
    expect(box().value).toBe("## word");
    expect(document.activeElement).toBe(box());
  });

  it("every icon has a tooltip with its name and its key, and needs no TooltipProvider from the client", async () => {
    await inMarkdown();
    for (const [name, says] of [["Bold", "Bold (Ctrl+B)"], ["Italic", "Italic (Ctrl+I)"], ["Code", "Code (Ctrl+E)"], ["Link", "Link (Ctrl+K)"], ["Bulleted list", "Bulleted list"], ["Markdown (MD)", "Markdown"]] as const) {
      act(() => button(name).focus());
      expect(await screen.findByRole("tooltip"), name).toHaveTextContent(says);
      expect(screen.getAllByRole("tooltip")).toHaveLength(1);
      act(() => button(name).blur());
      await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
    }
  });

  it("Ctrl+E and Ctrl+K write code and a link, and are not handed on", async () => {
    const onKeyDown = vi.fn();
    render(<Host initial="word" onKeyDown={onKeyDown} />);
    const user = await openMarkdown();
    select(0, 4);
    await user.keyboard("{Control>}e{/Control}");
    expect(box().value).toBe("`word`");
    select(1, 5);
    await user.keyboard("{Control>}k{/Control}");
    expect(box().value).toBe("`[word](https://)`");
    expect(box().value.slice(box().selectionStart, box().selectionEnd)).toBe("https://");
    expect(onKeyDown.mock.calls.map((c) => (c[0] as React.KeyboardEvent).key)).toEqual(["Control", "Control"]);
  });

  it("on a Mac, Command writes code and a link; Ctrl+E and Ctrl+K stay the text box's own", async () => {
    const platform = vi.spyOn(navigator, "platform", "get").mockReturnValue("MacIntel");
    render(<Host initial="word" />);
    const user = await openMarkdown();
    select(0, 4);
    await user.keyboard("{Control>}e{/Control}{Control>}k{/Control}");
    expect(box().value).toBe("word");
    await user.keyboard("{Meta>}e{/Meta}");
    expect(box().value).toBe("`word`");
    act(() => button("Code").focus());
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Code (⌘E)");
    platform.mockRestore();
  });

  it("an Enter held down on a tool does nothing in the text the tool hands the focus to", async () => {
    const onKeyDown = vi.fn();
    render(<Host initial="alpha" onKeyDown={onKeyDown} />);
    await openMarkdown();
    const text = screen.getByRole("textbox");
    // A repeat of a press that began on a tool is stopped: `fireEvent` answers false for an event that was.
    fireEvent.keyDown(button("Bold"), { key: "Enter" });
    expect(fireEvent.keyDown(text, { key: "Enter", repeat: true })).toBe(false);
    expect(onKeyDown).not.toHaveBeenCalled();
    // Enter pressed in the text, and held, is the person's own.
    expect(fireEvent.keyDown(text, { key: "Enter" })).toBe(true);
    expect(fireEvent.keyDown(text, { key: "Enter", repeat: true })).toBe(true);
    expect(onKeyDown).toHaveBeenCalledTimes(2);
  });

  it("leaves the keys of an input method alone: a word ended with Enter chooses no block", async () => {
    const onKeyDown = vi.fn();
    render(<Host onKeyDown={onKeyDown} />);
    const user = await openMarkdown();
    box().focus();
    await user.keyboard("/");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    fireEvent.keyDown(box(), { key: "Enter", isComposing: true });
    fireEvent.keyDown(box(), { key: "Enter", keyCode: 229 });
    fireEvent.keyDown(box(), { key: "b", ctrlKey: true, isComposing: true });
    expect(box().value).toBe("/");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(onKeyDown).toHaveBeenCalledWith(expect.objectContaining({ key: "Enter" }));
  });
});

describe("the row of tools · the focus stays with the text", () => {
  it("a press on a tool with a mouse never takes the focus from the text, and keeps the selection", async () => {
    render(<Host initial="say hello now" />);
    const user = await openMarkdown();
    select(4, 9);
    const blurred = vi.fn();
    box().addEventListener("blur", blurred);
    await user.click(button("Italic"));
    expect(blurred).not.toHaveBeenCalled();
    expect(box().value).toBe("say _hello_ now");
    expect(box().value.slice(box().selectionStart, box().selectionEnd)).toBe("hello");
  });

  it("a tool pressed by key writes around the selection and goes back to the text", async () => {
    render(<Host initial="say hello now" />);
    const user = await openMarkdown();
    select(4, 9);
    act(() => button("Bold").focus());
    await user.keyboard("{Enter}");
    expect(box().value).toBe("say **hello** now");
    expect(document.activeElement).toBe(box());
    expect(box().value.slice(box().selectionStart, box().selectionEnd)).toBe("hello");
  });

  it("an edit the owner refused does not move the cursor later", async () => {
    let allow = false;
    function Picky() {
      const [v, setV] = React.useState("say hello");
      return <MarkdownEditor aria-label="Description" value={v} onChange={(next) => allow && setV(next)} />;
    }
    render(<Picky />);
    const user = await openMarkdown();
    select(4, 9);
    await user.click(button("Bold"));
    expect(box().value).toBe("say hello");
    allow = true;
    fireEvent.change(box(), { target: { value: "say hello!" } });
    expect(box().selectionStart).toBe(10);
  });

  it("Insert, opened by mouse from the text and closed with Escape, gives the text the focus again", async () => {
    render(<Host initial="say hello" />);
    const user = await openMarkdown();
    select(4, 9);
    await user.click(button("Insert"));
    await screen.findByRole("menu");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(document.activeElement).toBe(box()));
    expect(box().value.slice(box().selectionStart, box().selectionEnd)).toBe("hello");
  });

  it("Insert, opened by key and closed with Escape, keeps the focus on its button", async () => {
    render(<Host initial="say" />);
    const user = await openMarkdown();
    act(() => button("Insert").focus());
    await user.keyboard("{Enter}");
    await screen.findByRole("menu");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(document.activeElement).toBe(button("Insert"));
  });

  it("MD pressed by mouse from the text gives the new box the focus; pressed by key it keeps the focus", async () => {
    render(<Host initial="text" />);
    const user = await openMarkdown();
    box().focus();
    await user.click(md());
    const rich = await within(await screen.findByTestId("md-rich")).findByRole("textbox");
    await waitFor(() => expect(document.activeElement).toBe(rich));
    await user.click(md());
    expect(document.activeElement).toBe(box());
    act(() => md().focus());
    await user.keyboard("{Enter}");
    await within(await screen.findByTestId("md-rich")).findByRole("textbox");
    await act(async () => {});
    expect(document.activeElement).toBe(md());
  });

  it("MD pressed while the focus is elsewhere takes it from nobody", async () => {
    render(
      <>
        <input aria-label="Elsewhere" />
        <Host initial="text" />
      </>,
    );
    const user = await openMarkdown();
    const elsewhere = screen.getByRole("textbox", { name: "Elsewhere" });
    elsewhere.focus();
    await user.click(md());
    await within(await screen.findByTestId("md-rich")).findByRole("textbox");
    await act(async () => {});
    expect(document.activeElement).toBe(elsewhere);
  });

  it("autoFocus is for the first box only", async () => {
    function Auto() {
      const [v, setV] = React.useState("text");
      return <MarkdownEditor aria-label="Description" value={v} onChange={setV} autoFocus />;
    }
    render(<Auto />);
    const rich = await within(await screen.findByTestId("md-rich")).findByRole("textbox");
    await waitFor(() => expect(document.activeElement).toBe(rich));
    act(() => md().focus());
    await userEvent.setup().keyboard("{Enter}");
    expect(document.activeElement).toBe(md());
  });

  it("autoFocus reaches the text box when the text cannot open in Rich", async () => {
    render(<MarkdownEditor aria-label="Description" value="* a" onChange={() => {}} autoFocus />);
    await screen.findByText(RICH_HINT);
    expect(document.activeElement).toBe(box());
  });

  it("a text sent back from Rich later does not take the focus with autoFocus", async () => {
    const show = (value: string) => <MarkdownEditor aria-label="Description" value={value} onChange={() => {}} autoFocus />;
    const { rerender } = render(show("text"));
    const rich = await within(await screen.findByTestId("md-rich")).findByRole("textbox");
    await waitFor(() => expect(document.activeElement).toBe(rich));
    act(() => md().focus());
    rerender(show("* a"));
    await screen.findByText(RICH_HINT);
    expect(document.activeElement).toBe(md());
  });

  it("Preview from the text takes the focus to its own button, and gives it back with the selection", async () => {
    render(<Host initial="say hello" />);
    const user = await openMarkdown();
    select(4, 9);
    await user.click(button("Preview"));
    expect(document.activeElement).toBe(button("Preview"));
    await user.click(button("Preview"));
    expect(document.activeElement).toBe(box());
    expect(box().value.slice(box().selectionStart, box().selectionEnd)).toBe("hello");
  });
});

describe("MD pressed while the text changes", () => {
  const show = (value: string) => <MarkdownEditor aria-label="Description" value={value} onChange={() => {}} />;

  it("a text Rich would change, that comes in the moment after the press, stays in Markdown with its line", async () => {
    const { rerender } = render(show("plain"));
    await openMarkdown();
    const opened = vi.fn();
    const watch = new MutationObserver(() => md().getAttribute("aria-pressed") === "false" && opened());
    watch.observe(md(), { attributes: true });
    fireEvent.click(md()); // asks for Rich, about the old text
    rerender(show("* a"));
    await screen.findByText(RICH_HINT);
    watch.disconnect();
    expect(opened).not.toHaveBeenCalled(); // not for a moment: Rich would write the text anew at the first key
    expect(box()).toHaveValue("* a");
    expect(md()).toHaveAttribute("aria-disabled", "true");
    expect(screen.queryByText("Loading editor…")).toBeNull();
  });
});

describe("the row of tools · around it", () => {
  it("in a <label>, a click on its words presses no tool", async () => {
    const onChange = vi.fn();
    render(
      <label>
        <span>Words of the label</span>
        <Host initial="say" onChange={onChange} />
      </label>,
    );
    const user = await openMarkdown();
    await user.click(screen.getByText("Words of the label"));
    expect(onChange).not.toHaveBeenCalled();
    expect(md()).toHaveAttribute("aria-pressed", "true");
    // A press on the tool itself still counts, and a second one.
    select(0, 3);
    await user.click(button("Bold"));
    expect(onChange).toHaveBeenLastCalledWith("**say**");
    await user.click(screen.getByText("Words of the label"));
    await new Promise((done) => setTimeout(done));
    await user.click(button("Bold"));
    expect(onChange).toHaveBeenLastCalledWith("say");
  });

  it("in a <label>, a click into the rich text presses no tool", async () => {
    const onChange = vi.fn();
    render(
      <label>
        <Host initial="say" onChange={onChange} />
      </label>,
    );
    const rich = await within(await screen.findByTestId("md-rich")).findByRole("textbox");
    await waitFor(() => expect(off()).toEqual([]));
    const bold = vi.fn();
    button("Bold").addEventListener("click", bold);
    fireEvent.click(rich);
    expect(bold).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("a tool switched off while it has the focus leaves the focus in the row", async () => {
    function Saving() {
      const [off, setOff] = React.useState(false);
      return (
        <>
          <button type="button" onClick={() => setOff(true)} onMouseDown={(e) => e.preventDefault()}>
            Save
          </button>
          <MarkdownEditor aria-label="Description" value="* a" onChange={() => {}} disabled={off} />
        </>
      );
    }
    render(<Saving />);
    await screen.findByText(RICH_HINT);
    act(() => button("Bold").focus());
    await userEvent.setup().click(button("Save"));
    expect(button("Bold")).toBeDisabled();
    expect(document.activeElement).toBe(button("Preview"));
  });

  it("a button of the row has on a phone an area no wider than itself, so that it does not lie over its neighbour", async () => {
    render(<Host initial="text" />);
    await openMarkdown();
    for (const tool of row()) expect(tool).toHaveClass("max-sm:after:w-full!");
  });

  it("while the engine loads the tools are drawn and off, and MD is not", async () => {
    render(<Host initial="text" />);
    expect(names()).toEqual(["Bold", "Italic", "Code", "Link", "Bulleted list", "Numbered list", "Insert", "Markdown (MD)"]);
    expect(off()).toEqual(["Bold", "Italic", "Code", "Link", "Bulleted list", "Numbered list", "Insert"]);
    await within(await screen.findByTestId("md-rich")).findByRole("textbox");
    await waitFor(() => expect(off()).toEqual([]));
  });

  it("MD pressed while the engine loads shows the text in Markdown, and it stays there", async () => {
    render(<Host initial="text" />);
    fireEvent.click(md());
    expect(box()).toHaveValue("text");
    await new Promise((done) => setTimeout(done, 300));
    expect(box()).toHaveValue("text");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("a tool of the row formats the text in Rich", async () => {
    const onChange = vi.fn();
    render(<Host initial="word" onChange={onChange} />);
    const user = userEvent.setup();
    await waitFor(() => expect(off()).toEqual([]));
    // The engine scrolls to the cursor after a command, and jsdom measures no text.
    const at = { top: 0, bottom: 0, left: 0, right: 0 };
    const measured = { getClientRects: () => [at], getBoundingClientRect: () => at };
    for (const kind of [Text, Range]) Object.assign(kind.prototype, measured);
    await user.click(button("Bulleted list"));
    for (const kind of [Text, Range]) for (const name of Object.keys(measured)) delete (kind.prototype as unknown as Record<string, unknown>)[name];
    expect(onChange).toHaveBeenLastCalledWith("- word");
  });
});

describe("MarkdownEditor · Undo of the text box", () => {
  // The browser makes these steps itself; here they are played. Real ones are in editor-undo.spec.ts.
  const step = (value: string, inputType: string) => fireEvent.input(box(), { target: { value }, inputType });

  it("refuses a step of Undo or Redo that writes pieces of an older text into a text from outside", async () => {
    const onChange = vi.fn();
    const editor = (value: string) => <MarkdownEditor aria-label="Description" value={value} onChange={onChange} />;
    const view = render(editor("* alpha")); // opens in Markdown
    await screen.findByText(RICH_HINT);
    step("* alpha one", "insertText");
    view.rerender(editor("* alpha one"));
    view.rerender(editor("* bravo"));
    onChange.mockClear();
    for (const [left, type] of [["* bravoalpha", "historyUndo"], ["* bravo one", "historyRedo"], ["* alpha one", "historyUndo"]] as const) {
      step(left, type);
      expect(box()).toHaveValue("* bravo");
    }
    expect(onChange).not.toHaveBeenCalled();
    // What was in the box since then comes back as before.
    step("* bravo two", "insertText");
    view.rerender(editor("* bravo two"));
    step("* bravo", "historyUndo");
    expect(onChange).toHaveBeenLastCalledWith("* bravo");
  });
});

describe("MarkdownEditor · Undo under the preview", () => {
  // jsdom has no Undo of its own: what the browser does is played. Real ones are in editor-undo.spec.ts.
  async function shown() {
    const onChange = vi.fn();
    render(<Host initial="* alpha" onChange={onChange} />); // opens in Markdown
    await screen.findByText(RICH_HINT);
    const area = box();
    fireEvent.input(area, { target: { value: "* alpha one" }, inputType: "insertText" });
    onChange.mockClear();
    const asked: string[] = [];
    /** Puts the step back as the browser does: the old text again, and the event that says so. */
    document.execCommand = (command: string) => {
      asked.push(command);
      fireEvent.input(area, { target: { value: "* alpha one" }, inputType: command === "redo" ? "historyRedo" : "historyUndo" });
      return true;
    };
    return { area, onChange, asked, preview: () => fireEvent.click(button("Preview")) };
  }
  afterEach(() => void delete (document as Partial<Document>).execCommand);

  it.each([["historyUndo", "redo"], ["historyRedo", "undo"]])("a step of the browser's (%s) is put back, and `onChange` hears nothing", async (inputType, back) => {
    const { area, onChange, asked, preview } = await shown();
    preview();
    fireEvent.input(area, { target: { value: "* alpha" }, inputType });
    expect(asked).toEqual([back]);
    expect(area).toHaveValue("* alpha one");
    expect(onChange).not.toHaveBeenCalled();
    // Out of the preview the same step is the person's, as before.
    preview();
    fireEvent.input(area, { target: { value: "* alpha" }, inputType });
    expect(asked).toEqual([back]);
    expect(onChange).toHaveBeenLastCalledWith("* alpha");
  });

  it("the focus stays where it was, also when the browser takes it away for its step", async () => {
    const { area, preview } = await shown();
    preview();
    const own = document.body.appendChild(document.createElement("input"));
    own.focus();
    fireEvent(area, new InputEvent("beforeinput", { inputType: "historyUndo", bubbles: true }));
    own.blur(); // as Safari does
    fireEvent.input(area, { target: { value: "* alpha" }, inputType: "historyUndo" });
    expect(own).toHaveFocus();
    own.remove();
  });

  it("`onChange` hears nothing also from a browser that does not put the step back", async () => {
    const { area, onChange, preview } = await shown();
    document.execCommand = () => false;
    preview();
    fireEvent.input(area, { target: { value: "* alpha" }, inputType: "historyUndo" });
    await waitFor(() => expect(area).toHaveValue("* alpha one"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("nobody on the page meets the step in between, also when the browser refuses a command within a command", async () => {
    const { area, preview } = await shown();
    const heard: string[] = [];
    const save = (event: Event) => void heard.push((event.target as HTMLTextAreaElement).value);
    document.addEventListener("input", save, true);
    document.addEventListener("input", save);
    preview();
    fireEvent.input(area, { target: { value: "* alpha" }, inputType: "historyUndo" });
    const takes = document.execCommand;
    document.execCommand = () => false; // as Chrome's, within a command of the client's own
    fireEvent.input(area, { target: { value: "* alpha" }, inputType: "historyUndo" });
    document.execCommand = takes;
    await waitFor(() => expect(area).toHaveValue("* alpha one"));
    document.removeEventListener("input", save, true);
    document.removeEventListener("input", save);
    expect(new Set(heard)).toEqual(new Set(["* alpha one"]));
  });

  it("the box is not seen under the preview, and keeps the height a person gave it", async () => {
    const { area, preview } = await shown();
    area.style.height = "300px";
    preview();
    expect(area).not.toBeVisible();
    expect(screen.queryByRole("textbox", { name: "Description" })).toBeNull();
    preview();
    expect(area).toBeVisible();
    expect(area.style.height).toBe("300px");
  });

  it("stops the keys of Undo and Redo while the preview is shown, and no other key", async () => {
    const { preview } = await shown();
    const stopped = (key: string, held: KeyboardEventInit) => !fireEvent.keyDown(button("Preview"), { key, ...held });
    const keys: [string, KeyboardEventInit][] = [["z", { ctrlKey: true }], ["z", { metaKey: true }], ["Z", { ctrlKey: true, shiftKey: true }], ["Z", { metaKey: true, shiftKey: true }], ["y", { ctrlKey: true }]];
    const others: [string, KeyboardEventInit][] = [["z", {}], ["y", { metaKey: true }], ["z", { ctrlKey: true, altKey: true }], ["c", { ctrlKey: true }]];
    expect(keys.map(([key, held]) => stopped(key, held))).toEqual(keys.map(() => false));
    preview();
    expect(keys.map(([key, held]) => stopped(key, held))).toEqual(keys.map(() => true));
    expect(others.map(([key, held]) => stopped(key, held))).toEqual(others.map(() => false));
  });
});
