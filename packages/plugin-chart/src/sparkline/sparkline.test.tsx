import * as React from "react";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Sparkline, type SparklineProps } from "@8gn1/plugin-chart";
import { pathsOf } from "./sparkline";
import { staySilent } from "../../test/place";

staySilent();

const rows = (...tonnes: unknown[]) => tonnes.map((value) => ({ tonnes: value }));
const draw = (data: { tonnes: unknown }[], more: Partial<SparklineProps<{ tonnes: unknown }>> = {}) =>
  render(
    <React.StrictMode>
      <Sparkline data={data} field="tonnes" label="Landed, by week" {...more} />
    </React.StrictMode>,
  );
const root = (container: HTMLElement) => container.querySelector("[data-8gn1-chart]")!;
const marks = (container: HTMLElement) => [...container.querySelectorAll("[data-8gn1-chart-mark]")].map((one) => one.getAttribute("d"));
const cells = () => screen.getAllByRole("cell").map((one) => one.textContent!.trim());

describe("the line", () => {
  it("goes from edge to edge, the highest number at the top and the lowest at the bottom, with a little room", () => {
    // 0 to 100 has 5 of room above and below, and none below zero.
    expect(pathsOf([0, 50, 100], false)).toEqual({ line: "M0 100L50 52.381L100 4.762", dots: "" });
    expect(pathsOf([100, 200], false).line).toBe("M0 95.455L100 4.545");
  });

  it("fits numbers that are near each other, and keeps zero in when asked to", () => {
    expect(pathsOf([1000, 1010], false).line).toBe("M0 95.455L100 4.545");
    expect(pathsOf([1000, 1010], true).line).toBe("M0 0.99L100 0");
    expect(pathsOf([-10, -5], true).line).toBe("M0 100L100 50");
    expect(pathsOf([-10, 10], true).line).toBe("M0 100L100 0");
  });

  it("stands in the middle when all numbers are the same, and at the bottom when all are zero", () => {
    expect(pathsOf([7, 7, 7], false).line).toBe("M0 50L50 50L100 50");
    expect(pathsOf([-7, -7], false).line).toBe("M0 50L100 50");
    expect(pathsOf([0, 0], false).line).toBe("M0 100L100 100");
    expect(pathsOf([0, 0], true).line).toBe("M0 100L100 100");
  });

  it("leaves a gap where a number is missing, and each number keeps its place", () => {
    expect(pathsOf([null, 1, 2, null, null, 1, 2, null], true).line).toBe("M14.286 50L28.571 0M71.429 50L85.714 0");
  });

  it("draws a number with no neighbour as a dot: alone, between gaps, and at either end", () => {
    expect(pathsOf([5], true)).toEqual({ line: "", dots: "M50 0h0" });
    expect(pathsOf([1, null, 2, null, 1], true)).toEqual({ line: "", dots: "M0 50h0M50 0h0M100 50h0" });
  });

  it("writes nothing for no numbers", () => {
    expect(pathsOf([], false)).toEqual({ line: "", dots: "" });
    expect(pathsOf([null, null], true)).toEqual({ line: "", dots: "" });
  });

  it("keeps its shape with numbers near the largest a computer has, and near zero", () => {
    expect(pathsOf([-1e308, 1e308], false).line).toBe(pathsOf([-1, 1], false).line);
    expect(pathsOf([1e-300, 3e-300], false).line).toBe(pathsOf([1, 3], false).line);
    // A computer holds these to about a ten thousandth of their span: a hundredth of the height, unseen.
    const heights = pathsOf([1_234_567_890_123, 1_234_567_890_125, 1_234_567_890_124], false).line.split(/[ML]/).slice(1).map((place) => Number(place.split(" ")[1]));
    [95.455, 4.545, 50].forEach((height, i) => expect(heights[i]).toBeCloseTo(height, 1));
  });

  it("writes 2,000 numbers as 2,000 places, to three decimals", () => {
    const { line } = pathsOf(Array.from({ length: 2000 }, (_, i) => Math.sin(i)), false);
    expect(line.match(/[ML]/g)).toHaveLength(2000);
    expect(line).not.toMatch(/\.\d{4}|[aAeE]|NaN/);
  });

  it("is drawn with no engine and nothing measured, and runs from the right from right to left", () => {
    const { container } = draw(rows(1, 3, 2));
    const drawing = container.querySelector("svg")!;
    expect(drawing).toHaveAttribute("aria-hidden", "true");
    expect(drawing).toHaveAttribute("preserveAspectRatio", "none");
    expect(drawing).toHaveClass("[span:dir(rtl)>&]:-scale-x-100");
    expect(container.querySelector("path")).toHaveAttribute("vector-effect", "non-scaling-stroke");
    expect(container.querySelector(".recharts-wrapper")).toBeNull();
    expect(marks(container)).toEqual([pathsOf([1, 3, 2], false).line]);
  });

  it("changes with its numbers", () => {
    const { container, rerender } = draw(rows(1, 3));
    rerender(<Sparkline data={rows(3, 1)} field="tonnes" label="Landed, by week" />);
    expect(marks(container)).toEqual([pathsOf([3, 1], false).line]);
    expect(cells()).toEqual(["3", "1"]);
  });

  it("takes fromZero", () => {
    const { container } = draw(rows(1000, 1010), { fromZero: true });
    expect(marks(container)).toEqual(["M0 0.99L100 0"]);
  });
});

describe("for a person who cannot see it", () => {
  it("has a table with its name and a cell for each row, in order", () => {
    draw(rows(1200, 0, -4));
    const table = screen.getByRole("table", { name: "Landed, by week" });
    expect(within(table).getAllByRole("row")).toHaveLength(3);
    expect(cells()).toEqual(["1,200", "0", "-4"]);
  });

  it("says which numbers are missing: what is no number is missing", () => {
    const { container } = draw(rows(1, null, undefined, "5", Number.NaN, Infinity, -0));
    expect(cells()).toEqual(["1", "missing", "missing", "missing", "missing", "missing", "0"]);
    expect(container.querySelectorAll("path")).toHaveLength(1);
  });

  it("writes numbers and the missing word as the app does", () => {
    draw(rows(5, null), { format: (value) => `${value} t`, missingLabel: "ไม่มี" });
    expect(cells()).toEqual(["5 t", "ไม่มี"]);
  });

  it("is made of spans only, so that it can stand in a paragraph", () => {
    const { container } = draw(rows(1, 2));
    const tags = new Set([...root(container).querySelectorAll("*"), root(container)].map((one) => one.tagName.toLowerCase()));
    expect([...tags].sort()).toEqual(["path", "span", "svg"]);
  });

  it("has two names that do not meet where two stand on a page", () => {
    render(
      <>
        <Sparkline data={rows(1)} field="tonnes" label="North" />
        <Sparkline data={rows(2)} field="tonnes" label="South" />
      </>,
    );
    expect(screen.getByRole("table", { name: "North" })).toHaveTextContent("1");
    expect(screen.getByRole("table", { name: "South" })).toHaveTextContent("2");
  });

  it("does not stop the keyboard, and has nothing to press", () => {
    const { container } = draw(rows(1, 2));
    expect(container.querySelectorAll("[tabindex], button, a, [role=application]")).toHaveLength(0);
  });
});

describe("when there is nothing to draw yet, or at all", () => {
  it("says so for no rows, after its name", () => {
    const { container } = draw([]);
    expect(root(container)).toHaveTextContent("Landed, by week No data");
    expect(screen.getByText("No data")).not.toHaveClass("sr-only");
    expect(screen.queryByRole("table")).toBeNull();
    expect(container.querySelector("svg")).toBeNull();
  });

  it("takes the words for no rows, and keeps the height of a card", () => {
    const { container } = draw([], { emptyLabel: "Nothing landed", size: "lg" });
    expect(root(container)).toHaveTextContent("Nothing landed");
    expect(root(container)).toHaveClass("min-h-[3em]", "w-auto");
  });

  it("while it loads keeps its place and its name, and shows no numbers", () => {
    const { container } = draw(rows(1, 2), { loading: true });
    expect(root(container)).toHaveAttribute("aria-busy", "true");
    expect(root(container)).toHaveClass("h-[1em]", "w-[5em]");
    expect(root(container)).toHaveTextContent("Landed, by week");
    expect(screen.queryByRole("table")).toBeNull();
    expect(marks(container)).toEqual([]);
    expect(container.querySelector("path")).toHaveClass("animate-pulse");
  });

  it("draws nothing, and says missing, where every number is missing", () => {
    const { container } = draw(rows(null, null));
    expect(container.querySelectorAll("path")).toHaveLength(0);
    expect(cells()).toEqual(["missing", "missing"]);
  });
});

describe("its place", () => {
  it("takes a size, a class and what a span takes", () => {
    const { container } = draw(rows(1, 2), { size: "sm", className: "w-full", id: "mine", title: "A title" });
    expect(root(container).tagName).toBe("SPAN");
    expect(root(container)).toHaveAttribute("data-8gn1-chart", "kind=sparkline");
    expect(root(container)).toHaveAttribute("id", "mine");
    expect(root(container)).toHaveAttribute("title", "A title");
    expect(root(container)).toHaveClass("h-[0.75em]", "w-full", "max-w-full");
    expect(root(container)).not.toHaveClass("w-[4em]");
  });
});
