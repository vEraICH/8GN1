import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmptyState } from "./empty-state";

/**
 * These pin the two things the primitive exists for: one arrival rule shared by every
 * empty state, and one shape they cannot drift away from. Three surfaces had already grown three
 * paddings and three type sizes before this component existed.
 */
describe("EmptyState", () => {
  it("carries the arrival hook so the motion is never hand-rolled per view", () => {
    const { container } = render(<EmptyState title="Nothing here" />);
    expect(container.querySelector("[data-8gn1-arrive]")).not.toBeNull();
  });

  it("shows the hint and the recovery action only when given them", () => {
    const { rerender } = render(<EmptyState title="No work items match these filters" />);
    expect(screen.queryByText("Try another filter")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();

    rerender(
      <EmptyState
        title="No work items match these filters"
        hint="Try another filter"
        action={<button type="button">Clear all filters</button>}
      />,
    );
    expect(screen.getByText("Try another filter")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clear all filters" })).toBeInTheDocument();
  });

  it("hides the icon from assistive tech — it restates the title", () => {
    const { container } = render(<EmptyState title="You’re all caught up." icon={<svg data-testid="tick" />} />);
    const icon = container.querySelector("[aria-hidden]");
    expect(icon).not.toBeNull();
    expect(icon?.querySelector("svg")).not.toBeNull();
  });

  // The board lane. An icon and a 56px pad inside a live drop target would shove the column's real
  // content around, which is why `compact` exists at all — and why it must stay a single quiet line.
  it("compact renders one line, drops the icon, and stays a paragraph", () => {
    const { container } = render(
      <EmptyState compact title="Nothing here" icon={<svg data-testid="tick" />} hint="ignored" />,
    );
    const el = container.querySelector("[data-8gn1-arrive]") as HTMLElement;
    expect(el.tagName).toBe("P");
    expect(screen.queryByTestId("tick")).toBeNull();
    expect(screen.queryByText("ignored")).toBeNull();
    expect(el.textContent).toBe("Nothing here");
  });

  it("writes the compact line quietly: small, subtle", () => {
    const { container } = render(<EmptyState compact title="Nothing here" />);
    const el = container.firstElementChild as HTMLElement;
    expect(el).toHaveClass("text-small", "role-subtle", "corner-sm");
  });

  it("writes the title strong and the hint subtle, from the type ladder", () => {
    render(<EmptyState title="No tasks yet" hint="They appear here." />);
    expect(screen.getByText("No tasks yet")).toHaveClass("text-body", "role-strong");
    expect(screen.getByText("They appear here.")).toHaveClass("text-small", "role-subtle");
  });

  it("draws the icon in the subtle role, fainter than the hint", () => {
    render(<EmptyState title="Nothing here" icon={<svg data-testid="tick" />} />);
    const mark = screen.getByTestId("tick").parentElement!;
    expect(mark).toHaveClass("role-subtle", "opacity-60");
    expect(mark.className).not.toMatch(/\btext-/);
  });

  it("has its name on its element in both forms, with no value", () => {
    for (const compact of [false, true]) {
      const { container, unmount } = render(<EmptyState title="Nothing here" compact={compact} />);
      expect(container.firstElementChild?.getAttribute("data-8gn1-empty-state")).toBe("");
      unmount();
    }
  });

  // The verifier's table says it is not compact unless asked.
  it("is the full form unless compact is asked for", () => {
    const { container } = render(<EmptyState title="Nothing here" />);
    expect(container.firstElementChild?.tagName).toBe("DIV");
  });

  it("leaves the action to look as the caller's button does", () => {
    render(<EmptyState title="Nothing here" action={<button type="button" className="mine">Clear</button>} />);
    expect(screen.getByRole("button").className).toBe("mine");
  });
});
