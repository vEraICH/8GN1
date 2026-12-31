import * as React from "react";
import { fireEvent, render as draw, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LineChart, type LineChartProps, ReferenceLine, Series } from "@8gn1/plugin-chart";
import { giveSize, staySilent } from "../../test/place";

giveSize();
staySilent();

type Row = Record<string, string | number | null>;

const render = (ui: React.ReactElement) => draw(ui, { wrapper: React.StrictMode });
const rows = (...numbers: (number | null)[]): Row[] => numbers.map((n, i) => ({ x: `R${i + 1}`, n }));
/** A chart of one line, or of a line for each list of numbers. */
function chart(data: Row[], props: Partial<LineChartProps<Row>> = {}) {
  const fields = Object.keys(data[0]!).filter((key) => key !== "x");
  return render(
    <LineChart data={data} x="x" label="Boats" {...props}>
      {fields.map((field) => (
        <Series key={field} field={field} label={field.toUpperCase()} />
      ))}
      {props.children}
    </LineChart>,
  );
}

const all = (name: string) => [...document.querySelectorAll<SVGElement>(`[data-8gn1-chart-${name}]`)];
const num = (element: Element, name: string) => Number(element.getAttribute(name));
/** The numbers written on the axis, from the lowest up. */
const ticks = () => all("axis-label").map((label) => label.textContent!).filter((text) => /^-?[\d,.]+$/.test(text));
const values = () => ticks().map((text) => Number(text.replaceAll(",", "")));
const points = () => [...document.querySelectorAll<SVGCircleElement>("circle[data-row]")];
const written = () => all("value-label").map((label) => label.textContent);
const cells = () => [...document.querySelectorAll("tbody td")].map((cell) => cell.textContent);
const line = () => all("mark")[0]!.getAttribute("d")!;

describe("where the scale starts", () => {
  it("fits the numbers, so that a small change of large numbers is seen", () => {
    chart(rows(1001, 1004, 1008));
    expect(Math.min(...values())).toBeGreaterThan(900);
    expect(Math.min(...values())).toBeLessThan(1001);
    expect(Math.max(...values())).toBeGreaterThan(1008);
    const tall = points().map((point) => num(point, "cy"));
    expect(tall[0]! - tall[2]!).toBeGreaterThan(100);
  });

  it("writes its lowest number at its lowest tick, where the lowest line of the grid stands", () => {
    chart(rows(1001, 1008));
    const lowest = all("axis-label").find((label) => label.textContent === ticks()[0])!;
    const grid = [...document.querySelectorAll(".recharts-cartesian-grid-horizontal line")].map((one) => num(one, "y1"));
    expect(num(lowest, "y")).toBeCloseTo(Math.max(...grid), 0);
  });

  it("starts at zero when it is asked to", () => {
    chart(rows(1001, 1008), { fromZero: true });
    expect(values()[0]).toBe(0);
  });

  it("has room above and below, also for numbers that almost reach a round step", () => {
    chart(rows(1000.1, 1009.9));
    expect(Math.min(...values())).toBeLessThan(1000);
    expect(Math.max(...values())).toBeGreaterThan(1010);
  });

  it("fits the lines that are left when one is hidden", () => {
    chart([{ x: "A", a: 5000, b: 10 }, { x: "B", a: 9000, b: 20 }]);
    fireEvent.click(screen.getByRole("button", { name: "A" }));
    expect(Math.max(...values())).toBeLessThan(50);
  });

  it("holds the lines to compare with", () => {
    chart(rows(1001, 1008), { children: <ReferenceLine at={1100} label="Limit" /> });
    expect(Math.max(...values())).toBeGreaterThanOrEqual(1100);
  });

  it.each([
    ["no number below zero", [1, 100], (some: number[]) => Math.min(...some) === 0],
    ["no number above zero", [-100, -1], (some: number[]) => Math.max(...some) === 0],
    ["both signs", [-260, 410], (some: number[]) => Math.min(...some) <= -260 && Math.max(...some) >= 410 && some.includes(0)],
  ])("does not go past zero for its room: %s", (_, numbers, right) => {
    chart(rows(...numbers));
    expect(right(values()), values().join()).toBe(true);
  });

  it.each([
    ["one point", [42]],
    ["two points", [3, 9]],
    ["all the same", [120, 120, 120]],
    ["all the same below zero", [-5, -5]],
    ["all zero", [0, 0, 0]],
    ["a millionth", [0.000001]],
    ["ten millionths of a millionth apart", [0.0000001, 0.0000002]],
    ["thirteen digits", [1_234_567_890_123, 1_234_567_890_124]],
    ["large numbers very close", [1000.0000001, 1000.0000002]],
    ["four places below their span", [0.000000012345, 0.000000013345]],
  ])("holds, and no two numbers on the axis read the same: %s", (_, numbers) => {
    chart(rows(...numbers));
    expect(points()).toHaveLength(numbers.length);
    for (const point of points()) expect(num(point, "cy")).toBeGreaterThan(0);
    for (const point of points()) expect(num(point, "cy")).toBeLessThan(240);
    expect(new Set(ticks()).size).toBe(ticks().length);
    expect(ticks().length).toBeGreaterThan(1);
    expect(cells().map((cell) => Number(cell!.replaceAll(",", "")))).toEqual(numbers);
  });

  it("says in development that a format writes two numbers of the axis the same", () => {
    chart(rows(120, 480), { format: (value) => `${Math.round(value / 1000)}k` });
    expect(vi.mocked(console.warn).mock.calls.flat().join()).toContain('writes different numbers on its axis as "0k"');
    vi.mocked(console.warn).mockClear();
  });

  it("leaves the writing to the app's format", () => {
    chart(rows(1, 2), { format: (value) => `${value} t` });
    expect(cells()).toEqual(["1 t", "2 t"]);
    expect(all("axis-label").map((label) => label.textContent)).toContain("1 t");
  });
});

describe("a line", () => {
  it("is a chart of the kind line, with a mark for each series and a point for each number", () => {
    chart([{ x: "A", a: 1, b: 2 }, { x: "B", a: 3, b: 4 }]);
    expect(screen.getByRole("figure", { name: "Boats" })).toHaveAttribute("data-8gn1-chart", "kind=line");
    expect(all("mark").map((mark) => mark.tagName)).toEqual(["path", "path"]);
    expect(points()).toHaveLength(4);
    expect(screen.getByRole("button", { name: "A" })).toHaveAttribute("aria-pressed", "true");
  });

  it("leaves a gap where a number is missing, at the start, inside and at the end, and never goes to zero", () => {
    chart(rows(null, 31, 36, null, null, 42, 39, null));
    expect(line().match(/M/g)).toHaveLength(2);
    expect(points().map((point) => num(point, "data-row"))).toEqual([1, 2, 5, 6]);
    expect(values()[0]).toBeGreaterThan(0);
    expect(cells()).toEqual(["missing", "31", "36", "missing", "missing", "42", "39", "missing"]);
  });

  it("shows a number that has none beside it, also where the points are too close to be drawn", () => {
    chart(Array.from({ length: 200 }, (_, i) => ({ x: `${i}`, n: i === 100 ? 5 : i % 100 === 99 || i === 101 ? null : 3 })));
    expect(points().filter((point) => !point.classList.contains("opacity-0")).map((point) => num(point, "data-row"))).toEqual([100]);
  });

  it("is drawn whole at the ends of its scale, such as a line of zeros", () => {
    chart(rows(0, 0, 0));
    for (const one of [...points(), all("mark")[0]!]) expect(one.closest("[clip-path]")).toBeNull();
  });

  it("runs from right to left on a page that is read so", () => {
    const { unmount } = chart(rows(1, 2));
    const first = num(points()[0]!, "cx");
    unmount();
    const real = window.getComputedStyle;
    const spy = vi.spyOn(window, "getComputedStyle").mockImplementation((element) => new Proxy(real(element), { get: (style, key) => (key === "direction" ? "rtl" : Reflect.get(style, key)) }));
    chart(rows(1, 2));
    spy.mockRestore();
    expect(num(points()[0]!, "cx")).toBeGreaterThan(num(points()[1]!, "cx"));
    expect(first).toBeLessThan(num(points()[1]!, "cx") + 600);
  });

  it("shows the shape of a line while it loads", () => {
    chart(rows(1, 2), { loading: true });
    expect(screen.getByRole("figure")).toHaveAttribute("aria-busy", "true");
    expect(document.querySelector("figure svg path")).not.toBeNull();
  });

  it("is reached with the keyboard, says the point, and chooses it", () => {
    const onSelect = vi.fn();
    chart(rows(5, null, 7), { onSelect });
    const plot = screen.getByRole("application");
    fireEvent.keyDown(plot, { key: "Home" });
    expect(screen.getByRole("status")).toHaveTextContent("R1. N: 5");
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    expect(screen.getByRole("status")).toHaveTextContent("R2. N: missing");
    fireEvent.keyDown(plot, { key: "ArrowRight" });
    fireEvent.keyDown(plot, { key: "Enter" });
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ index: 2, field: "n", value: 7 }));
    expect(points()[1]).toHaveAttribute("data-now");
  });

  it("chooses the point of the row that is pressed, the nearest of its lines", () => {
    const onSelect = vi.fn();
    chart([{ x: "A", a: 1, b: 9 }, { x: "B", a: 1, b: 9 }], { onSelect });
    const low = points()[0]!;
    fireEvent.click(screen.getByRole("application"), { clientX: num(low, "cx"), clientY: num(low, "cy") });
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ index: 0, field: "a", value: 1 }));
  });
});

describe("the numbers at the points", () => {
  /** Where each number is written: the middle of it. */
  const places = () => all("value-label").map((label) => ({ x: num(label, "x"), y: num(label, "y") }));

  it("are not there unless they are asked for", () => {
    chart(rows(1, 2, 3));
    expect(written()).toEqual([]);
  });

  it("are written through format, one for each number there is", () => {
    chart(rows(4, null, 8), { showValues: true, format: (value) => `${value} t` });
    expect(written()).toEqual(["4 t", "8 t"]);
  });

  it("stand over their points, and under one that the line comes down to", () => {
    chart(rows(90, 10, 90), { showValues: true });
    const at = points().map((point) => num(point, "cy"));
    expect(places()[0]!.y).toBeLessThan(at[0]!);
    expect(places()[1]!.y).toBeGreaterThan(at[1]!);
    expect(places()[2]!.y).toBeLessThan(at[2]!);
    expect(places().map(({ x }) => Math.round(x))).toEqual(points().map((point) => Math.round(num(point, "cx"))));
    for (const { y } of places()) {
      expect(y).toBeGreaterThanOrEqual(8);
      expect(y).toBeLessThanOrEqual(240);
    }
  });

  it("stand to one side of a point where the line is steep", () => {
    chart(rows(0, 500, 1000), { showValues: true, format: (value) => `${value} tonnes a day in all` });
    expect(written()).toEqual(["0 tonnes a day in all", "500 tonnes a day in all", "1000 tonnes a day in all"]);
    expect(places()[1]!.x).not.toBe(num(points()[1]!, "cx"));
  });

  it("lie on no point, also not on one that no line reaches", () => {
    // One row, so no lines: only the point of B is in the way of the number of A.
    chart([{ x: "R", a: 50, b: 56 }], { showValues: true, fromZero: true });
    expect(written()).toEqual(["50", "56"]);
    // A number is 12 wide here and 16 tall, a point 6 and 6.
    for (const { x, y } of places()) for (const point of points()) expect(Math.abs(x - num(point, "cx")) >= 9 || Math.abs(y - num(point, "cy")) >= 11).toBe(true);
  });

  it("have room over the highest point of a small chart", () => {
    chart(rows(1, 50, 100), { showValues: true, fromZero: true });
    expect(written()).toEqual(["1", "50", "100"]);
    // 100 is at the top of the scale, and its number still stands over its point.
    expect(num(all("value-label")[2]!, "y")).toBeLessThan(num(points()[2]!, "cy"));
  });

  it.each([
    ["two lines lie on each other, with a third", [{ x: "A", a: 5, b: 5, c: 5 }, { x: "B", a: 6, b: 6, c: 6 }]],
    ["a number would be wider than the drawing has room for", [{ x: "A", n: 1 }]],
    ["there are two hundred points", Array.from({ length: 200 }, (_, i) => ({ x: `${i}`, n: i }))],
  ])("are all left out where %s", (why, data) => {
    chart(data, { showValues: true, ...(why.startsWith("a number") && { format: (value) => "w".repeat(120) + value }) });
    expect(written()).toEqual([]);
  });

  it("are all left out where one would cover a line to compare with", () => {
    chart(rows(50, 50), { showValues: true, fromZero: true, children: [<ReferenceLine key="o" at={56} label="Over" />, <ReferenceLine key="u" at={44} label="Under" />] });
    expect(all("value-label").map((label) => label.textContent)).not.toContain("50");
  });

  it("are of the lines that are shown", () => {
    chart([{ x: "A", a: 10, b: 90 }, { x: "B", a: 12, b: 95 }], { showValues: true });
    fireEvent.click(screen.getByRole("button", { name: "A" }));
    expect(written()).toEqual(["90", "95"]);
  });
});

describe("the colour of a line", () => {
  it("is the brand's when it is the only one, and its dots are too", () => {
    chart(rows(1, 2, 3));
    expect(all("mark")[0]).toHaveClass("stroke-primary");
    expect(points().map((point) => point.classList.contains("fill-primary"))).toEqual([true, true, true]);
  });

  it("is the first chart colour when colours are forced, and so are its dots", () => {
    chart(rows(1, 2, 3));
    expect(all("mark")[0]).toHaveClass("forced-colors:stroke-chart-1");
    for (const point of points()) expect(point).toHaveClass("forced-colors:fill-chart-1");
  });

  it("is a chart colour from two lines on", () => {
    chart([{ x: "R1", a: 1, b: 2 }, { x: "R2", a: 3, b: 4 }]);
    expect(all("mark")[0]).toHaveClass("stroke-chart-1");
    expect(all("mark")[1]).toHaveClass("stroke-chart-2");
    expect(points()[0]).toHaveClass("fill-chart-1");
  });
});
