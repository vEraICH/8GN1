import * as React from "react";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadEngineFirst } from "../../test/load-engine";
import { MarkdownEditor, RICH_HINT } from "./markdown-editor";

// The engine's answers are in the test's hands here: when each comes, and what it says.
const asked = vi.hoisted(() => [] as { text: string; say: (answer: "spaced" | null) => void }[]);
vi.mock("./markdown-editor.rich", async (original) => ({
  ...(await original<typeof import("./markdown-editor.rich")>()),
  richProfileFor: (text: string) => new Promise((say) => asked.push({ text, say })),
}));

loadEngineFirst();
beforeEach(() => void (asked.length = 0));

function Host({ initial }: { initial: string }) {
  const [value, setValue] = React.useState(initial);
  return <MarkdownEditor aria-label="Description" value={value} onChange={setValue} />;
}
const md = () => screen.getByRole("button", { name: "Markdown (MD)" });
const box = () => screen.getByRole("textbox", { name: "Description" }) as HTMLTextAreaElement;
/** Waits for the question number `n`, counted from 0, and gives it. */
const question = async (n: number) => {
  await waitFor(() => expect(asked.length).toBeGreaterThan(n));
  return asked[n]!;
};
const answer = async (n: number, say: "spaced" | null) => {
  const q = await question(n);
  await act(async () => q.say(say));
};
/** The text is in the box, in Markdown, with the line that says why. Nothing is still loading. */
const staysInMarkdown = async (text: string) => {
  await screen.findByText(RICH_HINT);
  expect(md()).toHaveAttribute("aria-pressed", "true");
  expect(box()).toHaveValue(text);
  expect(screen.queryByText("Loading editor…")).toBeNull();
};

describe("an answer of the engine that comes late", () => {
  it("counts for the mode that is on when it comes: Rich was chosen meanwhile, so the editor goes back", async () => {
    const user = userEvent.setup();
    render(<Host initial="plain" />);
    await answer(0, "spaced");
    await user.click(md()); // Markdown
    // The change and the press in one turn, so that the 250 ms cannot pass between them. Typed key by key on a busy
    // machine they did, a check was asked about half the text, and the answers below met other questions (#558).
    fireEvent.change(box(), { target: { value: "plain more" } }); // a check of the new text waits 250 ms
    fireEvent.click(md()); // asks at once, and opens Rich
    await answer(1, "spaced");
    expect(md()).toHaveAttribute("aria-pressed", "false");
    await answer(2, null); // the check that waited, asked while Markdown was on
    await staysInMarkdown("plain more");
  });

  it("does not leave it loading for good when the text changed while the engine loaded", async () => {
    const user = userEvent.setup();
    render(<Host initial="" />);
    await question(0);
    await user.click(md()); // Markdown, before the engine is there
    await user.type(box(), "x");
    await question(1);
    await user.click(md()); // asks for Rich, about "x"
    await question(2);
    await user.type(box(), "* ", { initialSelectionStart: 0, initialSelectionEnd: 0 }); // Rich would write this anew
    await answer(2, "spaced"); // the engine arrives, with the answer about "x"
    await answer(3, null); // about "* x"
    for (let n = 4; n < asked.length; n++) await answer(n, null);
    await staysInMarkdown("* x");
  });
});

describe("`autoFocus` and a press on MD while the engine still loads", () => {
  it("leaves the focus on MD, pressed by key: the Markdown box that comes does not take it", async () => {
    const user = userEvent.setup();
    render(<MarkdownEditor aria-label="Description" value="plain" onChange={() => {}} autoFocus />);
    await question(0); // no answer yet: the engine still loads
    md().focus();
    await user.keyboard("{Enter}");
    expect(box()).toHaveValue("plain");
    expect(md()).toHaveFocus();
    await answer(0, "spaced"); // the engine arrives, and changes nothing
    expect(md()).toHaveAttribute("aria-pressed", "true");
    expect(md()).toHaveFocus();
  });
});

describe("an owner that answers late", () => {
  it("hands back older words of the rich editor, which the engine is not asked about again", async () => {
    const given: string[] = [];
    let take = (_value: string) => {};
    function Late() {
      const [value, setValue] = React.useState("hello");
      take = setValue;
      return <MarkdownEditor aria-label="Description" value={value} onChange={(next) => void given.push(next)} />;
    }
    render(<Late />);
    await answer(0, "spaced");
    const text = await within(await screen.findByTestId("md-rich")).findByRole("textbox");
    const type = (word: string) => fireEvent.paste(text, { clipboardData: { getData: (t: string) => (t === "text/plain" ? word : "") } });
    type("a ");
    type("b ");
    expect(given).toHaveLength(2);
    await act(async () => take(given[0]!));
    await new Promise((done) => setTimeout(done, 20));
    expect(asked).toHaveLength(1);
    expect(text).toHaveTextContent("a b hello");
  });
});
