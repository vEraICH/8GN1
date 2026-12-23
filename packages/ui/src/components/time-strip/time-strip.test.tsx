import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TimeStrip } from "./time-strip";

const seg = (key: string, value: number, tone: "agent" | "person" = "agent") => ({ key, label: key, value, tone });

describe("TimeStrip", () => {
  it("is an image named by its label, so the numbers never depend on colour", () => {
    render(<TimeStrip segments={[seg("agent", 60)]} label="Actual 1h of 4h" />);
    expect(screen.getByRole("img", { name: "Actual 1h of 4h" })).toBeInTheDocument();
  });

  it("scales the segments against the estimate marker when the estimate is larger", () => {
    const { container } = render(<TimeStrip segments={[seg("agent", 60), seg("person", 60, "person")]} marker={240} label="x" />);
    expect((container.querySelector('[data-segment="agent"]') as HTMLElement).style.width).toBe("25%");
    expect((container.querySelector('[data-segment="person"]') as HTMLElement).style.width).toBe("25%");
    expect((container.querySelector("[data-marker]") as HTMLElement).style.left).toBe("calc(100% - 1px)");
  });

  it("scales against what was recorded when that is larger, and puts the marker inside the bar", () => {
    const { container } = render(<TimeStrip segments={[seg("agent", 200)]} marker={100} label="x" />);
    expect((container.querySelector('[data-segment="agent"]') as HTMLElement).style.width).toBe("100%");
    expect((container.querySelector("[data-marker]") as HTMLElement).style.left).toBe("calc(50% - 1px)");
  });

  it("draws the two sources in two tones and skips an empty one", () => {
    const { container } = render(<TimeStrip segments={[seg("agent", 30), seg("person", 0, "person")]} label="x" />);
    expect(container.querySelector('[data-tone="agent"].bg-primary')).not.toBeNull();
    expect(container.querySelector('[data-segment="person"]')).toBeNull();
    const both = render(<TimeStrip segments={[seg("agent", 30), seg("person", 30, "person")]} label="y" />);
    expect(both.container.querySelector('[data-tone="person"].bg-review')).not.toBeNull();
  });

  it("with no marker draws none, and with nothing recorded draws an empty track", () => {
    const { container } = render(<TimeStrip segments={[]} label="Nothing recorded" />);
    expect(container.querySelector("[data-marker]")).toBeNull();
    expect(container.querySelectorAll("[data-segment]")).toHaveLength(0);
  });
});
