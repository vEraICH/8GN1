import { render, screen } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { LoadingBar, Progress, Workload, capacityTone } from "./progress";

const bar = (props: Partial<React.ComponentProps<typeof Progress>> & { value: number }) => {
  const { unmount } = render(<Progress aria-label="Upload" {...props} />);
  const el = screen.getByRole("progressbar", { name: "Upload" });
  const out = {
    now: el.getAttribute("aria-valuenow"),
    min: el.getAttribute("aria-valuemin"),
    max: el.getAttribute("aria-valuemax"),
    says: el.getAttribute("aria-valuetext"),
    state: el.getAttribute("data-state"),
    drawn: 100 + Number(/translateX\((-?[\d.]+)%\)/.exec((el.firstElementChild as HTMLElement).style.transform)![1]),
  };
  unmount();
  return out;
};

describe("Progress", () => {
  it("says its value, its ends and a percentage, and draws the same share", () => {
    expect(bar({ value: 40 })).toEqual({ now: "40", min: "0", max: "100", says: "40%", state: "loading", drawn: 40 });
    expect(bar({ value: 0 })).toMatchObject({ now: "0", says: "0%", state: "loading", drawn: 0 });
    expect(bar({ value: 100 })).toMatchObject({ now: "100", says: "100%", state: "complete", drawn: 100 });
    expect(bar({ value: 33.4 })).toMatchObject({ now: "33.4", says: "33%", drawn: expect.closeTo(33.4) });
  });

  it("draws the share of `max`, and not the bare value", () => {
    expect(bar({ value: 100, max: 200 })).toMatchObject({ now: "100", max: "200", says: "50%", state: "loading", drawn: 50 });
    expect(bar({ value: 3, max: 12 })).toMatchObject({ says: "25%", drawn: 25 });
    expect(bar({ value: 0, max: 200 })).toMatchObject({ now: "0", says: "0%", drawn: 0 });
  });

  it("takes a value outside its ends as the nearest end, in the words as in the drawing", () => {
    expect(bar({ value: 130 })).toMatchObject({ now: "100", says: "100%", state: "complete", drawn: 100 });
    expect(bar({ value: 250, max: 200 })).toMatchObject({ now: "200", says: "100%", state: "complete", drawn: 100 });
    expect(bar({ value: -5 })).toMatchObject({ now: "0", says: "0%", drawn: 0 });
  });

  it("takes 100 for a `max` that cannot be one", () => {
    for (const max of [0, -5, Number.NaN, Infinity]) expect(bar({ value: 40, max })).toMatchObject({ max: "100", says: "40%", drawn: 40 });
  });

  it("says no value when the amount is unknown, and draws nothing done", () => {
    for (const value of [null, undefined, Number.NaN] as unknown as number[]) {
      expect(bar({ value })).toEqual({ now: null, min: "0", max: "100", says: null, state: "indeterminate", drawn: 0 });
    }
  });

  it("reads the caller's words for the value", () => {
    const getValueLabel = vi.fn((value: number, max: number) => `${value} of ${max} files`);
    expect(bar({ value: 3, max: 12, getValueLabel }).says).toBe("3 of 12 files");
    getValueLabel.mockClear();
    expect(bar({ value: Number.NaN, getValueLabel }).says).toBeNull();
    expect(getValueLabel).not.toHaveBeenCalled();
  });

  it("takes a ref and other attributes, and its name is on the same element, with no value", () => {
    const ref = React.createRef<HTMLDivElement>();
    render(<Progress ref={ref} value={40} id="p" className="w-64" />);
    expect(ref.current).toHaveAttribute("id", "p");
    expect(ref.current).toHaveAttribute("data-8gn1-progress", "");
    expect(ref.current).toHaveClass("w-64");
    expect(ref.current).not.toHaveClass("w-full");
  });

  it("can be seen where the system forces its own colours: a line around the track, and a fill in its highlight", () => {
    render(<Progress value={40} />);
    expect(screen.getByRole("progressbar")).toHaveClass("forced-colors:outline");
    expect(screen.getByRole("progressbar").firstElementChild).toHaveClass("forced-colors:bg-[Highlight]");
  });
});

describe("LoadingBar", () => {
  it("is a bar with a name and no value, with a sweep that fades", () => {
    const { container } = render(<LoadingBar label="Loading tasks" />);
    const el = screen.getByRole("progressbar", { name: "Loading tasks" });
    expect(el).not.toHaveAttribute("aria-valuenow");
    expect(el).toHaveAttribute("data-8gn1-loading-bar", "");
    expect(container.querySelector(".animate-loading-bar.via-primary")).toHaveClass("forced-colors:bg-[Highlight]");
  });

  it("is called Loading when it has no other name", () => {
    render(<LoadingBar />);
    expect(screen.getByRole("progressbar")).toHaveAccessibleName("Loading");
  });
});

describe("Workload", () => {
  const drawn = (element: React.ReactElement) => {
    const root = render(element).container.firstElementChild!;
    return { root, fill: root.querySelector<HTMLElement>(".origin-left")!, line: root.lastElementChild as HTMLElement };
  };

  it("fills in the colour of its tone", () => {
    expect(drawn(<Workload percent={60} />).fill).toHaveClass("bg-success");
    expect(drawn(<Workload percent={95} />).fill).toHaveClass("bg-warning");
    expect(drawn(<Workload percent={89} />).fill).toHaveClass("bg-success");
    expect(drawn(<Workload percent={90} />).fill).toHaveClass("bg-warning");
    expect(drawn(<Workload percent={75} warnThreshold={70} />).fill).toHaveClass("bg-warning");
    expect(drawn(<Workload percent={128} />).fill).toHaveClass("bg-danger");
  });

  it("goes past the line of capacity when over, and stops at the end of the track", () => {
    const { fill, line } = drawn(<Workload percent={120} />);
    expect(line.style.left).toBe("62.5%");
    expect(fill.style.transform).toBe("scaleX(0.75)");
    expect(drawn(<Workload percent={400} />).fill.style.transform).toBe("scaleX(1)");
    expect(drawn(<Workload percent={-10} />).fill.style.transform).toBe("scaleX(0)");
  });

  it("is thinner and dimmer when subdued", () => {
    expect(drawn(<Workload percent={60} />).root).toHaveClass("h-2.5");
    const { root, fill } = drawn(<Workload percent={60} subdued />);
    expect(root).toHaveClass("h-1.5");
    expect(fill).toHaveClass("opacity-45");
  });

  it("keeps its fill and its line where the system forces its own colours", () => {
    const { fill, line } = drawn(<Workload percent={120} />);
    expect(fill).toHaveClass("forced-colors:bg-[Highlight]");
    expect(line).toHaveClass("forced-colors:bg-[CanvasText]");
  });

  it("writes its name on its element, with no value", () => {
    expect(drawn(<Workload percent={60} />).root).toHaveAttribute("data-8gn1-workload", "");
  });
});

describe("capacityTone", () => {
  it("answers with the theme's tones: success, warning from the threshold on, danger over 100", () => {
    expect([50, 89.9, 90, 100, 100.1].map((percent) => capacityTone(percent))).toEqual(["success", "success", "warning", "warning", "danger"]);
    expect(capacityTone(75, 70)).toBe("warning");
  });
});

// A build for older browsers turns `:dir()` into a list of languages, so `dir="rtl"` alone would do nothing there.
it("a bar takes its side from the theme's `--mirrored`, and never from `:dir()`", () => {
  const { container } = render(<><Progress value={40} aria-label="a" /><Workload percent={50} /><LoadingBar /></>);
  for (const bar of container.children) {
    expect(bar).toHaveClass("[scale:var(--mirrored)]");
    expect(bar.className).not.toContain(":dir(");
  }
});
