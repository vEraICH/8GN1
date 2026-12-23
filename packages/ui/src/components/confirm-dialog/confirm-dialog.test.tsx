import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "./confirm-dialog";

function Harness({ onConfirm, busy = false }: { onConfirm: () => void; busy?: boolean }) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Ask</button>
      <ConfirmDialog open={open} onOpenChange={setOpen} title="Remove Ines?" description="She loses access at once." confirmLabel="Remove member" busyLabel="Removing…" busy={busy} onConfirm={onConfirm} />
    </>
  );
}

describe("ConfirmDialog (UX-Enhance-EP2)", () => {
  it("opens with the question and the consequence, focus on Cancel, and has sent nothing", async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();
    render(<Harness onConfirm={onConfirm} />);
    await user.click(screen.getByRole("button", { name: "Ask" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("Remove Ines?");
    expect(dialog).toHaveTextContent("She loses access at once.");
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("Cancel and Escape close it and send nothing", async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();
    render(<Harness onConfirm={onConfirm} />);
    await user.click(screen.getByRole("button", { name: "Ask" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Ask" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("the confirming button sends once", async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();
    render(<Harness onConfirm={onConfirm} />);
    await user.click(screen.getByRole("button", { name: "Ask" }));
    await user.click(screen.getByRole("button", { name: "Remove member" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("while busy it cannot be cancelled or confirmed again, and says what it is doing", async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<Harness onConfirm={onConfirm} />);
    await user.click(screen.getByRole("button", { name: "Ask" }));
    rerender(<Harness onConfirm={onConfirm} busy />);
    expect(screen.getByRole("button", { name: "Removing…" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe("ConfirmDialog — a description that is more than a sentence", () => {
  it("renders a list inside a block, never inside a paragraph, and still describes the dialog", async () => {
    const user = userEvent.setup();
    render(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Retire Fable?"
        description={
          <ul>
            <li>Revokes every token.</li>
            <li>Removes it from every project.</li>
          </ul>
        }
        confirmLabel="Retire agent"
        onConfirm={() => {}}
      />,
    );
    const dialog = screen.getByRole("dialog");
    const list = dialog.querySelector("ul")!;
    expect(list.closest("p")).toBeNull();
    expect(dialog).toHaveTextContent("Revokes every token.");
    expect(dialog.getAttribute("aria-describedby")).toBeTruthy();
    expect(document.getElementById(dialog.getAttribute("aria-describedby")!)).toContainElement(list);
    void user;
  });
});
