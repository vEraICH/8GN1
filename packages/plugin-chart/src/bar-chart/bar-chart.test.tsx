import * as React from "react";
import { act, fireEvent, render as draw, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BarChart, type BarChartProps, ReferenceLine, Series } from "@8gn1/plugin-chart";
import { giveSize, staySilent, TIP } from "../../test/place";

giveSize();
staySilent();

const rows = [
  { month: "January", won: 40, lost: 12, goal: 50 },
  { month: "February", won: 65, lost: 8, goal: 50 },
  { month: "March", won: 30, lost: 21, goal: 60 },
];
type Row = (typeof rows)[number];

const render = (ui: React.ReactElement) => draw(ui, { wrapper: React.StrictMode });
const three = [<Series key="w" field="won" label="Won" />, <Series key="l" field="lost" label="Lost" />, <Series key="g" field="goal" label="Goal" as="line" />];
const chart = (props: Partial<BarChartProps<Row>> = {}) => (
  <BarChart data={rows} x="month" label="Deals, by month" {...props}>
    {props.children ?? three}
  </BarChart>
);

const all = (name: string) => [...document.querySelectorAll<SVGElement>(`[data-8gn1-chart-${name}]`)];
const num = (element: Element, name: string) => Number(element.getAttribute(name));
const plot = () => screen.getByRole("application");
const press = (key: string) => fireEvent.keyDown(plot(), { key });
const said = () => screen.getByRole("status").textContent;
/** The tooltip: what is drawn beside the drawing. */
const tip = () => plot().querySelector<HTMLElement>("[dir].absolute");
const bars = () => all("mark").filter((mark) => mark.tagName === "rect");
const barAt = (row: number, series: number) => bars().find((bar) => num(bar, "data-row") === row && num(bar, "data-series") === series);
/** The cells of the table, a list for each row. */
const cells = () => [...document.querySelectorAll("tbody tr")].map((row) => [...row.querySelectorAll("td")].map((cell) => cell.textContent));

/** Reads a number back from where it is drawn, with nothing to go by but the numbers written on the axis. */
function reader(sideways = false) {
  const side = sideways ? "x" : "y";
  const written = all("axis-label").filter((label) => label.textContent && !Number.isNaN(Number(label.textContent.replaceAll(",", ""))));
  const [a, b] = [written[0]!, written.at(-1)!].map((label) => ({ value: Number(label.textContent!.replaceAll(",", "")), at: num(label, side) }));
  const each = (b!.value - a!.value) / (b!.at - a!.at);
  return { place: (at: number) => a!.value + (at - a!.at) * each, length: (pixels: number) => Math.abs(pixels * each) };
}

describe("a chart has a name and its numbers", () => {
  it("is a figure with the label as its name and its title", () => {
    render(chart({ description: "This year" }));
    const figure = screen.getByRole("figure", { name: "Deals, by month" });
    expect(figure).toHaveAttribute("data-8gn1-chart", "kind=bar");
    expect(figure.querySelector("figcaption")).toHaveTextContent("Deals, by monthThis year");
    expect(figure.querySelector("figcaption .sr-only")).toBeNull();
  });

  it("keeps the name for a screen reader when the title is hidden", () => {
    render(chart({ hideTitle: true, description: "This year" }));
    expect(screen.getByRole("figure", { name: "Deals, by month" })).toBeInTheDocument();
    expect(document.querySelector("figcaption .sr-only")).toHaveTextContent("Deals, by month");
    expect(screen.getByText("This year").closest(".sr-only")).toBeNull();
  });

  it.each([
    ["side by side", {}],
    ["stacked", { stacked: true }],
    ["sideways", { orientation: "horizontal" as const }],
    ["sideways and stacked", { orientation: "horizontal" as const, stacked: true }],
  ])("draws the numbers that stand in the table: %s", (_, props) => {
    render(chart(props));
    const sideways = "orientation" in props;
    const read = reader(sideways);
    const table = screen.getByRole("table", { name: "Deals, by month" });
    const total = "stacked" in props;
    expect(within(table).getAllByRole("columnheader").map((head) => head.textContent)).toEqual(["Won", "Lost", "Goal", ...(total ? ["Total"] : [])]);
    expect(within(table).getAllByRole("rowheader").map((head) => head.textContent)).toEqual(["January", "February", "March"]);
    const drawn = rows.map((_, row) => [
      ...[0, 1].map((series) => read.length(num(barAt(row, series)!, sideways ? "width" : "height"))),
      read.place(num(document.querySelector(`circle[data-row="${row}"]`)!, sideways ? "cx" : "cy")),
    ]);
    // The numbers on the axis are written at a rounded place, so a number read back is right to a tenth.
    drawn.forEach((row, i) => row.forEach((value, j) => expect(value).toBeCloseTo(Number(cells()[i]![j]), 0)));
    expect(cells()).toEqual(rows.map((row) => [row.won, row.lost, row.goal, ...(total ? [row.won + row.lost] : [])].map(String)));
  });

  it("puts the parts of a stack on top of each other, those under zero below it", () => {
    render(
      <BarChart data={[{ x: "A", a: 10, b: 20, c: -5, d: -15 }]} x="x" label="Flow" stacked>
        {["a", "b", "c", "d"].map((field) => (
          <Series key={field} field={field} label={field} />
        ))}
      </BarChart>,
    );
    const { place } = reader();
    const span = (series: number) => {
      const bar = barAt(0, series)!;
      return [place(num(bar, "y") + num(bar, "height")), place(num(bar, "y"))].map((value) => Math.round(value) + 0);
    };
    expect([0, 1, 2, 3].map(span)).toEqual([[0, 10], [10, 30], [-5, 0], [-20, -5]]);
  });

  it("keeps two rows of one name apart", () => {
    render(
      <BarChart data={[{ quay: "Quay", boats: 3 }, { quay: "Quay", boats: 9 }]} x="quay" label="Boats">
        <Series field="boats" label="Boats" />
      </BarChart>,
    );
    expect(bars()).toHaveLength(2);
    expect(num(bars()[0]!, "x")).not.toBe(num(bars()[1]!, "x"));
  });
});

describe("numbers that are not ordinary", () => {
  const odd = (data: { x: string; n: unknown }[], props = {}) =>
    render(
      <BarChart data={data} x="x" label="Odd" {...props}>
        <Series field="n" label="N" />
      </BarChart>,
    );

  it("says what is missing and draws nothing for it; zero is a number", () => {
    odd([{ x: "A", n: null }, { x: "B", n: undefined }, { x: "C", n: Number.NaN }, { x: "D", n: "7" }, { x: "E", n: 0 }, { x: "F", n: -4 }]);
    expect(cells()).toEqual([["missing"], ["missing"], ["missing"], ["missing"], ["0"], ["-4"]]);
    expect(bars().map((bar) => num(bar, "data-row"))).toEqual([4, 5]);
  });

  it("keeps a point of a line over the month it is of when the bars are hidden", () => {
    render(chart());
    const point = (row: number) => num(document.querySelector(`circle[data-row="${row}"]`)!, "cx");
    const before = [0, 1, 2].map(point);
    fireEvent.click(screen.getByRole("button", { name: "Won" }));
    fireEvent.click(screen.getByRole("button", { name: "Lost" }));
    [0, 1, 2].forEach((row, i) => expect(point(row)).toBeCloseTo(before[i]!, 0));
  });

  it("draws a point of a line that has no neighbour, however thin the rows", () => {
    render(
      <BarChart data={Array.from({ length: 60 }, (_, i) => ({ x: `${i}`, n: 1, m: i === 30 ? 2 : null }))} x="x" label="Boats">
        <Series field="n" label="N" />
        <Series field="m" label="M" as="line" />
      </BarChart>,
    );
    expect(num(document.querySelector('circle[data-row="30"]')!, "r")).toBe(3);
  });

  it("holds zero on its line, and every part of a stack below it", () => {
    odd([{ x: "A", n: 1000 }, { x: "B", n: 1010 }]);
    expect(all("axis-label").map((label) => label.textContent)).toContain("0");
    document.body.replaceChildren();
    render(
      <BarChart data={[{ x: "A", a: -40, b: -40 }]} x="x" label="Flow" stacked>
        <Series field="a" label="A" />
        <Series field="b" label="B" />
      </BarChart>,
    );
    expect(Math.min(...all("axis-label").map((label) => Number(label.textContent)).filter((value) => !Number.isNaN(value)))).toBeLessThanOrEqual(-80);
    const low = barAt(0, 1)!;
    expect(num(low, "y") + num(low, "height")).toBeLessThanOrEqual(240);
  });

  it("shows a small number sideways too, and cuts a gap between the parts of a stack", () => {
    odd([{ x: "A", n: 4_000_000 }, { x: "B", n: 1 }], { orientation: "horizontal" });
    expect(num(barAt(1, 0)!, "width")).toBe(2);
    document.body.replaceChildren();
    render(chart({ stacked: true }));
    expect(barAt(0, 0)!.style.clipPath).not.toContain("2px");
    expect(barAt(0, 1)!.style.clipPath).toContain("2px");
  });

  it("rounds a bar at the end that is away from zero, whatever is missing before it", () => {
    odd([{ x: "A", n: null }, { x: "B", n: 5 }, { x: "C", n: -5 }]);
    const [up, down] = bars().map((bar) => bar.style.clipPath);
    expect(up).toContain("round calc(var(--corner) * 0.5) calc(var(--corner) * 0.5) 0 0");
    expect(down).toContain("round 0 0 calc(var(--corner) * 0.5) calc(var(--corner) * 0.5)");
  });

  it("shows a small number beside a very large one", () => {
    odd([{ x: "A", n: 4_000_000_000_000 }, { x: "B", n: 1 }, { x: "C", n: 0 }]);
    expect(num(barAt(1, 0)!, "height")).toBe(2);
    expect(num(barAt(2, 0)!, "height")).toBe(0);
    expect(cells()[0]).toEqual(["4,000,000,000,000"]);
  });

  it("holds when every number is zero, and when there is one row", () => {
    odd([{ x: "A", n: 0 }]);
    expect(all("axis-label").length).toBeGreaterThan(2);
    expect(bars()).toHaveLength(1);
  });

  it("writes no part of a boat on the axis when every number is whole", () => {
    odd([{ x: "A", n: 1 }, { x: "B", n: 2 }]);
    expect(all("axis-label").map((label) => label.textContent).filter((text) => text!.includes("."))).toEqual([]);
  });

  it("draws sixty rows, and writes only as many names as fit", () => {
    odd(Array.from({ length: 60 }, (_, i) => ({ x: `Day ${i + 1}`, n: i + 1 })));
    expect(bars()).toHaveLength(60);
    const names = all("axis-label").filter((label) => label.textContent!.startsWith("Day"));
    expect(names.length).toBeGreaterThan(5);
    expect(names.length).toBeLessThan(20);
    expect(cells()).toHaveLength(60);
  });

  // One test for each, because each draws ten charts.
  it.each([
    [13, "Fisherman's Landing ", 1],
    [16, "Pier number ", 1],
    [20, "Container Terminal 10", 1],
    [30, "Fisherman's Landing ", 10_000_000],
    [40, "Week 2026-", 1],
  ])("keeps long names apart above twelve rows, the first and the last too, and inside the drawing: %i of %s", (rows, name, each) => {
    const full = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth")!;
    const wrong: string[] = [];
    for (let width = 120; width <= 700; width += 60) {
      Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => width });
      const { unmount } = odd(Array.from({ length: rows }, (_, i) => ({ x: `${name}${i + 1}`, n: i * each })));
      // A letter is six wide here, and there is half of a word on each side of its middle.
      const names = all("axis-label").filter((label) => /[A-Z…]/.test(label.textContent!)).map((label) => {
        const half = Math.max(...[...label.children].map((line) => line.textContent!.length)) * 3;
        return { from: num(label, "x") - half, to: num(label, "x") + half };
      });
      if (names.length === 0) wrong.push(`${width}: no name`);
      if (names.some(({ from, to }, i) => from < 0 || to > width || from < (names[i - 1]?.to ?? 0))) wrong.push(`${width}`);
      // A name that is not long is written less often, and not cut.
      if (name.startsWith("Week") && width >= 240 && document.querySelector("svg")!.textContent!.includes("…")) wrong.push(`${width}: cut`);
      unmount();
    }
    Object.defineProperty(HTMLElement.prototype, "clientWidth", full);
    expect(wrong).toEqual([]);
  });

  it("sideways, a wide number under short names is inside the drawing", () => {
    render(
      <BarChart data={[{ x: "A", n: -1_000_000 }, { x: "B", n: 1_111_111 }]} x="x" label="Wide" orientation="horizontal">
        <Series field="n" label="N" />
      </BarChart>,
    );
    const first = all("axis-label").find((label) => label.textContent!.startsWith("-"))!;
    expect(num(first, "x")).toBeGreaterThanOrEqual(first.textContent!.length * 3);
  });

  it("writes every name of a few rows, however long, and says each in full in the tooltip and the table", () => {
    const names = ["Container Terminal East", "Container Terminal West", "Breakwatermarinanorthern", ...Array.from({ length: 9 }, (_, i) => `Fisherman's Landing ${i + 1}`)];
    odd(names.map((x) => ({ x, n: 1 })));
    const written = all("axis-label").map((label) => label.textContent!);
    for (const end of ["East", "West", "9"]) expect(written.some((name) => name.endsWith(end))).toBe(true);
    expect(written).toHaveLength(12 + written.filter((name) => /^[\d.]+$/.test(name)).length);
    fireEvent.pointerMove(plot(), { clientX: 60, clientY: 50 });
    expect(tip()).toHaveTextContent("Container Terminal East");
    // How it looks with one very long word is asked in a real browser: packages/ui/screenshots/chart-text.spec.ts.
    expect(tip()).toHaveClass("wrap-break-word");
    expect(document.querySelector("figcaption")).toHaveClass("wrap-anywhere");
    expect(screen.getByRole("rowheader", { name: "Container Terminal East" })).toBeInTheDocument();
  });
});

describe("from right to left", () => {
  const backwards = (ui: React.ReactElement) => render(<div style={{ direction: "rtl" }}>{ui}</div>);
  const record = <ReferenceLine key="r" at={55} label="Record" />;

  it("the numbers stand on the right, and what a line to compare with says on the left", () => {
    backwards(chart({ children: [three[0], record] }));
    const last = barAt(2, 0)!;
    for (const label of all("axis-label").filter((one) => /^\d+$/.test(one.textContent!))) {
      expect(num(label, "x")).toBe(600);
      expect(label).toHaveAttribute("text-anchor", "end");
    }
    const said = all("value-label")[0]!;
    expect(num(said, "x")).toBeLessThan(num(last, "x"));
    expect(num(said, "x")).toBeGreaterThanOrEqual(36);
  });

  it("sideways bars grow to the left, with their numbers past their end and their names on the right", () => {
    backwards(chart({ orientation: "horizontal", showValues: true, children: [three[0], record] }));
    const [bar, name] = [barAt(1, 0)!, all("axis-label").find((one) => one.textContent === "February")!];
    expect(num(all("value-label").find((one) => one.textContent === "65")!, "x")).toBeLessThan(num(bar, "x"));
    expect(num(name, "x")).toBeGreaterThan(num(bar, "x") + num(bar, "width"));
    expect(num(barAt(0, 0)!, "x") + num(barAt(0, 0)!, "width")).toBeCloseTo(num(bar, "x") + num(bar, "width"), 0);
  });

  it("sideways, a number below zero stands on the right of its bar", () => {
    backwards(
      <BarChart data={[{ x: "A", n: -5 }, { x: "B", n: 5 }]} x="x" label="Flow" orientation="horizontal" showValues>
        <Series field="n" label="N" />
      </BarChart>,
    );
    const [down, up] = all("value-label");
    expect(num(down!, "x")).toBeGreaterThan(num(barAt(0, 0)!, "x") + num(barAt(0, 0)!, "width"));
    expect(num(up!, "x")).toBeLessThan(num(barAt(1, 0)!, "x"));
  });
});

describe("format", () => {
  it("writes every number: the axis, the tooltip, the table, the line to compare with, and what is said", () => {
    const format = (value: number) => `฿${value}`;
    render(chart({ format, children: [...three, <ReferenceLine key="r" at={55} label="Record" />] }));
    const numbers = all("axis-label").filter((label) => /\d/.test(label.textContent!));
    expect(numbers.length).toBeGreaterThan(2);
    for (const label of numbers) expect(label.textContent).toMatch(/^฿\d+$/);
    for (const cell of screen.getAllByRole("cell").filter((one) => one.textContent)) expect(cell.textContent).toMatch(/^฿\d+$/);
    expect(all("value-label")[0]).toHaveTextContent("Record฿55");
    act(() => plot().focus());
    press("Home");
    expect(tip()).toHaveTextContent("Won฿40Lost฿12Goal฿50");
    expect(said()).toBe("January. Won: ฿40");
  });
});

describe("the landmarks", () => {
  it("are on what is drawn, one for each", () => {
    render(chart({ children: [...three, <ReferenceLine key="r" at={55} label="Record" />] }));
    expect(bars()).toHaveLength(6);
    expect(all("mark").filter((mark) => mark.tagName === "path")).toHaveLength(1);
    expect(all("mark")).toHaveLength(7);
    const labels = all("axis-label").map((label) => label.textContent);
    expect(labels).toEqual(expect.arrayContaining(["January", "February", "March", "0"]));
    expect(all("axis-label")).toHaveLength(document.querySelectorAll("svg text").length - 1);
    expect(all("value-label")).toHaveLength(1);
    expect(all("legend-entry")).toHaveLength(3);
    expect(all("table")).toHaveLength(1);
    expect(document.querySelectorAll("[data-8gn1-chart]")).toHaveLength(1);
  });

  it("the line to compare with is in the table too, and always inside the drawing", () => {
    render(chart({ children: [three[0], <ReferenceLine key="r" at={500} label="Record" />] }));
    expect(within(screen.getByRole("table")).getByRole("rowheader", { name: "Record" }).nextSibling).toHaveTextContent("500");
    const last = Math.max(...all("axis-label").map((label) => Number(label.textContent)).filter((value) => !Number.isNaN(value)));
    expect(last).toBeGreaterThanOrEqual(500);
  });
});

describe("a line to compare with", () => {
  const compare = (compared: [number, string][], props = {}) =>
    render(chart({ ...props, children: [three[0], ...compared.map(([at, label]) => <ReferenceLine key={label} at={at} label={label} />)] }));
  /** From where to where each of its words stand, with six pixels for a letter and sixteen for a line. */
  const spans = (name: string) => {
    const label = all("value-label").find((one) => one.textContent!.startsWith(name))!;
    const parts = [...label.querySelectorAll("tspan")].map((part) => part.textContent!);
    const lines = parts.length || 1;
    const wide = Math.max(...(parts.length ? parts : [label.textContent!]).map((part) => part.length * 6));
    const [x, y] = [num(label, "x"), num(label, "y")];
    const left = { start: x, middle: x - wide / 2, end: x - wide }[label.getAttribute("text-anchor") as "start"];
    return { left, right: left + wide, top: y - 8, bottom: y - 8 + lines * 16 };
  };

  it("has room for its words beside the drawing", () => {
    compare([[50, "Record of the year"]]);
    const { left, right } = spans("Record");
    expect(left).toBeGreaterThan(num(barAt(2, 0)!, "x") + num(barAt(2, 0)!, "width"));
    expect(right).toBeLessThanOrEqual(600);
  });

  it("two that are close stand under each other, the higher one first, and both keep their number", () => {
    compare([[50, "Goal"], [52, "Record"]]);
    expect(all("value-label").map((one) => one.textContent).sort()).toEqual(["Goal50", "Record52"]);
    expect(spans("Record").bottom).toBeLessThanOrEqual(spans("Goal").top);
  });

  it("stays inside the drawing at its highest place and at its lowest", () => {
    compare([[100, "Goal"], [99, "Record"]]);
    expect(spans("Goal").top).toBeGreaterThanOrEqual(0);
    expect(spans("Goal").bottom).toBeLessThanOrEqual(spans("Record").top);
    document.body.replaceChildren();
    compare([[0, "Nothing at all"], [1, "Hardly anything"]]);
    expect(Math.max(spans("Nothing").bottom, spans("Hardly").bottom)).toBeLessThanOrEqual(240);
    expect(spans("Hardly").bottom).toBeLessThanOrEqual(spans("Nothing").top);
  });

  it("two that are close stand over each other in a sideways chart, and in one row when they are not", () => {
    compare([[50, "Goal"], [52, "Record"]], { orientation: "horizontal" });
    expect(spans("Goal").bottom).not.toBe(spans("Record").bottom);
    expect(num(barAt(0, 0)!, "y")).toBeGreaterThan(Math.max(spans("Goal").bottom, spans("Record").bottom));
    document.body.replaceChildren();
    compare([[5, "Goal"], [60, "Record"]], { orientation: "horizontal" });
    expect(spans("Goal").bottom).toBe(spans("Record").bottom);
  });

  it.each(["vertical", "horizontal"] as const)("more than two without room lose their numbers, then their names; the table keeps them: %s", (orientation) => {
    const lines = (count: number) => Array.from({ length: count }, (_, i): [number, string] => [50 + i / 10, `Mark ${String.fromCharCode(65 + i)}${orientation === "horizontal" ? " of the year" : ""}`]);
    // Upright a name alone takes half the room. Sideways it is shorter, but takes a row all the same.
    if (orientation === "vertical") {
      compare(lines(6));
      expect(all("value-label").map((one) => one.textContent).sort()).toEqual(lines(6).map(([, name]) => name));
      document.body.replaceChildren();
    }
    compare(lines(20), { orientation });
    expect(all("value-label")).toHaveLength(0);
    expect(document.querySelectorAll("tfoot tr")).toHaveLength(20);
    expect(document.querySelector("tfoot tr")).toHaveTextContent("50");
  });

  it("is left out while its value is not known, and the rest is drawn", () => {
    compare([[Number.NaN, "Goal"], [50, "Record"]]);
    expect(bars()).toHaveLength(3);
    expect(all("value-label").map((one) => one.textContent)).toEqual(["Record50"]);
    expect(document.querySelectorAll("tfoot tr")).toHaveLength(1);
  });

  it("stands, with the axis, when every number is missing", () => {
    render(
      <BarChart data={[{ x: "A", n: null }, { x: "B", n: null }]} x="x" label="Boats">
        <Series field="n" label="N" />
        <ReferenceLine at={50} label="Goal" />
      </BarChart>,
    );
    expect(all("axis-label").map((one) => one.textContent)).toEqual(expect.arrayContaining(["A", "B", "0"]));
    expect(document.querySelectorAll(".recharts-reference-line line")).toHaveLength(2);
  });
});

/** The middle of a drawn thing, along the line of names and along the line of numbers. */
const middle = (bar: Element) => [num(bar, "x") + num(bar, "width") / 2, num(bar, "y") + num(bar, "height") / 2] as const;
const written = () => all("value-label").map((label) => label.textContent);

describe("the numbers on the bars", () => {
  const two = three.slice(0, 2);

  it("are not there unless they are asked for", () => {
    render(chart({ children: two }));
    expect(written()).toEqual([]);
  });

  it("are written through format, one on each bar, just past its end; a line has none", () => {
    render(chart({ showValues: true, format: (value) => `${value}t` }));
    expect(written()).toEqual(["40t", "12t", "65t", "8t", "30t", "21t"]);
    all("value-label").forEach((label, i) => {
      const bar = barAt(Math.floor(i / 2), i % 2)!;
      expect(num(label, "x")).toBeCloseTo(middle(bar)[0], 0);
      expect(num(label, "y")).toBeLessThan(num(bar, "y"));
      expect(num(label, "y")).toBeGreaterThan(num(bar, "y") - 16);
    });
  });

  it("stand with their own bar from right to left too, and the first series is the first that is read", () => {
    render(<div style={{ direction: "rtl" }}>{chart({ showValues: true, children: two })}</div>);
    expect(num(barAt(0, 0)!, "x")).toBeGreaterThan(num(barAt(0, 1)!, "x"));
    all("value-label").forEach((label, i) => expect(num(label, "x")).toBeCloseTo(middle(barAt(Math.floor(i / 2), i % 2)!)[0], 0));
  });

  it("stand at the end of a sideways bar", () => {
    render(chart({ showValues: true, orientation: "horizontal", children: two }));
    expect(written()).toHaveLength(6);
    all("value-label").forEach((label, i) => {
      const bar = barAt(Math.floor(i / 2), i % 2)!;
      expect(num(label, "y")).toBeCloseTo(middle(bar)[1], 0);
      expect(num(label, "x")).toBeGreaterThan(num(bar, "x") + num(bar, "width"));
    });
  });

  it("say the total of a stack, without the dust of adding, and follow the legend", () => {
    render(
      <BarChart data={[{ x: "A", a: 0.1, b: 0.2 }, { x: "B", a: 5, b: null }, { x: "C", a: null, b: null }]} x="x" label="Sums" stacked showValues format={String}>
        <Series field="a" label="First" />
        <Series field="b" label="Second" />
      </BarChart>,
    );
    expect(written()).toEqual(["0.3", "5"]);
    fireEvent.click(screen.getByRole("button", { name: "Second" }));
    expect(written()).toEqual(["0.1", "5"]);
  });

  it("stand under a bar below zero, and inside the drawing when the bar is the longest there can be", () => {
    render(
      <BarChart data={[{ x: "A", n: -500 }, { x: "B", n: 500 }, { x: "C", n: 0 }]} x="x" label="Balance" showValues>
        <Series field="n" label="N" />
      </BarChart>,
    );
    expect(written()).toEqual(["-500", "500", "0"]);
    const [down, up] = all("value-label");
    const bar = barAt(0, 0)!;
    expect(num(down!, "y")).toBeGreaterThan(num(bar, "y") + num(bar, "height"));
    expect(num(down!, "y") + 8).toBeLessThan(num(all("axis-label").find((label) => label.textContent === "A")!, "y"));
    expect(num(up!, "y")).toBeGreaterThanOrEqual(8);
  });

  it("say a total below zero, under the parts that are below zero", () => {
    render(
      <BarChart data={[{ x: "A", a: 10, b: -40 }]} x="x" label="Flow" stacked showValues>
        <Series field="a" label="First" />
        <Series field="b" label="Second" />
      </BarChart>,
    );
    expect(written()).toEqual(["-30"]);
    const down = barAt(0, 1)!;
    expect(num(all("value-label")[0]!, "y")).toBeGreaterThan(num(down, "y") + num(down, "height"));
  });

  it("say a total to its last digit, in the drawing, the tooltip and the table", () => {
    render(
      <BarChart data={[{ x: "A", a: 123_456_789_012.25, b: 0.5 }, { x: "B", a: 1000000.1, b: -1000000 }, { x: "C", a: null, b: null }]} x="x" label="Sums" stacked showValues format={String} totalLabel="Together">
        <Series field="a" label="First" />
        <Series field="b" label="Second" />
      </BarChart>,
    );
    expect(written()).toEqual(["123456789012.75", "0.1"]);
    expect(screen.getAllByRole("columnheader").at(-1)).toHaveTextContent("Together");
    expect(cells().map((row) => row.at(-1))).toEqual(["123456789012.75", "0.1", "missing"]);
    fireEvent.pointerMove(plot(), { clientX: 300, clientY: 50 });
    expect(tip()!.lastChild).toHaveTextContent("Together0.1");
  });

  it("a zero has no minus sign, whether it is what is left of a sum or was given with one", () => {
    render(
      <BarChart data={[{ x: "A", a: 0.3, b: -0.1, c: -0.2 }, { x: "B", a: Math.round(-0.3), b: 1, c: 1 }]} x="x" label="Sums" stacked showValues>
        <Series field="a" label="First" />
        <Series field="b" label="Second" />
        <Series field="c" label="Third" />
      </BarChart>,
    );
    expect(written()).toEqual(["0", "2"]);
    expect(cells()).toEqual([["0.3", "-0.1", "-0.2", "0"], ["0", "1", "1", "2"]]);
  });

  it("the total in the tooltip is of what is shown, as on the bar; a line is not in it", () => {
    render(chart({ stacked: true, showValues: true, children: [...three, <Series key="l2" field="lost" label="Again" />] }));
    fireEvent.pointerMove(plot(), { clientX: 60, clientY: 50 });
    expect(tip()).toHaveTextContent("JanuaryWon40Lost12Goal50Again12Total64");
    fireEvent.click(screen.getByRole("button", { name: "Won" }));
    fireEvent.pointerMove(plot(), { clientX: 60, clientY: 50 });
    expect(tip()!.lastChild).toHaveTextContent("Total24");
    expect(written()[0]).toBe("24");
  });

  it("bars side by side have no total", () => {
    render(chart());
    fireEvent.pointerMove(plot(), { clientX: 60, clientY: 50 });
    expect(tip()).not.toHaveTextContent("Total");
    expect(screen.queryByRole("columnheader", { name: "Total" })).toBeNull();
  });

  // Each has room for all but one thing, so that one rule alone leaves the numbers out.
  it.each([
    ["two would touch", { data: [{ x: "A", n: 100 }, { x: "B", n: 100.01 }, { x: "C", n: 100 }], format: (value: number) => (value === 100.01 ? "1".repeat(66) : "1") }, 1],
    ["one would lie on the bar beside it", { data: [{ x: "A", n: 50, m: 100 }], format: (value: number) => (value === 50 ? "12345678" : "1") }, 2],
    ["one would leave the drawing", { data: [{ x: "A", n: 100 }], format: (value: number) => (value === 100 ? "1".repeat(110) : "1") }, 1],
  ])("are left out where %s", (_, props, series) => {
    const draw = (short: boolean) => (
      <BarChart x="x" label="Boats" showValues {...props} data={props.data as { x: string; n: number; m?: number }[]} format={short ? () => "1" : props.format}>
        <Series field="n" label="N" />
        {series === 2 ? <Series field="m" label="M" /> : null}
      </BarChart>
    );
    const { rerender } = render(draw(true));
    expect(written()).toHaveLength(props.data.length * series);
    rerender(draw(false));
    expect(written()).toEqual([]);
  });

  it("are all left out where one of them has no room", () => {
    const data = Array.from({ length: 30 }, (_, i) => ({ x: `Day ${i}`, n: i === 7 ? 1_000_000 : 1_000_001 }));
    render(
      <BarChart data={data} x="x" label="Boats" showValues>
        <Series field="n" label="N" />
      </BarChart>,
    );
    expect(written()).toEqual([]);
    expect(cells()).toHaveLength(30);
  });

  it("are read once, in the table", () => {
    render(chart({ showValues: true }));
    for (const label of all("value-label")) expect(label.closest("[aria-hidden=true]")).not.toBeNull();
  });
});

describe("the legend", () => {
  it("is there from two series on", () => {
    const { rerender } = render(chart({ children: three[0] }));
    expect(all("legend-entry")).toHaveLength(0);
    rerender(chart({ children: three.slice(0, 2) }));
    expect(all("legend-entry")).toHaveLength(2);
  });

  it("hides and shows a series; the others keep their colour, and the table keeps every number", () => {
    render(chart());
    const entry = screen.getByRole("button", { name: "Won" });
    expect(entry).toHaveAttribute("aria-pressed", "true");
    const colour = barAt(0, 1)!.getAttribute("class");
    fireEvent.click(entry);
    expect(entry).toHaveAttribute("aria-pressed", "false");
    expect(bars()).toHaveLength(3);
    expect(barAt(0, 1)!.getAttribute("class")).toBe(colour);
    expect(cells()[0]).toEqual(["40", "12", "50"]);
    expect(screen.getByRole("columnheader", { name: "Won" })).toBeInTheDocument();
    expect(entry.querySelector("rect")).toHaveClass("fill-none", "stroke-chart-1");
    expect(screen.getByRole("button", { name: "Lost" }).querySelector("rect")).toHaveClass("fill-chart-2");
    fireEvent.pointerMove(plot(), { clientX: 100, clientY: 50 });
    expect(tip()).not.toHaveTextContent("Won");
    fireEvent.click(entry);
    expect(bars()).toHaveLength(6);
    expect(num(barAt(0, 0)!, "x")).toBeLessThan(num(barAt(0, 1)!, "x"));
  });

  it("does not send the form it stands in", () => {
    const sent = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(<form onSubmit={sent}>{chart()}</form>);
    fireEvent.click(screen.getByRole("button", { name: "Won" }));
    expect(screen.getByRole("button", { name: "Won" })).toHaveAttribute("aria-pressed", "false");
    expect(sent).not.toHaveBeenCalled();
  });

  it("puts a part that comes back where it was in the stack", () => {
    render(chart({ stacked: true }));
    const entry = screen.getByRole("button", { name: "Won" });
    fireEvent.click(entry);
    fireEvent.click(entry);
    expect(num(barAt(0, 0)!, "y")).toBeGreaterThan(num(barAt(0, 1)!, "y"));
  });

  it("holds when every series is hidden", () => {
    render(chart());
    const before = all("axis-label").length;
    for (const entry of screen.getAllByRole("button")) fireEvent.click(entry);
    expect(all("mark")).toHaveLength(0);
    expect(all("axis-label")).toHaveLength(before);
    act(() => plot().focus());
    press("ArrowRight");
    expect(tip()).toBeNull();
  });

  it("gives the colours in the order of the series, a line its own too", () => {
    render(chart());
    expect(barAt(0, 0)).toHaveClass("fill-chart-1");
    expect(barAt(0, 1)).toHaveClass("fill-chart-2");
    expect(all("mark").find((mark) => mark.tagName === "path")).toHaveClass("stroke-chart-3");
  });
});

describe("another set of series", () => {
  it("keeps hidden what a person hid, and hides nothing else", () => {
    const { rerender } = render(chart());
    fireEvent.click(screen.getByRole("button", { name: "Won" }));
    rerender(chart({ children: [three[1], three[2]] }));
    expect(screen.getByRole("button", { name: "Lost" })).toHaveAttribute("aria-pressed", "true");
    expect(bars()).toHaveLength(3);
    rerender(chart());
    expect(screen.getByRole("button", { name: "Won" })).toHaveAttribute("aria-pressed", "false");
  });

  it("shows a series that is left alone, for it has no legend to bring it back", () => {
    const { rerender } = render(chart());
    fireEvent.click(screen.getByRole("button", { name: "Won" }));
    rerender(chart({ children: three[0] }));
    expect(bars()).toHaveLength(3);
  });

  it("says once, in development, that no row has the field", () => {
    const wrong = chart({ children: <Series field="wno" label="Won" /> });
    render(wrong);
    render(wrong);
    expect(vi.mocked(console.warn).mock.calls).toEqual([['<BarChart> has a <Series field="wno">, and no row of its data has a "wno".']]);
    vi.mocked(console.warn).mockClear();
  });
});

describe("the pointer", () => {
  it("shows every number of the row it is over, and nothing when it leaves", () => {
    render(chart());
    fireEvent.pointerMove(plot(), { clientX: 590, clientY: 50 });
    expect(tip()).toHaveTextContent("MarchWon30Lost21Goal60");
    fireEvent.pointerMove(plot(), { clientX: 40, clientY: 50 });
    expect(tip()).toHaveTextContent("January");
    fireEvent.pointerLeave(plot());
    expect(tip()).toBeNull();
  });

  it("a finger that is lifted leaves the numbers; a press beside the chart takes them away", () => {
    render(chart());
    fireEvent.pointerDown(plot(), { clientX: 590, clientY: 50, pointerType: "touch" });
    fireEvent.pointerLeave(plot(), { pointerType: "touch" });
    expect(tip()).toHaveTextContent("March");
    fireEvent.pointerDown(document.body);
    expect(tip()).toBeNull();
  });

  it("a finger that moves the page takes the numbers away", () => {
    render(chart());
    fireEvent.pointerDown(plot(), { clientX: 590, clientY: 50, pointerType: "touch" });
    fireEvent.pointerCancel(plot(), { pointerType: "touch" });
    fireEvent.pointerLeave(plot(), { pointerType: "touch" });
    expect(tip()).toBeNull();
    expect(plot()).toHaveClass("touch-pan-y");
  });

  it("a press with the mouse does not go to the first point", () => {
    render(chart());
    vi.spyOn(HTMLElement.prototype, "matches").mockImplementation(() => false);
    act(() => plot().focus());
    expect(tip()).toBeNull();
    expect(said()).toBe("");
  });

  /** From where to where the tooltip stands, and the band behind the row it is about. */
  const stands = () => {
    const [x, y] = /translate\((.+)px, (.+)px\)/.exec(tip()!.style.transform)!.slice(1).map(Number) as [number, number];
    const band = plot().querySelector<HTMLElement>(".bg-hover")!.style;
    return { x, y, from: Number.parseFloat(band.left), to: Number.parseFloat(band.left) + Number.parseFloat(band.width), above: Number.parseFloat(band.top), under: Number.parseFloat(band.top) + Number.parseFloat(band.height) };
  };

  it("the tooltip stands after its row, and before it where there is no room after", () => {
    render(chart());
    fireEvent.pointerMove(plot(), { clientX: 60, clientY: 50 });
    let at = stands();
    expect(num(barAt(0, 0)!, "x")).toBeGreaterThan(at.from);
    expect(num(barAt(0, 1)!, "x")).toBeLessThan(at.to);
    expect(at.x).toBeCloseTo(at.to + 8);
    fireEvent.pointerMove(plot(), { clientX: 590, clientY: 50 });
    at = stands();
    expect(at.x + TIP.width).toBeCloseTo(at.from - 8);
    expect(tip()).toHaveAttribute("dir", "ltr");
  });

  it("the tooltip stands under its row in a sideways chart, and over the last one", () => {
    render(chart({ orientation: "horizontal", children: three[0] }));
    fireEvent.pointerMove(plot(), { clientX: 200, clientY: 20 });
    let at = stands();
    expect(at.y).toBeCloseTo(at.under + 8);
    fireEvent.pointerMove(plot(), { clientX: 200, clientY: 200 });
    at = stands();
    expect(at.y + TIP.height).toBeCloseTo(at.above - 8);
  });

  it("from right to left the tooltip stands on the left of its row", () => {
    render(<div style={{ direction: "rtl" }}>{chart()}</div>);
    fireEvent.pointerMove(plot(), { clientX: 500, clientY: 50 });
    const at = stands();
    expect(tip()).toHaveTextContent("January");
    expect(tip()).toHaveAttribute("dir", "rtl");
    expect(at.x + TIP.width).toBeCloseTo(at.from - 8);
    expect(num(barAt(0, 1)!, "x")).toBeGreaterThan(at.from);
    expect(num(barAt(0, 0)!, "x")).toBeLessThan(at.to);
  });

  it("Escape is heard before a dialog that listens on the document", () => {
    const dialog = vi.fn();
    document.addEventListener("keydown", dialog, true);
    render(chart());
    fireEvent.pointerMove(plot(), { clientX: 590, clientY: 50 });
    press("Escape");
    expect(dialog).not.toHaveBeenCalled();
    press("Escape");
    expect(dialog).toHaveBeenCalledTimes(1);
    document.removeEventListener("keydown", dialog, true);
  });

  it("Escape takes the numbers away, and nothing else hears it", () => {
    const heard = vi.fn();
    render(<div onKeyDown={heard}>{chart()}</div>);
    fireEvent.pointerMove(plot(), { clientX: 590, clientY: 50 });
    press("Escape");
    expect(tip()).toBeNull();
    expect(heard).not.toHaveBeenCalled();
    press("Escape");
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it("a press chooses the bar it is on, or the nearest of its row", () => {
    const onSelect = vi.fn();
    render(chart({ onSelect }));
    const lost = barAt(1, 1)!;
    fireEvent.click(plot(), { clientX: num(lost, "x") + 3, clientY: num(lost, "y") + 3 });
    expect(onSelect).toHaveBeenLastCalledWith({ row: rows[1], index: 1, field: "lost", value: 8 });
    fireEvent.click(plot(), { clientX: num(barAt(1, 0)!, "x") - 4, clientY: 200 });
    expect(onSelect).toHaveBeenLastCalledWith({ row: rows[1], index: 1, field: "won", value: 65 });
  });
});

describe("the keyboard", () => {
  beforeEach(() => vi.spyOn(HTMLElement.prototype, "matches").mockImplementation(() => true));

  it("reaches each point of each series, and says it", () => {
    render(chart());
    expect(plot()).toHaveAttribute("tabindex", "0");
    expect(plot()).toHaveAccessibleName("Deals, by month");
    act(() => plot().focus());
    const heard = new Set([said()]);
    for (let series = 0; series < 3; series++) {
      press("Home");
      heard.add(said());
      for (let row = 0; row < 2; row++) {
        press("ArrowRight");
        heard.add(said());
      }
      press("ArrowDown");
    }
    const every = rows.flatMap((row) => [`${row.month}. Won: ${row.won}`, `${row.month}. Lost: ${row.lost}`, `${row.month}. Goal: ${row.goal}`]);
    expect([...heard].sort()).toEqual(every.sort());
  });

  it("stops at the ends, and the tooltip and the mark follow", () => {
    render(chart());
    act(() => plot().focus());
    press("ArrowLeft");
    expect(said()).toBe("January. Won: 40");
    press("End");
    press("ArrowRight");
    press("ArrowDown");
    expect(said()).toBe("March. Lost: 21");
    expect(tip()).toHaveTextContent("March");
    expect(barAt(2, 1)).toHaveAttribute("data-now");
    expect(bars().filter((bar) => bar.hasAttribute("data-now"))).toHaveLength(1);
    act(() => plot().blur());
    expect(bars().filter((bar) => bar.hasAttribute("data-now"))).toHaveLength(0);
  });

  it("keeps the mark when the numbers change, and takes it off the old one", async () => {
    const { rerender } = render(chart());
    act(() => plot().focus());
    press("ArrowRight");
    expect(barAt(0, 0)).not.toHaveAttribute("data-now");
    rerender(chart({ data: rows.map((row) => ({ ...row, won: row.won + 100 })) }));
    // The engine puts another drawing in the place of the old one.
    const old = barAt(1, 0)!;
    const other = old.cloneNode() as SVGElement;
    other.removeAttribute("data-now");
    await act(async () => old.replaceWith(other));
    expect(bars().filter((bar) => bar.hasAttribute("data-now"))).toEqual([other]);
    other.replaceWith(old);
  });

  it("goes down the rows of a sideways chart", () => {
    render(chart({ orientation: "horizontal" }));
    act(() => plot().focus());
    press("ArrowDown");
    press("ArrowRight");
    expect(said()).toBe("February. Lost: 8");
  });

  it("follows the way people read from right to left, as the drawing does", () => {
    render(<div dir="rtl" style={{ direction: "rtl" }}>{chart()}</div>);
    expect(num(barAt(0, 0)!, "x")).toBeGreaterThan(num(barAt(2, 0)!, "x"));
    act(() => plot().focus());
    press("ArrowLeft");
    expect(said()).toBe("February. Won: 65");
  });

  it("chooses with Enter and with the space bar, and not what is missing", () => {
    const onSelect = vi.fn();
    render(
      <BarChart data={[{ x: "A", n: 4 }, { x: "B", n: null }]} x="x" label="Odd" onSelect={onSelect}>
        <Series field="n" label="N" />
      </BarChart>,
    );
    act(() => plot().focus());
    press("Enter");
    press(" ");
    expect(onSelect.mock.calls).toEqual([[{ row: { x: "A", n: 4 }, index: 0, field: "n", value: 4 }], [{ row: { x: "A", n: 4 }, index: 0, field: "n", value: 4 }]]);
    press("ArrowRight");
    expect(said()).toBe("B. N: missing");
    press("Enter");
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  it("leaves the keys it has no use for to the page", () => {
    render(chart({ children: three[0] }));
    act(() => plot().focus());
    expect(press("ArrowDown")).toBe(true);
    expect(press("Tab")).toBe(true);
    expect(press("ArrowRight")).toBe(false);
    act(() => plot().blur());
    expect(tip()).toBeNull();
  });
});

describe("nothing to show yet, or at all", () => {
  it("says there is no data, in the app's words when it has them", () => {
    const { rerender } = render(chart({ data: [] }));
    expect(screen.getByRole("figure", { name: "Deals, by month" })).toHaveTextContent("No data");
    rerender(chart({ data: [], emptyLabel: "No deal has been won yet" }));
    expect(screen.getByText("No deal has been won yet")).toHaveClass("h-64");
    expect(screen.queryByText("No data")).toBeNull();
    expect(screen.queryByRole("application")).toBeNull();
    expect(all("legend-entry")).toHaveLength(0);
  });

  it("is busy while it loads, as tall as it will be, and shows no old numbers", () => {
    render(chart({ loading: true, size: "lg" }));
    const figure = screen.getByRole("figure", { name: "Deals, by month" });
    expect(figure).toHaveAttribute("aria-busy", "true");
    expect(figure.querySelector(".h-96 .animate-pulse")).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByText("No data")).toBeNull();
    expect(all("mark")).toHaveLength(0);
    for (const entry of screen.getAllByRole("button")) expect(entry).toBeDisabled();
  });

  it("may load before its series are known", () => {
    render(
      <BarChart data={[]} x="x" label="Boats" loading>
        {null}
      </BarChart>,
    );
    expect(screen.getByRole("figure")).toHaveAttribute("aria-busy", "true");
  });

  it("draws once the numbers are there", () => {
    const { rerender } = render(chart({ loading: true, data: [] }));
    rerender(chart());
    expect(bars()).toHaveLength(6);
    expect(screen.getByRole("figure")).not.toHaveAttribute("aria-busy");
  });
});

describe("the theme", () => {
  it("writes no colour of its own, so a change of theme draws nothing again", async () => {
    render(chart({ children: [...three, <ReferenceLine key="r" at={55} label="Record" />] }));
    const figure = screen.getByRole("figure");
    expect(plot().innerHTML).not.toMatch(/#[0-9a-f]{3,8}\b|rgb|hsl/i);
    const painted = [...plot().querySelectorAll("svg *")].flatMap((part) => ["fill", "stroke"].map((name) => part.getAttribute(name)));
    for (const colour of painted) expect(colour ?? "none").toMatch(/^(none|var\(--[\w-]+\))$/);
    const seen = vi.fn();
    const watcher = new MutationObserver(seen);
    watcher.observe(figure, { subtree: true, childList: true, attributes: true, characterData: true });
    document.documentElement.dataset.theme = "dark";
    await act(() => new Promise((done) => setTimeout(done, 20)));
    watcher.disconnect();
    delete document.documentElement.dataset.theme;
    expect(seen).not.toHaveBeenCalled();
  });

  it("takes the width it is given and the height of its size, and measures again when that changes", () => {
    const watched: (() => void)[] = [];
    vi.stubGlobal("ResizeObserver", class { constructor(private tell: () => void) {} observe() { watched.push(this.tell); } disconnect() {} });
    render(chart({ size: "sm" }));
    expect(screen.getByRole("figure")).toHaveClass("w-full", "min-w-0");
    expect(plot().parentElement).toHaveClass("h-40");
    const before = num(plot().querySelector("svg")!, "width");
    const full = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth")!;
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => 400 });
    act(() => watched.forEach((tell) => tell()));
    Object.defineProperty(HTMLElement.prototype, "clientWidth", full);
    vi.unstubAllGlobals();
    expect([before, num(plot().querySelector("svg")!, "width")]).toEqual([600, 400]);
  });

  it("gives a number on a bar an edge when colours are forced", () => {
    render(chart({ showValues: true }));
    for (const label of all("value-label")) expect(label).toHaveClass("forced-colors:stroke-[Canvas]");
  });

  it("hands the caller's own attributes to the figure", () => {
    render(chart({ className: "w-80", id: "deals" }));
    expect(screen.getByRole("figure")).toHaveClass("w-80");
    expect(screen.getByRole("figure")).toHaveAttribute("id", "deals");
  });
});

// Safari draws such a text wrong when it has letter spacing, and two lines of one text on top of each other (#478).
// jsdom draws no letters, so this holds the rule. The letters are looked at in packages/ui/screenshots/chart-text.spec.ts.
describe("words in another script", () => {
  const ports = [
    { month: "ميناء الملك", won: 40, lost: 1, goal: 1 },
    { month: "North Quay", won: 65, lost: 1, goal: 1 },
  ];
  const lines = [<ReferenceLine key="a" at={20} label="الهدف" />, <ReferenceLine key="r" at={60} label="Record" />];
  const label = (words: string) => all("value-label").find((one) => one.textContent!.startsWith(words))!;

  it("has no letter spacing, and Latin words keep theirs", () => {
    render(chart({ data: ports, showValues: true, children: [three[0], ...lines] }));
    const texts = [...plot().querySelectorAll<SVGTextElement>("text")];
    expect(texts.map((text) => text.textContent)).toEqual(expect.arrayContaining(["ميناء الملك", "North Quay", "الهدف", "Record60"]));
    for (const text of texts) expect([text.textContent, text.style.letterSpacing !== ""]).toEqual([text.textContent, /[\u0600-\u06ff]/.test(text.textContent!)]);
  });

  it("writes each line of it as a text of its own, under one label", () => {
    render(chart({ data: ports, children: [three[0], ...lines] }));
    const [arabic, latin] = [label("الهدف"), label("Record")];
    expect(arabic.tagName).toBe("g");
    expect(arabic.querySelector("tspan")).toBeNull();
    const [first, second] = [...arabic.querySelectorAll("text")];
    expect([first!.textContent, second!.textContent]).toEqual(["الهدف", "20"]);
    expect(num(second!, "y") - num(first!, "y")).toBe(16);
    expect(second).toHaveClass("fill-foreground");
    expect(first).toHaveClass("fill-muted");
    // Latin lines are parts of one text, as before.
    expect(latin.tagName).toBe("text");
    expect(latin.querySelectorAll("tspan")).toHaveLength(2);
  });
});

describe("one series is in the brand's colour", () => {
  const won = <Series field="won" label="Won" />;
  const lost = <Series field="lost" label="Lost" />;
  const classes = () => bars().map((bar) => bar.getAttribute("class")!.match(/fill-(primary|chart-\d)/)![0]);

  it("paints the bars, the one the keyboard is on and its mark in the tooltip", () => {
    render(chart({ children: [<React.Fragment key="w">{won}</React.Fragment>, <ReferenceLine key="r" at={60} label="Record" />] }));
    expect(classes()).toEqual(["fill-primary", "fill-primary", "fill-primary"]);
    act(() => plot().focus());
    press("ArrowRight");
    expect(barAt(1, 0)).toHaveAttribute("data-now");
    expect(tip()!.querySelector("rect")).toHaveClass("fill-primary", "stroke-primary");
  });

  it("is in the first chart colour when colours are forced, and so is its mark in the tooltip", () => {
    render(chart({ children: won }));
    act(() => plot().focus());
    for (const bar of bars()) expect(bar).toHaveClass("forced-colors:fill-chart-1");
    expect(tip()!.querySelector("rect")).toHaveClass("forced-colors:fill-chart-1", "forced-colors:stroke-chart-1");
  });

  it("paints a series that is drawn as a line, when it is the only one", () => {
    render(chart({ children: <Series field="goal" label="Goal" as="line" /> }));
    expect(all("mark")[0]).toHaveClass("stroke-primary");
    expect(document.querySelector("circle[data-row]")).toHaveClass("fill-primary");
  });

  it("counts what the app writes: two keep their colours when one is hidden", () => {
    render(chart({ children: [won, lost].map((one, i) => React.cloneElement(one, { key: i })) }));
    fireEvent.click(screen.getByRole("button", { name: "Won" }));
    expect(classes()).toEqual(["fill-chart-2", "fill-chart-2", "fill-chart-2"]);
    fireEvent.click(screen.getByRole("button", { name: "Lost" }));
    fireEvent.click(screen.getByRole("button", { name: "Won" }));
    expect(classes()).toEqual(["fill-chart-1", "fill-chart-1", "fill-chart-1"]);
  });

  it("counts two series of one field as two", () => {
    render(chart({ children: [<Series key="a" field="won" label="Won" />, <Series key="b" field="won" label="Won again" />] }));
    expect(barAt(0, 0)).toHaveClass("fill-chart-1");
    expect(barAt(0, 1)).toHaveClass("fill-chart-2");
  });

  it("takes the chart colours when a series is added to a chart that is shown, and goes back", async () => {
    const one = <BarChart data={rows} x="month" label="Deals">{won}</BarChart>;
    const two = <BarChart data={rows} x="month" label="Deals">{won}{lost}</BarChart>;
    const { rerender } = render(one);
    act(() => plot().focus());
    press("ArrowRight");
    // The engine draws new marks, and the outline is put on them a moment later.
    await act(async () => rerender(two));
    expect(barAt(0, 0)).toHaveClass("fill-chart-1");
    expect(barAt(0, 1)).toHaveClass("fill-chart-2");
    expect(barAt(1, 0)).toHaveAttribute("data-now");
    await act(async () => rerender(one));
    expect(classes()).toEqual(["fill-primary", "fill-primary", "fill-primary"]);
    expect(barAt(1, 0)).toHaveAttribute("data-now");
  });

  it("is drawn in it when the app takes away the series that a person had hidden", () => {
    const { rerender } = render(<BarChart data={rows} x="month" label="Deals">{won}{lost}</BarChart>);
    fireEvent.click(screen.getByRole("button", { name: "Lost" }));
    rerender(<BarChart data={rows} x="month" label="Deals">{won}</BarChart>);
    expect(classes()).toEqual(["fill-primary", "fill-primary", "fill-primary"]);
  });
});
