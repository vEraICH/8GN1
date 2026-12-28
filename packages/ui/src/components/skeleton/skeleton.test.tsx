import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Skeleton } from "./skeleton";

describe("Skeleton", () => {
  it("renders a pulsing placeholder on the neutral ramp and merges className", () => {
    const { container } = render(<Skeleton className="h-4 w-20" />);
    const el = container.firstChild as HTMLElement;
    expect(el.className).toContain("animate-pulse");
    expect(el.className).toContain("bg-surface-2");
    expect(el.className).toContain("h-4");
    expect(el.getAttribute("aria-hidden")).toBe("true");
  });

  it("has its name on its element, with no value, and the small corner", () => {
    const { container } = render(<Skeleton />);
    const el = container.firstChild as HTMLElement;
    expect(el.getAttribute("data-8gn1-skeleton")).toBe("");
    expect(el).toHaveClass("corner-sm");
    expect(el.className).not.toMatch(/rounded-/);
  });

  it("is a placeholder with nothing inside it", () => {
    const { container } = render(<Skeleton />);
    expect(container.firstChild).toBeEmptyDOMElement();
  });
});
