import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Splash } from "./splash";

describe("Splash", () => {
  it("renders the brand mark centered as a loading status and merges className", () => {
    const { container, getByRole } = render(
      <Splash logoSrc="/brand/x.svg" label="Test" className="custom" />,
    );
    const root = container.firstChild as HTMLElement;
    expect(root.getAttribute("role")).toBe("status");
    expect(root.getAttribute("aria-label")).toBe("Test loading");
    expect(root.className).toContain("place-items-center");
    expect(root.className).toContain("bg-background");
    expect(root.className).toContain("custom");

    const img = getByRole("img") as HTMLImageElement;
    expect(img.getAttribute("src")).toBe("/brand/x.svg");
    expect(img.getAttribute("alt")).toBe("Test");
    expect(img.className).toContain("animate-splash-pulse");
  });
});
