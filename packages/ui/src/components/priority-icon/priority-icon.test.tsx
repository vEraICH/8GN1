import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PriorityIcon } from "./priority-icon";

describe("PriorityIcon", () => {
  it("is an accessible image named after the priority", () => {
    render(<PriorityIcon priority="urgent" />);
    expect(screen.getByRole("img", { name: "Urgent" })).toBeInTheDocument();
  });

  it("rides the dedicated --pri-* hues, never the accent", () => {
    render(<PriorityIcon priority="high" data-testid="h" />);
    expect(screen.getByTestId("h").getAttribute("class")).toContain("text-pri-high");
    expect(screen.getByTestId("h").getAttribute("class")).not.toContain("primary");
  });

  it("fades the unlit signal bars instead of dropping them", () => {
    render(<PriorityIcon priority="low" data-testid="l" />);
    expect(screen.getByTestId("l").querySelector('path[opacity=".25"]')).not.toBeNull();
    render(<PriorityIcon priority="high" data-testid="hi" />);
    expect(screen.getByTestId("hi").querySelector('path[opacity=".25"]')).toBeNull();
  });
});
