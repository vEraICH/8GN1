import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./dialog";

describe("Dialog", () => {
  it("opens on trigger and shows the titled dialog", async () => {
    const user = userEvent.setup();
    render(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent>
          <DialogTitle>Move to In Review?</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Move to In Review?")).toBeInTheDocument();
  });

  // A dialog that lays its own header and footer edge to edge passes p-0, and any child with a
  // background then paints square corners over the rounded ones. Reported on the quick-create
  // dialog; the same shape is used by create-project and the user invite, so the clip lives on the
  // component that owns the radius rather than being remembered at three call sites.
  it("clips its children to its own corners", () => {
    render(
      <Dialog open>
        <DialogContent className="p-0">
          <DialogTitle>Edge to edge</DialogTitle>
          <div className="bg-surface-2 px-5 py-3">footer</div>
        </DialogContent>
      </Dialog>,
    );
    const panel = screen.getByRole("dialog");
    expect(panel.className).toContain("overflow-x-hidden");
    expect(panel.className).toContain("rounded-[14px]");
  });

  // A dialog taller than the screen must scroll inside itself, or on a phone its footer (Activate plan) sits below the fold and cannot be reached.
  it("fits the visible height and scrolls inside, with a 1rem margin top and bottom", () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>Tall</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    const panel = screen.getByRole("dialog");
    expect(panel.className).toContain("max-h-[calc(100dvh-2rem)]");
    expect(panel.className).toContain("overflow-y-auto");
  });

  it("a dialog that sits lower on the screen can pass its own max-height, which replaces the default", () => {
    render(
      <Dialog open>
        <DialogContent className="top-[10vh] max-h-[calc(100dvh-10vh-1rem)] translate-y-0">
          <DialogTitle>Offset</DialogTitle>
        </DialogContent>
      </Dialog>,
    );
    const panel = screen.getByRole("dialog");
    expect(panel.className).toContain("max-h-[calc(100dvh-10vh-1rem)]");
    expect(panel.className).not.toContain("max-h-[calc(100dvh-2rem)]");
  });
});
