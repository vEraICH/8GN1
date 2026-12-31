import * as React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Field } from "@8gn1/ui";
import { loadEngineFirst } from "../../test/load-engine";
import { MarkdownEditor } from "./markdown-editor";
import RichEditor from "./markdown-editor.rich";

// What the editing box says of itself in both modes. What a browser makes of it is in packages/ui/screenshots/editor-message.spec.ts.
loadEngineFirst();

type Says = { htmlFor?: string; error?: string; label?: string } & Partial<React.ComponentProps<typeof MarkdownEditor>>;

const Drawn = ({ htmlFor = "words", error, label = "Words", ...editor }: Says) => (
  <Field htmlFor={htmlFor} label="Words" error={error}>
    <MarkdownEditor id="words" aria-label={label} value="" onChange={() => {}} {...editor} />
  </Field>
);
const box = (name = "Words") => screen.getByRole("textbox", { name });
const rich = () => waitFor(() => expect(document.querySelector(".ProseMirror")).not.toBeNull());
const inMarkdown = async () => {
  fireEvent.click(screen.getByRole("button", { name: "Markdown (MD)" }));
  await waitFor(() => expect(document.querySelector("textarea")).not.toBeNull());
};

describe.each(["Rich", "Markdown"])("the message of a Field, in %s", (mode) => {
  async function draw(says: Says = {}) {
    const view = render(<Drawn {...says} />);
    await rich();
    if (mode === "Markdown") await inMarkdown();
    return (next: Says) => view.rerender(<Drawn {...next} />);
  }

  // Plain JavaScript may leave the name out, or take it away. No name is no attribute, and never the word "undefined"
  // (#452). The engine wrote the word when it drew again after a name had gone.
  it("has no aria-label where the app gives none", async () => {
    const editing = () => document.querySelector(mode === "Rich" ? ".ProseMirror" : "textarea")!;
    const holds = () => (mode === "Rich" ? editing().textContent : (editing() as HTMLTextAreaElement).value);
    const say = await draw({ "aria-label": undefined });
    expect(editing()).not.toHaveAttribute("aria-label");
    say({ "aria-label": "Words", value: "Drawn with a name." });
    await waitFor(() => expect(holds()).toBe("Drawn with a name."));
    expect(editing()).toHaveAttribute("aria-label", "Words");
    say({ "aria-label": undefined, value: "Drawn with a name." }); // first the name goes, then the text changes
    say({ "aria-label": undefined, value: "Drawn with none." });
    await waitFor(() => expect(holds()).toBe("Drawn with none."));
    expect(editing()).not.toHaveAttribute("aria-label");
    say({ "aria-label": "Again" });
    await waitFor(() => expect(editing()).toHaveAttribute("aria-label", "Again"));
    say({ "aria-label": null as unknown as undefined });
    await waitFor(() => expect(editing()).not.toHaveAttribute("aria-label"));
  });

  it("is named after what the app says, once, and goes with it", async () => {
    const say = await draw({ error: "Write something." });
    expect(box()).toHaveAttribute("aria-describedby", "words-message");
    expect(box()).not.toHaveAttribute("aria-invalid");
    say({ error: "Write something.", "aria-describedby": "own", "aria-invalid": true });
    expect(box()).toHaveAttribute("aria-describedby", "own words-message");
    expect(box()).toHaveAttribute("aria-invalid", "true");
    say({ error: "Write something.", "aria-describedby": "words-message own", "aria-invalid": "false" });
    expect(box()).toHaveAttribute("aria-describedby", "words-message own");
    expect(box()).toHaveAttribute("aria-invalid", "false");
    say({ "aria-describedby": "own" });
    expect(box()).toHaveAttribute("aria-describedby", "own");
    say({});
    expect(box()).not.toHaveAttribute("aria-describedby");
    expect(box()).not.toHaveAttribute("aria-invalid");
  });

  it("is not named by an editor that the Field is not for", async () => {
    await draw({ error: "Write something.", htmlFor: "something-else" });
    expect(box()).not.toHaveAttribute("aria-describedby");
  });

  it("stays when the name or the id changes, as with another language or another record", async () => {
    const say = await draw({ error: "Write something." });
    say({ error: "Skriv något.", label: "Ord" });
    expect(box("Ord")).toHaveAttribute("aria-describedby", "words-message");
    expect(box("Ord")).toHaveAttribute("id", "words");
    // Another id, as for another record: the box and its message take it together.
    say({ error: "Skriv något.", label: "Ord", id: "other", htmlFor: "other" });
    expect(box("Ord")).toHaveAttribute("id", "other");
    expect(box("Ord")).toHaveAttribute("aria-describedby", "other-message");
  });
});

it("says on the rich box what came after the engine made it and before it was ready", async () => {
  let ready = false;
  const drawn = (describedBy?: string) => <RichEditor value="a" onChange={() => {}} aria-label="Words" aria-describedby={describedBy} onReady={(handle) => void (ready ||= handle !== null)} />;
  const view = render(drawn());
  let early = false;
  new MutationObserver((_, watch) => {
    if (!view.container.querySelector(".ProseMirror")) return;
    watch.disconnect();
    early = !ready;
    view.rerender(drawn("words-message"));
  }).observe(view.container, { childList: true, subtree: true });
  await waitFor(() => expect(ready).toBe(true));
  expect(early, "the box stood there before the editor was ready").toBe(true);
  expect(box()).toHaveAttribute("aria-describedby", "words-message");
});
