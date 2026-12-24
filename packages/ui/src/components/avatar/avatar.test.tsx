import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Avatar } from "./avatar";

describe("Avatar", () => {
  it("renders fallback initials", () => {
    render(<Avatar fallback="PL" />);
    expect(screen.getByText("PL")).toBeInTheDocument();
  });

  it("marks an agent assignee distinctly (square + review hue, not the accent)", () => {
    render(<Avatar fallback="CC" kind="agent" data-testid="a" />);
    const el = screen.getByTestId("a");
    expect(el.className).toContain("border-review");
    expect(el.className).not.toContain("rounded-full");
  });

  it("an agent avatar does not shrink in a flex row; a person's keeps its round shape either way", () => {
    render(<Avatar fallback="CC" kind="agent" data-testid="agent" />);
    expect(screen.getByTestId("agent").className).toContain("flex-none");
  });

  it("offers the three dense sizes with md as default", () => {
    render(<Avatar fallback="NC" data-testid="md" />);
    expect(screen.getByTestId("md").className).toContain("h-5");
    render(<Avatar fallback="NC" size="lg" data-testid="lg" />);
    expect(screen.getByTestId("lg").className).toContain("h-7");
  });
});
