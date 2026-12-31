import * as React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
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
    expect(drawing).toHaveClass("mirrored");
    expect(container.querySelector("path")).toHaveAttribute("vector-effect", "non-scaling-stroke");
    expect(container.querySelector(".recharts-wrapper")).toBeNull();
    expect(marks(container)).toEqual([pathsOf([1, 3, 2], false).line]);
  });

  it("changes with its numbers", () => {
    const { container, rerender } = draw(rows(1, 3));
    rerender(<Sparkline data={rows(3, 1)} field="tonnes" label="Landed, by week" />);
    expect(marks(container)).toEqual([pathsOf([3, 1], false).line]);
    expect(container.querySelector(".sr-only")!.textContent).toBe("Landed, by week: from 3 to 1, lowest 1, highest 3.");
  });

  it("takes fromZero", () => {
    const { container } = draw(rows(1000, 1010), { fromZero: true });
    expect(marks(container)).toEqual(["M0 0.99L100 0"]);
  });
});

const said = (container: HTMLElement) => container.querySelector(".sr-only")!.textContent;

describe("for a person who cannot see it", () => {
  it("has one hidden sentence: the name, the first and the last number, the lowest and the highest", () => {
    const { container } = draw(rows(12, 9, 31, 31));
    expect(said(container)).toBe("Landed, by week: from 12 to 31, lowest 9, highest 31.");
    expect(container.querySelectorAll(".sr-only")).toHaveLength(1);
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("says all four also where they are the same numbers", () => {
    expect(said(draw(rows(7, 7, 7)).container)).toBe("Landed, by week: from 7 to 7, lowest 7, highest 7.");
  });

  it("takes the first and the last of the numbers there are, and says how many are missing", () => {
    const { container } = draw(rows(null, 1200, "5", -4, Number.NaN, -0, undefined, Infinity));
    expect(said(container)).toBe("Landed, by week: from 1,200 to 0, lowest -4, highest 1,200. 5 of 8 are missing.");
    expect(said(draw(rows(1, 2, null)).container)).toBe("Landed, by week: from 1 to 2, lowest 1, highest 2. 1 of 3 is missing.");
  });

  it("says one number as it is", () => {
    expect(said(draw(rows(12)).container)).toBe("Landed, by week: 12.");
    expect(said(draw(rows(null, 12, null)).container)).toBe("Landed, by week: 12. 2 of 3 are missing.");
  });

  it("says what it says for no rows where no row has a number, and does not ask the app's function", () => {
    const summary = vi.fn(() => "Never");
    const { container } = draw(rows(null, null), { summary, emptyLabel: "Nothing landed" });
    expect(said(container)).toBe("Landed, by week Nothing landed");
    expect(container.querySelectorAll("path")).toHaveLength(0);
    expect(summary).not.toHaveBeenCalled();
  });

  it("writes every number by the app's format, and the counts as numbers", () => {
    expect(said(draw(rows(5, null, 1500), { format: (value) => `${value} t` }).container)).toBe("Landed, by week: from 5 t to 1500 t, lowest 5 t, highest 1500 t. 1 of 3 is missing.");
    expect(said(draw(rows(...Array.from({ length: 1200 }, () => null), 1)).container)).toBe("Landed, by week: 1. 1,200 of 1,201 are missing.");
  });

  it("does not take a full stop from a name that ends in one", () => {
    const { container } = draw(rows(1, 2), { label: "Landed, no." });
    expect(said(container)).toBe("Landed, no.: from 1 to 2, lowest 1, highest 2.");
  });

  it("is written by the app's function, from the facts", () => {
    const summary = vi.fn(({ label, first, last, lowest, highest, count, missing }) => `${label}|${first}|${last}|${lowest}|${highest}|${count}|${missing}`);
    const { container } = draw(rows(3, 1, null, 5, 2), { summary, format: (value) => `${value} t` });
    expect(said(container)).toBe("Landed, by week|3 t|2 t|1 t|5 t|5|1");
    expect(summary).toHaveBeenLastCalledWith({ label: "Landed, by week", first: "3 t", last: "2 t", lowest: "1 t", highest: "5 t", count: 5, missing: 1 });
  });

  it("keeps the name where the app's function gives no words", () => {
    for (const nothing of ["", "  "]) expect(said(draw(rows(1, 2), { summary: () => nothing }).container)).toBe("Landed, by week");
  });

  it("is made of spans only, so that it can stand in a paragraph", () => {
    const { container } = draw(rows(1, 2));
    const tags = new Set([...root(container).querySelectorAll("*"), root(container)].map((one) => one.tagName.toLowerCase()));
    expect([...tags].sort()).toEqual(["path", "span", "svg"]);
  });

  it("does not stop the keyboard, and has nothing to press", () => {
    const { container } = draw(rows(1, 2));
    expect(container.querySelectorAll("[tabindex], button, a, [role=application]")).toHaveLength(0);
  });
});

describe("when there is nothing to draw yet, or at all", () => {
  it("says so for no rows, after its name", () => {
    const { container } = draw([], { summary: () => "Never" });
    expect(root(container)).toHaveTextContent("Landed, by week No data");
    expect(screen.getByText("No data")).not.toHaveClass("sr-only");
    expect(container.querySelector("svg")).toBeNull();
  });

  it("takes the words for no rows, and keeps the height of a card", () => {
    const { container } = draw([], { emptyLabel: "Nothing landed", size: "lg" });
    expect(root(container)).toHaveTextContent("Nothing landed");
    expect(root(container)).toHaveClass("min-h-[3em]", "w-auto");
  });

  it("while it loads keeps its place and its name, and tells no numbers", () => {
    const summary = vi.fn(() => "Never");
    const { container } = draw(rows(1, 2), { loading: true, summary });
    expect(root(container)).toHaveAttribute("aria-busy", "true");
    expect(root(container)).toHaveClass("h-[1em]", "w-[5em]");
    expect(said(container)).toBe("Landed, by week");
    expect(summary).not.toHaveBeenCalled();
    expect(marks(container)).toEqual([]);
    expect(container.querySelector("path")).toHaveClass("animate-pulse");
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

describe("the colour of the line", () => {
  it("is the brand's, for the line and for a number that stands alone, and the system's when colours are forced", () => {
    const { container } = draw(rows(1, 2, null, 5));
    const all = [...container.querySelectorAll("[data-8gn1-chart-mark]")];
    expect(all).toHaveLength(2);
    for (const mark of all) expect(mark).toHaveClass("stroke-primary", "forced-colors:stroke-[CanvasText]");
  });
});
