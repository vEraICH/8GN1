import * as React from "react";
import { act, fireEvent, render as draw, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BarChart, type BarChartProps, ReferenceLine, Series } from "@8gn1/plugin-chart";
import { giveSize, staySilent } from "../../test/place";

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
    expect(within(table).getAllByRole("columnheader").map((head) => head.textContent)).toEqual(["Won", "Lost", "Goal"]);
    expect(within(table).getAllByRole("rowheader").map((head) => head.textContent)).toEqual(["January", "February", "March"]);
    const drawn = rows.map((_, row) => [
      ...[0, 1].map((series) => read.length(num(barAt(row, series)!, sideways ? "width" : "height"))),
      read.place(num(document.querySelector(`circle[data-row="${row}"]`)!, sideways ? "cx" : "cy")),
    ]);
    // The numbers on the axis are written at a rounded place, so a number read back is right to a tenth.
    drawn.forEach((row, i) => row.forEach((value, j) => expect(value).toBeCloseTo(Number(cells()[i]![j]), 0)));
    expect(cells()).toEqual(rows.map((row) => [row.won, row.lost, row.goal].map(String)));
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
    expect(cells()).toEqual([["–"], ["–"], ["–"], ["–"], ["0"], ["-4"]]);
    expect(bars().map((bar) => num(bar, "data-row"))).toEqual([4, 5]);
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

  it("writes every name of a few rows, however long, and says each in full in the tooltip and the table", () => {
    const names = ["Container Terminal East", "Container Terminal West", "Breakwatermarinanorthern", ...Array.from({ length: 9 }, (_, i) => `Fisherman's Landing ${i + 1}`)];
    odd(names.map((x) => ({ x, n: 1 })));
    const written = all("axis-label").map((label) => label.textContent!);
    for (const end of ["East", "West", "9"]) expect(written.some((name) => name.endsWith(end))).toBe(true);
    expect(written).toHaveLength(12 + written.filter((name) => /^[\d.]+$/.test(name)).length);
    fireEvent.pointerMove(plot(), { clientX: 60, clientY: 50 });
    expect(tip()).toHaveTextContent("Container Terminal East");
    expect(screen.getByRole("rowheader", { name: "Container Terminal East" })).toBeInTheDocument();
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
    fireEvent.pointerMove(plot(), { clientX: 100, clientY: 50 });
    expect(tip()).not.toHaveTextContent("Won");
    fireEvent.click(entry);
    expect(bars()).toHaveLength(6);
    expect(num(barAt(0, 0)!, "x")).toBeLessThan(num(barAt(0, 1)!, "x"));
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
    expect(said()).toBe("B. N: –");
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

  it("hands the caller's own attributes to the figure", () => {
    render(chart({ className: "w-80", id: "deals" }));
    expect(screen.getByRole("figure")).toHaveClass("w-80");
    expect(screen.getByRole("figure")).toHaveAttribute("id", "deals");
  });
});
