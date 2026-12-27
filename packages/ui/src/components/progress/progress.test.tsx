import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LoadingBar, Workload, capacityTone } from "./progress";

describe("LoadingBar", () => {
  it("renders an indeterminate accent progressbar (no valuenow, fading sweep segment)", () => {
    render(<LoadingBar label="Loading work item" />);
    const bar = screen.getByRole("progressbar", { name: "Loading work item" });
    expect(bar).not.toHaveAttribute("aria-valuenow");
    expect(bar.querySelector(".animate-loading-bar.via-primary")).not.toBeNull();
  });
});

describe("Workload", () => {
  it("uses the ok token under capacity", () => {
    render(<Workload percent={60} data-testid="wl" />);
    expect(screen.getByTestId("wl").querySelector(".bg-success")).not.toBeNull();
  });

  it("flips to the overload token above 100%", () => {
    render(<Workload percent={128} data-testid="wl" />);
    expect(screen.getByTestId("wl").querySelector(".bg-overload")).not.toBeNull();
  });

  it("spills the fill past the capacity marker when over (not capped at 100%)", () => {
    // scale 1.6 → marker at 62.5%; percent 160 fills the whole track, well past the marker.
    // Fill is transform-driven now: scaleX(1) = full track.
    render(<Workload percent={160} data-testid="wl" />);
    const fill = screen.getByTestId("wl").querySelector<HTMLElement>(".bg-overload");
    expect(fill?.style.transform).toBe("scaleX(1)");
  });
});

describe("capacityTone", () => {
  it("is ok below the warn threshold, warn near capacity, over above 100%", () => {
    expect(capacityTone(50)).toBe("ok");
    expect(capacityTone(90)).toBe("warn");
    expect(capacityTone(101)).toBe("over");
  });
});
