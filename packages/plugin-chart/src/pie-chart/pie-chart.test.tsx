import * as React from "react";
import { act, fireEvent, render as draw, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PieChart, type PieChartProps } from "@8gn1/plugin-chart";
import { giveSize, staySilent } from "../../test/place";
import { outline, slicesOf, writeShares } from "./pie-slices";

// The drawing is 600 wide and 240 high here: the middle is at 300, 120, and the circle reaches 117 from it.
giveSize();
staySilent();

type Row = { kind: string; t: number | null };
const rows = (...values: (number | null)[]): Row[] => values.map((t, i) => ({ kind: `K${i + 1}`, t }));
const four = rows(40, 30, 20, 10);
const nine = rows(412, 38, 265, 190, 21, 144, 96, 12, 7);

const render = (ui: React.ReactElement) => draw(ui, { wrapper: React.StrictMode });
const chart = (data: Row[] = four, props: Partial<PieChartProps<Row>> = {}) => <PieChart data={data} name="kind" value="t" label="Cargo" {...props} />;

const plot = () => screen.getByRole("application");
const press = (key: string) => fireEvent.keyDown(plot(), { key });
const said = () => screen.getByRole("status").textContent;
const tip = () => plot().querySelector<HTMLElement>("[dir].absolute");
const marks = () => [...document.querySelectorAll<SVGPathElement>("path[data-8gn1-chart-mark]")];
const entries = () => [...document.querySelectorAll<HTMLElement>("[data-8gn1-chart-legend-entry]")];
const listed = () => entries().map((one) => one.textContent);
/** The table, a list for each row: its name, then its cells. */
const table = () => [...document.querySelectorAll("table tr")].map((row) => [...row.children].map((cell) => cell.textContent));
/** A press at an angle, in degrees clockwise from the top, at a distance from the middle. */
const at = (degrees: number, far = 80) => ({ clientX: 300 + far * Math.sin((degrees * Math.PI) / 180), clientY: 120 - far * Math.cos((degrees * Math.PI) / 180) });
/** jsdom has no `PointerEvent`, so a plain event would have no place. */
const pointer = (type: string, on: Element, where: { clientX: number; clientY: number }, pointerType = "mouse") => {
  const event = new MouseEvent(type, { bubbles: true, ...where });
  Object.defineProperty(event, "pointerType", { value: pointerType });
  fireEvent(on, event);
};

describe("the shares", () => {
  const sum = (words: (string | undefined)[]) => words.reduce((all, one) => all + (one && !one.startsWith("<") ? Number(one.replace("%", "")) : 0), 0);

  it("make 100 as they are written", () => {
    expect(writeShares([1, 1, 1])).toEqual(["34%", "33%", "33%"]);
    expect(writeShares([40, 30, 20, 10])).toEqual(["40%", "30%", "20%", "10%"]);
    for (let n = 2; n <= 6; n++) expect(sum(writeShares(Array.from({ length: n }, (_, i) => 7 + i * 3)))).toBeCloseTo(100, 8);
  });

  it("give what is left to the largest rests, not to the first", () => {
    expect(writeShares([10.4, 10.7, 78.9])).toEqual(["10%", "11%", "79%"]);
  });

  it("get a decimal, up to two, where a part would be written as nothing", () => {
    expect(writeShares([995, 5])).toEqual(["99.5%", "0.5%"]);
    expect(writeShares([99900, 60, 40])).toEqual(["99.90%", "0.06%", "0.04%"]);
  });

  it("say that a part is under the smallest share, and the largest does not read as the whole", () => {
    expect(writeShares([1_000_000, 1, 1])).toEqual(["99.99%", "<0.01%", "<0.01%"]);
    expect(writeShares([1, 1_000_000])).toEqual(["<0.01%", "99.99%"]);
  });

  it("never give the larger part the smaller share", () => {
    expect(writeShares([1_000_001, 1_000_000, 1])).toEqual(["50.00%", "50.00%", "<0.01%"]);
    expect(writeShares([5_352_135, 5_350_480, 2, 2])).toEqual(["50.01%", "49.99%", "<0.01%", "<0.01%"]);
  });

  it("get no decimal for a part that is one in a hundred, and none is under what it is", () => {
    // 1 / 98 of 100 / 98 is a hair under one in a hundred in a computer.
    expect(writeShares([1, 1, 98])).toEqual(["1%", "1%", "98%"]);
    for (let n = 1; n < 40; n++) expect(writeShares([n, 9999 * n])).toEqual(["0.01%", "99.99%"]);
  });

  it("are none where there is no part, and nothing is a part that is not over zero", () => {
    expect(writeShares([0, 0])).toEqual([undefined, undefined]);
    expect(writeShares([5, 0, null, -3])).toEqual(["100%", "0%", undefined, undefined]);
    expect(writeShares([1e308, 1e308])).toEqual(["50%", "50%"]);
  });
});

describe("an app that writes its own shares", () => {
  const german = (share: number, places: number) => `${(share * 100).toFixed(places).replace(".", ",")} %`;

  it("is given a part of 1 and the decimals the chart wants, also where a part is under the smallest share", () => {
    expect(writeShares([995, 5], german)).toEqual(["99,5 %", "0,5 %"]);
    expect(writeShares([1_000_000, 1], german)).toEqual(["99,99 %", "<0,01 %"]);
    const asked = vi.fn(() => "x");
    writeShares([3, 1], asked);
    expect(asked.mock.calls).toEqual([
      [0.75, 0],
      [0.25, 0],
    ]);
  });

  it("has them wherever a share is seen or read out: the list, the table, the tooltip and what is said", () => {
    render(chart(four, { formatShare: german }));
    expect(listed()[0]).toBe("K1 40 40 %");
    expect(table()[0]).toEqual(["K1", "40", "40 %"]);
    press("End");
    expect(tip()!.textContent).toContain("10 %");
    expect(said()).toBe("K4. 10, 10 %");
    expect(document.querySelector("figure")!.textContent).not.toMatch(/\d%/);
  });
});

describe("the outline of a slice", () => {
  const ring = { cx: 100, cy: 100, inner: 60, outer: 90 };

  it("has no arc and no long number, which two machines may draw differently", () => {
    for (const inner of [0, 60]) {
      const path = outline({ ...ring, inner, start: 90, end: 90 - 125.16455696 });
      expect(path).toMatch(/^[MLCZ\d., -]+$/);
      expect(path).not.toMatch(/\.\d{4}|e/);
    }
  });

  it("goes round the circle", () => {
    const numbers = (path: string) => path.match(/[MC][^MLCZ]+/g)!.map((part) => part.slice(1).split(" ").at(-1)!.split(",").map(Number) as [number, number]);
    expect(outline({ ...ring, start: 90, end: 0 })).toMatch(/^M100,10C.* 190,100L160,100C.* 100,40Z$/);
    expect(outline({ ...ring, inner: 0, start: 90, end: 450 }).match(/C/g)).toHaveLength(4);
    for (const [x, y] of numbers(outline({ ...ring, inner: 0, start: 90, end: -200 }))) expect(Math.hypot(x - 100, y - 100)).toBeCloseTo(90, 2);
  });

  it("is as far from the middle halfway along a curve as at its ends", () => {
    const [from, ...to] = outline({ ...ring, inner: 0, start: 90, end: 0 }).match(/[\d.]+/g)!.map(Number).reduce<[number, number][]>((all, one, i, list) => (i % 2 ? [...all, [list[i - 1]!, one]] : all), []);
    const half = (axis: 0 | 1) => (from![axis] + 3 * to[0]![axis] + 3 * to[1]![axis] + to[2]![axis]) / 8 - 100;
    expect(Math.hypot(half(0), half(1))).toBeCloseTo(90, 1);
  });

  it("has no line from the middle where one slice is all of it", () => {
    expect(outline({ ...ring, inner: 0, start: 90, end: -270 })).not.toContain("L");
    expect(outline({ ...ring, start: 90, end: -270 })).toMatch(/^M100,10C[^L]*ZM100,40C[^L]*Z$/);
  });
});

describe("more than six", () => {
  it("keeps the five largest in their order and folds the rest into the sixth, the largest first", () => {
    const { slices } = slicesOf(nine, "kind", "t", "Other");
    expect(slices.map((one) => [one.name, one.value])).toEqual([["K1", 412], ["K3", 265], ["K4", 190], ["K6", 144], ["K7", 96], ["Other", 78]]);
    expect(slices[5]!.members!.map((one) => one.value)).toEqual([38, 21, 12, 7]);
  });

  it("keeps the first of two that are equal, wherever the line is drawn", () => {
    expect(slicesOf(rows(1, 1, 1, 1, 1, 1, 1), "kind", "t", "Other").slices.map((one) => one.name)).toEqual(["K1", "K2", "K3", "K4", "K5", "Other"]);
  });

  it("folds a row that is itself called Other with the rest, however large, so that one entry has the name", () => {
    const named = [...rows(500, 40, 30, 20, 10, 5, 1).map((row, i) => (i === 0 ? { ...row, kind: " other " } : row))];
    const { slices } = slicesOf(named, "kind", "t", "Other");
    expect(slices.map((one) => one.name)).toEqual(["K2", "K3", "K4", "K5", "K6", "Other"]);
    expect(slices.at(-1)!.members!.map((one) => one.name)).toEqual([" other ", "K7"]);
    expect(slices.at(-1)!.value).toBe(501);
    // In the app's own word, and not in ours.
    const own = named.map((row, i) => (i === 0 ? { ...row, kind: "Sonstige" } : row));
    expect(slicesOf(own, "kind", "t", "Sonstige").slices.filter((one) => one.name === "Sonstige")).toHaveLength(1);
    expect(slicesOf(own, "kind", "t", "Other").slices.map((one) => one.name)).toContain("Sonstige");
  });

  it("leaves a row called Other where nothing is folded", () => {
    const six = rows(6, 5, 4, 3, 2, 1).map((row, i) => (i === 0 ? { ...row, kind: "Other" } : row));
    expect(slicesOf(six, "kind", "t", "Other").slices).toHaveLength(6);
    expect(slicesOf(six, "kind", "t", "Other").slices[0]).toMatchObject({ name: "Other", index: 0 });
  });

  it("gives onSelect no row of Other that has nothing in it", () => {
    const onSelect = vi.fn();
    render(chart(rows(9, 8, 7, 6, 5, 4, 0, null), { onSelect }));
    press("End");
    press("Enter");
    expect(onSelect.mock.calls[0]![0].other).toEqual([{ row: { kind: "K6", t: 4 }, index: 5, field: "t", value: 4 }]);
  });

  it("folds nothing for six", () => {
    expect(slicesOf(rows(1, 2, 3, 4, 5, 6), "kind", "t", "Other").slices).toHaveLength(6);
  });

  it("ranks a missing number last, adds nothing under zero, and is missing when all in it are", () => {
    expect(slicesOf(rows(null, 1, 2, 3, 4, 5, -6), "kind", "t", "Other").slices.at(-1)).toMatchObject({ value: 0 });
    expect(slicesOf(rows(1, 2, 3, 4, 5, null, null), "kind", "t", "Other").slices.at(-1)).toMatchObject({ value: null });
    expect(slicesOf(rows(9, 9, 9, 9, 9, 5, 2, -4), "kind", "t", "Other").slices.at(-1)).toMatchObject({ value: 7 });
  });

  it("says what is in it in the tooltip and the table, and gives its rows to onSelect", () => {
    const onSelect = vi.fn();
    render(chart([...nine, ...rows(1, 2).map((one) => ({ ...one, kind: `Z${one.kind}` }))], { onSelect }));
    expect(listed().at(-1)).toBe("Other 81 7%");
    press("End");
    expect(tip()!.textContent).toBe("Other7%81K238K521K812K97ZK22+11Total1,188");
    expect(said()).toBe("Other. 81, 7%. K2: 38. K5: 21. K8: 12. K9: 7. ZK2: 2. +1: 1");
    press("Enter");
    const point = onSelect.mock.calls[0]![0];
    expect(point).toMatchObject({ row: null, index: null, field: "t", value: 81 });
    expect(point.other.map((one: { index: number; value: number }) => [one.index, one.value])).toEqual([[1, 38], [4, 21], [7, 12], [8, 7], [10, 2], [9, 1]]);
    const all = table();
    expect(all.slice(0, 7).map((row) => row.join(" "))).toEqual(["K1 412 35%", "K3 265 22%", "K4 190 16%", "K6 144 12%", "K7 96 8%", "Other 81 7%", "Other"]);
    expect(all.slice(7).map((row) => row[0])).toEqual(["K2", "K5", "K8", "K9", "ZK2", "ZK1", "Total"]);
    expect(sum(all.slice(0, 6).map((row) => row[2]!))).toBe(100);
  });

  it("makes what it does not name add up: a number below zero is no part of it", () => {
    render(chart(rows(412, 38, 265, 190, 21, 144, 96, 12, 7, 3, 2, -50), { label: "Below zero" }));
    vi.mocked(console.warn).mockClear();
    press("End");
    expect(tip()!.textContent).toBe("Other7%83K238K521K812K97K103+22Total1,190");
    expect(said()).toContain("+2: 2");
  });
  const sum = (words: string[]) => words.reduce((all, one) => all + Number.parseFloat(one), 0);
});

describe("a pie says what it is", () => {
  it("is a figure with its name, a list of every slice, and a table", () => {
    render(chart());
    expect(screen.getByRole("figure", { name: "Cargo" })).toHaveAttribute("data-8gn1-chart", "kind=pie");
    expect(listed()).toEqual(["K1 40 40%", "K2 30 30%", "K3 20 20%", "K4 10 10%"]);
    expect(screen.getByRole("button", { name: "K1 40 40%" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("table", { name: "Cargo" })).toBeInTheDocument();
    expect(table()).toEqual([["K1", "40", "40%"], ["K2", "30", "30%"], ["K3", "20", "20%"], ["K4", "10", "10%"], ["Total", "100"]]);
    expect(marks()).toHaveLength(4);
    expect(marks().map((one) => one.getAttribute("class")!.match(/fill-chart-\d/)![0])).toEqual(["fill-chart-1", "fill-chart-2", "fill-chart-3", "fill-chart-4"]);
  });

  it("lists a row with no name by its number", () => {
    render(chart([{ kind: undefined as unknown as string, t: 3 }, { kind: "K2", t: 1 }]));
    expect(listed()).toEqual([" 3 75%", "K2 1 25%"]);
  });

  it("lists one slice too, with no button, for there is nothing to hide", () => {
    render(chart(rows(7)));
    expect(listed()).toEqual(["K1 7 100%"]);
    expect(within(screen.getByRole("group")).queryByRole("button")).toBeNull();
    expect(marks()).toHaveLength(1);
    expect(marks()[0]!.getAttribute("class")).toContain("stroke-none");
    // A pie keeps the chart colours, also with one slice: the brand's is for one series of a bar or line chart.
    expect(marks()[0]).toHaveClass("fill-chart-1");
    expect(screen.getByRole("group").querySelector("rect")).toHaveClass("fill-chart-1");
  });

  it("draws no slice for what is missing, zero, under zero or no number, and says which is which", () => {
    const warn = vi.mocked(console.warn);
    render(chart([...rows(5, null, 0, -3), { kind: "K5", t: "9" as unknown as number }, { kind: "K6", t: Number.NaN }]));
    expect(marks()).toHaveLength(1);
    expect(listed()).toEqual(["K1 5 100%", "K2 missing", "K3 0 0%", "K4 -3", "K5 missing", "K6 missing"]);
    expect(table().map((row) => row.join(" ").trim())).toEqual(["K1 5 100%", "K2 missing", "K3 0 0%", "K4 -3", "K5 missing", "K6 missing", "Total 5"]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("below zero"));
    warn.mockClear();
  });

  it("shows an empty circle where all are zero, and keeps the list", () => {
    render(chart(rows(0, 0)));
    expect(marks()).toHaveLength(0);
    expect(plot().querySelectorAll("circle")).toHaveLength(1);
    expect(listed()).toEqual(["K1 0", "K2 0"]);
    press("ArrowRight");
    pointer("pointerdown", plot(), at(90));
    expect(tip()).toBeNull();
  });

  it("says it has no data, with no list", () => {
    render(chart([], { emptyLabel: "Nothing landed" }));
    expect(screen.getByText("Nothing landed")).toBeInTheDocument();
    expect(screen.queryByRole("group")).toBeNull();
    expect(screen.queryByRole("application")).toBeNull();
  });

  it("loads with the shape of a pie, or of a ring, and no list", () => {
    const { rerender } = render(chart(four, { loading: true }));
    expect(screen.getByRole("figure")).toHaveAttribute("aria-busy", "true");
    expect(document.querySelector("circle")).toHaveAttribute("r", "25");
    expect(screen.queryByRole("group")).toBeNull();
    rerender(chart(four, { loading: true, donut: true }));
    expect(document.querySelector("circle")).toHaveAttribute("r", "40");
  });

  it("writes its words in the app's language, and the numbers in the app's way", () => {
    render(chart([...rows(1, 2, 3, 4, 5, 6, null)], { otherLabel: "Autres", totalLabel: "Somme", missingLabel: "absent", format: (value) => `${value} t` }));
    expect(listed().at(-1)).toBe("Autres 1 t 5%");
    expect(table().map((row) => row[0])).toContain("Somme");
    expect(table().flat()).toContain("absent");
    press("Home");
    expect(tip()!.textContent).toContain("Somme");
  });

  it("never writes a small number as 0, and keeps thirteen digits", () => {
    render(chart(rows(1e-7, 1_234_567_890_123)));
    expect(listed()).toEqual(["K1 0.0000001 <0.01%", "K2 1,234,567,890,123 99.99%"]);
  });

  it("adds without the leftovers of a computer", () => {
    render(chart(rows(0.1, 0.2)));
    expect(table().at(-1)).toEqual(["Total", "0.3"]);
  });

  it("tells a developer of a field that no row has, and not while it loads", () => {
    const warn = vi.mocked(console.warn);
    render(<PieChart data={four} name="kind" value={"tons" as "t"} label="Not here yet" loading />);
    expect(warn).not.toHaveBeenCalled();
    render(<PieChart data={four} name="kind" value={"tons" as "t"} label="Wrong field" />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('asks for "tons"'));
    warn.mockClear();
  });
});

describe("hiding a slice", () => {
  const entry = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name} `) });

  it("shares the circle and the total among what is shown, and keeps the table whole", () => {
    render(chart());
    fireEvent.click(entry("K1"));
    expect(listed()).toEqual(["K1 40", "K2 30 50%", "K3 20 33%", "K4 10 17%"]);
    expect(entry("K1")).toHaveAttribute("aria-pressed", "false");
    expect(marks()).toHaveLength(3);
    expect(table()[0]).toEqual(["K1", "40", "40%"]);
    expect(table().at(-1)).toEqual(["Total", "100"]);
    press("Home");
    expect(tip()!.textContent).toBe("K250%30Total60");
    // A colour is the slice's own, whatever is hidden before it.
    expect(marks()[0]!.getAttribute("class")).toContain("fill-chart-2");
    expect(tip()!.querySelector("rect")!.getAttribute("class")).toContain("fill-chart-2");
  });

  it("leaves an empty circle when all are hidden, and brings them back", () => {
    render(chart());
    for (const name of ["K1", "K2", "K3", "K4"]) fireEvent.click(entry(name));
    expect(marks()).toHaveLength(0);
    expect(plot().querySelectorAll("circle")).toHaveLength(1);
    press("End");
    expect(tip()).toBeNull();
    fireEvent.click(entry("K3"));
    expect(listed()[2]).toBe("K3 20 100%");
  });

  it("is remembered by the slice, also of two with one name, when the rows change", () => {
    const two = [{ kind: "A", t: 1 }, { kind: "A", t: 2 }, { kind: "B", t: 3 }];
    const { rerender } = render(chart(two));
    fireEvent.click(screen.getAllByRole("button", { name: /^A / })[1]!);
    expect(listed()).toEqual(["A 1 25%", "A 2", "B 3 75%"]);
    rerender(chart([{ kind: "C", t: 4 }, ...two]));
    expect(listed()).toEqual(["C 4 50%", "A 1 13%", "A 2", "B 3 37%"]);
  });
});

describe("the keyboard", () => {
  it("goes through the slices that are drawn, says each, and stays at the ends", () => {
    render(chart(rows(40, 0, 60)));
    expect(plot()).toHaveAttribute("tabindex", "0");
    expect(document.querySelectorAll("[role=application] [tabindex]:not([tabindex='-1'])")).toHaveLength(0);
    press("ArrowRight");
    expect(said()).toBe("K1. 40, 40%");
    press("ArrowDown");
    press("ArrowRight");
    expect(said()).toBe("K3. 60, 60%");
    press("ArrowLeft");
    press("ArrowUp");
    expect(said()).toBe("K1. 40, 40%");
    press("End");
    expect(said()).toBe("K3. 60, 60%");
    press("Home");
    expect(said()).toBe("K1. 40, 40%");
  });

  it("goes the other way from right to left", () => {
    render(<div style={{ direction: "rtl" }}>{chart()}</div>);
    press("ArrowLeft");
    press("ArrowLeft");
    expect(said()).toContain("K2");
    press("ArrowRight");
    expect(said()).toContain("K1");
  });

  it("outlines the slice it is on", async () => {
    render(chart());
    press("End");
    await act(async () => {});
    expect(marks().filter((one) => "now" in one.dataset).map((one) => one.dataset.slice)).toEqual(["3"]);
  });

  it("chooses with Enter and the space bar, and gives the row", () => {
    const onSelect = vi.fn();
    render(chart(four, { onSelect }));
    press("Enter");
    expect(onSelect).not.toHaveBeenCalled();
    press("End");
    press("Enter");
    press(" ");
    expect(onSelect.mock.calls).toEqual(Array(2).fill([{ row: four[3], index: 3, field: "t", value: 10 }]));
  });

  it("closes the tooltip with Escape, and the press goes no further", () => {
    const outer = vi.fn();
    render(<div onKeyDown={outer}>{chart()}</div>);
    press("Home");
    press("Escape");
    expect(tip()).toBeNull();
    expect(outer.mock.calls.map(([event]) => event.key)).toEqual(["Home"]);
  });

  it("closes the tooltip when the focus leaves", () => {
    render(chart());
    press("Home");
    fireEvent.blur(plot());
    expect(tip()).toBeNull();
  });

  it("keeps its place when a number changes, and closes when the slice goes", () => {
    const { rerender } = render(chart());
    press("ArrowRight");
    press("ArrowRight");
    rerender(chart(rows(40, 60, 20, 10)));
    expect(said()).toBe("K2. 60, 46%");
    expect(tip()!.textContent).toBe("K246%60Total130");
    rerender(chart(rows(40, 0, 20, 10)));
    expect(tip()).toBeNull();
  });
});

describe("the pointer", () => {
  it("opens the slice it is on, and none beside the circle", () => {
    render(chart());
    // 40 % is 144 degrees, then 30 % up to 252, 20 % up to 324.
    for (const [degrees, name] of [[1, "K1"], [143, "K1"], [146, "K2"], [260, "K3"], [330, "K4"], [359, "K4"]] as const) {
      pointer("pointermove", plot(), at(degrees));
      expect(tip()!.textContent).toContain(name);
    }
    pointer("pointermove", plot(), at(90, 130));
    expect(tip()).toBeNull();
  });

  it("runs the other way from right to left", () => {
    render(<div style={{ direction: "rtl" }}>{chart()}</div>);
    pointer("pointermove", plot(), at(30));
    expect(tip()!.textContent).toContain("K4");
    pointer("pointermove", plot(), at(-30));
    expect(tip()!.textContent).toContain("K1");
  });

  it("draws the circle around the middle it reads the pointer by", () => {
    render(chart());
    // The first slice starts at the top of the circle and its last line ends in the middle.
    expect(marks()[0]!.getAttribute("d")).toMatch(/^M300,3C.*L300,120Z$/);
  });

  it("finds nothing in the hole of a ring, and presses nothing there", () => {
    const onSelect = vi.fn();
    render(chart(four, { donut: true, onSelect }));
    pointer("pointermove", plot(), at(90, 40));
    fireEvent.click(plot(), at(90, 40));
    expect(tip()).toBeNull();
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.click(plot(), at(90, 90));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ index: 0 }));
  });

  it("leaves a finger's tooltip open when it lifts, and closes it at a press elsewhere or a swipe", () => {
    render(chart());
    pointer("pointerdown", plot(), at(10), "touch");
    pointer("pointerout", plot(), at(10), "touch");
    expect(tip()).not.toBeNull();
    pointer("pointerdown", document.body, at(10), "touch");
    expect(tip()).toBeNull();
    pointer("pointerdown", plot(), at(10), "touch");
    fireEvent(plot(), new MouseEvent("pointercancel", { bubbles: true }));
    expect(tip()).toBeNull();
    expect(plot().className).toContain("touch-pan-y");
  });

  it("leaves open what the keyboard opened when a mouse leaves", () => {
    render(chart());
    press("End");
    pointer("pointerout", plot(), at(10));
    expect(said()).toContain("K4");
  });

  it("closes a mouse's tooltip when it leaves, and does not say what it passes over", () => {
    render(chart());
    pointer("pointermove", plot(), at(10));
    expect(said()).toBe("");
    pointer("pointerout", plot(), at(10));
    expect(tip()).toBeNull();
  });

  it("draws numbers near the largest a computer has", () => {
    render(chart(rows(1e308, 1e308)));
    expect(marks().map((one) => one.getAttribute("d")!.split(" ").at(-1))).toEqual(["300,237L300,120Z", "300,3L300,120Z"]);
  });

  it("stands its tooltip inside the chart", () => {
    render(chart());
    pointer("pointermove", plot(), at(180));
    const moved = /translate\([\d.]+px, ([\d.]+)px\)/.exec((tip() as HTMLElement).style.transform)!;
    expect(Number(moved[1])).toBeLessThanOrEqual(240 - 60);
  });

  it("says nothing on the console when a row comes and goes", () => {
    const { rerender } = render(chart());
    act(() => rerender(chart(nine)));
    rerender(chart(rows(1)));
    expect(listed()).toEqual(["K1 1 100%"]);
  });
});
