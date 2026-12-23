import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TYPE_LABEL, TypeIcon, type WorkItemTypeKey } from "./type-icon";

const ALL: WorkItemTypeKey[] = ["task", "bug", "enhancement", "change_request"];

describe("TypeIcon", () => {
  it("is an accessible image named after the type", () => {
    render(<TypeIcon type="change_request" />);
    expect(screen.getByRole("img", { name: "Change Request" })).toBeInTheDocument();
  });

  it("draws a distinct shape for every type", () => {
    // The whole point of the icons is that shape distinguishes types, so two of them
    // rendering the same geometry would silently defeat the feature.
    const shapes = ALL.map((type) => {
      const { container } = render(<TypeIcon type={type} />);
      return container.querySelector("svg")!.innerHTML;
    });
    expect(new Set(shapes).size).toBe(ALL.length);
  });

  it("is monochrome — it inherits currentColor and claims no hue of its own", () => {
    for (const type of ALL) {
      const { container } = render(<TypeIcon type={type} />);
      const svg = container.querySelector("svg")!;
      expect(svg.getAttribute("stroke")).toBe("currentColor");
      expect(svg.getAttribute("class")).not.toMatch(/text-(pri|overload)/);
    }
  });

  it("labels every type, so no key can ship without one", () => {
    for (const type of ALL) expect(TYPE_LABEL[type]).toBeTruthy();
  });

  it("takes a size variant and passes className through", () => {
    render(<TypeIcon type="bug" size="lg" className="mr-1" data-testid="b" />);
    const cls = screen.getByTestId("b").getAttribute("class")!;
    expect(cls).toContain("h-4");
    expect(cls).toContain("mr-1");
  });
});
