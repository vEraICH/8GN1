import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BarChart, BurnupChart, DotStrip, niceMax } from "./chart";
import { SegmentedButton, SegmentedControl } from "../segmented/segmented";

describe("niceMax", () => {
  it("rounds an axis top up to 1, 2, 2.5, 3, 4, 5, 6, 8 or 10 times a power of ten, and never below 1", () => {
    expect(niceMax(0)).toBe(1);
    expect(niceMax(-4)).toBe(1);
    expect(niceMax(7)).toBe(8);
    expect(niceMax(30)).toBe(30);
    expect(niceMax(52)).toBe(60);
    expect(niceMax(98)).toBe(100);
    expect(niceMax(2010)).toBe(2500);
    expect(niceMax(0.4)).toBe(1);
  });
});

describe("BurnupChart", () => {
  const base = {
    formatY: (n: number) => `${n}h`,
    label: "Burn-up, Cycle 2",
    labels: { lastPoint: "27 Nov, start of day · 38h", now: "Now · 14:32 · 44h", scopeEnd: "Scope 52h", rest: "Rest of the cycle" },
    legend: { scope: "Scope", done: "Done", stored: "Start of day", live: "Now · live" },
    xTicks: [{ x: 0, label: "20 Nov" }, { x: 10, label: "30 Nov" }],
    scope: [{ x: 0, y: 40 }, { x: 4, y: 48 }, { x: 7, y: 52 }],
    done: [{ x: 0, y: 4 }, { x: 4, y: 20 }, { x: 7, y: 38 }],
    now: { x: 8, scope: 52, done: 44 },
  };
  it("draws each snapshot HOLLOW and now FILLED with a halo, joined to the last snapshot by a DASHED segment", () => {
    render(<BurnupChart {...base} end={10} />);
    const chart = screen.getByRole("img", { name: "Burn-up, Cycle 2" });
    expect(chart.querySelectorAll("[data-point='stored']")).toHaveLength(3);
    for (const c of chart.querySelectorAll("[data-point='stored']")) expect(c.getAttribute("style")).toContain("var(--surface)");
    const live = chart.querySelector("[data-point='live']")!;
    expect(live.getAttribute("style")).toContain("fill: var(--primary)");
    expect(chart.querySelector("[data-halo]")).not.toBeNull();
    expect(chart.querySelector("[data-segment='live']")?.getAttribute("stroke-dasharray")).toBe("4 3");
    expect(chart.querySelector("[data-line='scope']")?.getAttribute("stroke-dasharray")).toBe("5 4"); // scope is dashed
    expect(chart.querySelector("[data-line='done']")?.getAttribute("stroke-dasharray")).toBeNull(); // done is solid
    expect(chart.querySelector("[data-fill='done']")).not.toBeNull();
    expect(chart.querySelector("[data-now-line]")).not.toBeNull();
  });
  it("says what each mark is: the last snapshot, now, the scope's end, and the rest of the cycle", () => {
    render(<BurnupChart {...base} end={10} />);
    expect(screen.getByText("27 Nov, start of day · 38h")).toBeInTheDocument();
    expect(screen.getByText("Now · 14:32 · 44h")).toBeInTheDocument();
    expect(screen.getByText("Scope 52h")).toBeInTheDocument();
    expect(screen.getByText("Rest of the cycle")).toBeInTheDocument();
    expect(screen.getByText("Start of day")).toBeInTheDocument();
    expect(screen.getByText("Now · live")).toBeInTheDocument();
  });
  // Where the label sits depends on where the point is. A point in the left third reads to its right; the middle is centred; the right edge reads to its left.
  it("anchors the Now label by where the point is: right of it in the left third, centred in the middle, left of it at the right edge", () => {
    const anchor = (nowX: number) => {
      const { container, unmount } = render(<BurnupChart {...base} scope={[{ x: 0, y: 40 }]} done={[{ x: 0, y: 4 }]} now={{ x: nowX, scope: 52, done: 44 }} end={10} />);
      const a = container.querySelector("[data-label='now']")!.getAttribute("text-anchor");
      unmount();
      return a;
    };
    expect(anchor(0.5)).toBe("start");
    expect(anchor(5)).toBe("middle");
    expect(anchor(10)).toBe("end");
  });
  it("an items axis has a whole number on every grid line", () => {
    const { container } = render(<BurnupChart {...base} formatY={(n) => String(n)} integerAxis scope={[{ x: 0, y: 3 }]} done={[{ x: 0, y: 1 }]} now={{ x: 1, scope: 3, done: 2 }} xTicks={[]} labels={{ now: "Now", scopeEnd: "Scope 3" }} />);
    const ys = [...container.querySelectorAll("svg text")].map((t) => t.textContent).filter((t) => /^\d+$/.test(t ?? ""));
    expect(ys).toEqual(["0", "1", "2", "3", "4"]);
  });
  it("a rolling window has no shaded rest, and with no snapshot only now and the scope tick are drawn, with the note over the plot", () => {
    const { container } = render(<BurnupChart {...base} scope={[]} done={[]} xTicks={[]} labels={{ now: "Now · 14:32 · 4h", scopeEnd: "Scope 9h" }} empty={<span>The line starts tomorrow</span>} />);
    expect(container.querySelector("[data-rest]")).toBeNull();
    expect(container.querySelectorAll("[data-point='stored']")).toHaveLength(0);
    expect(container.querySelector("[data-point='live']")).not.toBeNull();
    expect(container.querySelector("[data-segment='live']")).toBeNull();
    expect(screen.getByText("The line starts tomorrow")).toBeInTheDocument();
  });
});

describe("BarChart", () => {
  const bars = [{ key: "a", label: "9–15 Nov", value: 20, valueLabel: "20h" }, { key: "b", label: "23–29 Nov · so far", value: 40, valueLabel: "40h", muted: true }];
  it("horizontal: a row per bar scaled to the largest, the unfinished one lighter", () => {
    render(<BarChart bars={bars} orientation="horizontal" label="Velocity per week" />);
    const a = document.querySelector<HTMLElement>("[data-bar='a']")!;
    const b = document.querySelector<HTMLElement>("[data-bar='b']")!;
    expect(parseFloat(b.style.width)).toBeGreaterThan(parseFloat(a.style.width));
    expect(b.dataset.muted).toBe("true");
    expect(a.dataset.muted).toBe("false");
    expect(parseFloat(b.style.opacity)).toBeLessThan(1);
    expect(screen.getByText("23–29 Nov · so far")).toBeInTheDocument();
    expect(screen.getByText("40h")).toBeInTheDocument();
  });
  it("vertical: a column per bar, labelled under it", () => {
    render(<BarChart bars={bars} orientation="vertical" height={100} label="Velocity per cycle" />);
    expect(document.querySelector("[data-chart='bar']")?.getAttribute("data-orientation")).toBe("vertical");
    expect(parseInt(document.querySelector<HTMLElement>("[data-bar='b']")!.style.height)).toBeGreaterThan(parseInt(document.querySelector<HTMLElement>("[data-bar='a']")!.style.height));
    expect(screen.getByText("9–15 Nov")).toBeInTheDocument();
  });
  it("a zero bar has no height and nothing throws on an empty chart", () => {
    render(<BarChart bars={[{ key: "z", label: "z", value: 0, valueLabel: "0h" }]} orientation="vertical" label="Empty" />);
    expect(document.querySelector<HTMLElement>("[data-bar='z']")!.style.height).toBe("0px");
  });
});

describe("DotStrip", () => {
  it("a dot per item at its place on the axis, an outlier in the danger token, the median as a tick", () => {
    render(<DotStrip label="Cycle time" max={10} median={4} ticks={[{ value: 0, label: "0d" }, { value: 10, label: "10d" }]} dots={[{ key: "A-1", value: 2 }, { key: "A-2", value: 9, outlier: true, title: "A-2 · 9d" }]} />);
    expect(document.querySelector<HTMLElement>("[data-dot='A-1']")!.style.left).toBe("20%");
    expect(document.querySelector<HTMLElement>("[data-dot='A-2']")!.className).toContain("bg-danger");
    expect(document.querySelector<HTMLElement>("[data-median]")!.style.left).toBe("40%");
    expect(screen.getByText("10d")).toBeInTheDocument();
  });
  it("no median tick when there is none to state, and a dot past the axis stays on it", () => {
    render(<DotStrip label="x" max={5} median={null} ticks={[]} dots={[{ key: "A-9", value: 99 }]} />);
    expect(document.querySelector("[data-median]")).toBeNull();
    expect(document.querySelector<HTMLElement>("[data-dot='A-9']")!.style.left).toBe("100%");
  });
});

describe("SegmentedControl", () => {
  it("marks the one that is on and lets one be disabled", () => {
    render(
      <SegmentedControl aria-label="Unit">
        <SegmentedButton disabled>Hours</SegmentedButton>
        <SegmentedButton active>Items</SegmentedButton>
      </SegmentedControl>,
    );
    expect(screen.getByRole("button", { name: "Hours" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Items" })).toHaveAttribute("aria-pressed", "true");
  });
});
