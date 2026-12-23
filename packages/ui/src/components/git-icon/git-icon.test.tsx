import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GIT_ICON_LABEL, GitIcon, type GitIconKind } from "./git-icon";

const KINDS = Object.keys(GIT_ICON_LABEL) as GitIconKind[];

describe("GitIcon", () => {
  it.each(KINDS)("draws %s as a labelled image", (kind) => {
    render(<GitIcon kind={kind} />);
    const img = screen.getByRole("img", { name: GIT_ICON_LABEL[kind] });
    expect(img.querySelectorAll("circle, line, path").length).toBeGreaterThan(0);
  });

  it("is monochrome: it inherits the colour and draws no fill", () => {
    render(<GitIcon kind="branch" />);
    const svg = screen.getByRole("img");
    expect(svg.getAttribute("stroke")).toBe("currentColor");
    expect(svg.getAttribute("fill")).toBe("none");
  });

  it("carries no brand mark: nothing in any shape names a provider", () => {
    for (const kind of KINDS) {
      const { container, unmount } = render(<GitIcon kind={kind} />);
      expect(container.innerHTML.toLowerCase()).not.toMatch(/github|gitlab|octocat/);
      unmount();
    }
  });

  it("can be decorative: hidden from assistive tech, not announced twice", () => {
    const { container } = render(<GitIcon kind="merge" decorative />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("sizes by token and merges a className", () => {
    const { container } = render(<GitIcon kind="commit" size="lg" className="text-muted" />);
    const cls = container.querySelector("svg")!.getAttribute("class")!;
    expect(cls).toContain("h-4");
    expect(cls).toContain("text-muted");
  });
});
