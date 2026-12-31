import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SegmentedButton, SegmentedControl, type SegmentedControlProps } from "./segmented";

const two = (size?: SegmentedControlProps["size"]) => (
  <SegmentedControl aria-label="View" size={size}>
    <SegmentedButton active>List</SegmentedButton>
    <SegmentedButton>Board</SegmentedButton>
  </SegmentedControl>
);
const group = () => screen.getByRole("group", { name: "View" });
const button = (name: string) => screen.getByRole("button", { name });

describe("SegmentedControl", () => {
  it("says which choice is on", () => {
    render(two());
    expect(button("List")).toHaveAttribute("aria-pressed", "true");
    expect(button("Board")).not.toHaveAttribute("aria-pressed", "true");
  });

  it.each(["xs", "sm", "md", "lg"] as const)("takes the %s control height, and its buttons fill it", (size) => {
    render(two(size));
    expect(group()).toHaveClass(`control-${size}`, "corner-sm");
    expect(group()).toHaveClass("items-stretch");
    for (const name of ["List", "Board"]) {
      expect(button(name).className).not.toMatch(/\b(h-\d|text-(xs|sm)\b|rounded-\[\d|(?<![\w-])ring-)/);
      expect(button(name).classList.contains("touch-area"), "a phone's area, in every size").toBe(true);
    }
  });

  it("is md when no size is written", () => {
    render(two());
    expect(group()).toHaveClass("control-md");
  });

  it("does not clip the touch areas", () => {
    render(two());
    expect(group()).not.toHaveClass("overflow-hidden");
  });

  it("draws the focus ring inside the segment", () => {
    render(two());
    expect(button("List")).toHaveClass("focus-ring-inside");
  });

  it("keeps every word at the medium weight, and the choice that is off muted", () => {
    render(two());
    expect(button("List")).toHaveClass("font-medium", "text-foreground");
    expect(button("Board")).toHaveClass("font-medium", "text-muted");
  });

  it("writes each name on its element, with no value", () => {
    render(two());
    expect(group().getAttribute("data-8gn1-segmented-control")).toBe("");
    expect(button("List").getAttribute("data-8gn1-segmented-button")).toBe("");
  });
});
