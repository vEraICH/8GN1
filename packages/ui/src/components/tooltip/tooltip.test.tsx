import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Hint, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip";

/** The property worth pinning is not the styling — it is that a tooltip ADDS to a control
 *  rather than replacing it, and that the trigger keeps its own element and semantics. */
describe("Tooltip", () => {
  it("renders its label when open", () => {
    render(
      <TooltipProvider>
        <Tooltip open>
          <TooltipTrigger>Group</TooltipTrigger>
          <TooltipContent>One flat list, earliest schedule first</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    );
    expect(screen.getByText("One flat list, earliest schedule first")).toBeInTheDocument();
  });

  it("keeps the trigger's own element and accessible name (asChild)", () => {
    // The control must stay a button called "All links" — a tooltip that renamed it would take away
    // the very thing it is there to explain.
    render(
      <TooltipProvider>
        <Hint label="Show every dependency at once">
          <button type="button" aria-pressed="false">
            All links
          </button>
        </Hint>
      </TooltipProvider>,
    );
    const btn = screen.getByRole("button", { name: "All links" });
    expect(btn).toHaveAttribute("aria-pressed", "false");
  });

  it("stays closed until asked, so the label is not in the tree by default", () => {
    render(
      <TooltipProvider>
        <Hint label="Collapse every assignee">
          <button type="button">Collapse</button>
        </Hint>
      </TooltipProvider>,
    );
    expect(screen.queryByText("Collapse every assignee")).not.toBeInTheDocument();
  });

  /** The `title` attributes Hint replaced were often conditional, and an absent label has
   *  to mean "no tooltip" rather than "a tooltip containing nothing" — otherwise every collapsed
   *  sidebar trigger and every unlocked member row grew an empty black box on hover. */
  it("renders no tooltip at all when the label is absent", () => {
    render(
      <TooltipProvider>
        <Hint label={undefined}>
          <button type="button">Remove</button>
        </Hint>
      </TooltipProvider>,
    );
    const btn = screen.getByRole("button", { name: "Remove" });
    expect(btn).toBeInTheDocument();
    // A Radix trigger stamps its own state attribute; the bare child must not have one.
    expect(btn).not.toHaveAttribute("data-state");
  });
});
