import * as React from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { BarChart, type BarChartProps, LineChart, ReferenceLine, Series } from "@8gn1/plugin-chart";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@8gn1/ui";
import { spacing, useBox } from "../src/chart-text";

/* A page for the check in a real browser: packages/ui/screenshots/chart-text.spec.ts. The other tests have no
   letters, and count six pixels for each. Whether a number has the room it takes can only be seen here. */

type Row = Record<string, string | number | null>;
type Case = Omit<BarChartProps<Row>, "children" | "label" | "x"> & { series: string[]; compared?: [number, string][]; lines?: boolean; labels?: string[] };

const at = (name: string, ...numbers: (number | null)[]): Row => Object.fromEntries([["x", name], ...numbers.map((value, i) => [`n${i}`, value])]);

/** Charts that are short of room, each for its own reason. */
export const cases: Record<string, Case> = {
  "a minus sign on the axis": { series: ["n0", "n1"], stacked: true, showValues: true, compared: [[11_000, "Record"]], data: [at("North", 10_000, 2_000), at("South", 6_000, -1_500), at("East", -9_900, -11)] },
  "numbers full of the narrow digit": { series: ["n0"], showValues: true, data: [at("A", 11_111), at("B", 1_111.11), at("C", -11_111), at("D", 111)] },
  "a line to compare with, with a long number": { series: ["n0"], data: [at("A", 900), at("B", 1_111)], compared: [[1_000, "Goal"], [-1_111, "Loss of 2025"]] },
  "sideways, names that just fit": { series: ["n0"], orientation: "horizontal", showValues: true, data: ["Thailand", "Vietnam", "Philippines", "Netherlands"].map((name, i) => at(name, 11_111 * (i + 1))) },
  "sideways, a wide number under short names": { series: ["n0"], orientation: "horizontal", showValues: true, data: [at("A", -1_000_000), at("B", 1_111_111)] },
  "sideways, a wide number under short names, and none on the bars": { series: ["n0"], orientation: "horizontal", data: [at("A", -1_000_000), at("B", 1_111_111)] },
  "sideways, two lines close together": { series: ["n0"], orientation: "horizontal", data: [at("A", 40), at("B", 51)], compared: [[50, "Goal"], [53, "Record of 2025"]] },
  "two lines close together": { series: ["n0"], showValues: true, data: [at("A", 40), at("B", 51)], compared: [[50, "Goal"], [53, "Record of 2025"]] },
  "five lines close together": { series: ["n0"], size: "sm", data: [at("A", 40), at("B", 51)], compared: [[50, "Goal"], [51, "Best"], [52, "Last year"], [53, "Record"], [54, "Limit"]] },
  "Averyverylongwordwithoutoneplacewherealinemaybreakinitandstillnotattheend": { series: ["n0"], data: [at("A", 40), at("Breakwatermarinanorthernlandingstage".repeat(3), 51)] },
  "a unit in each number": { series: ["n0", "n1"], showValues: true, format: (value) => `฿${value.toFixed(1)}M`, data: [at("January", 11.1, -1.1), at("February", 1.1, -11.1), at("March", 7, 4)] },
  "leaning names": { series: ["n0"], data: ["North Quay", "Lighthouse Pier", "Container Terminal East", "Container Terminal West", "Breakwater Marina North", "Breakwater Marina South", "Ferry Landing"].map((name, i) => at(name, -111 * i)) },
  "thirteen long names": { series: ["n0"], data: Array.from({ length: 13 }, (_, i) => at(`Fisherman's Landing ${i + 1}`, i)) },
  "twenty long names beside a line to compare with": { series: ["n0"], data: Array.from({ length: 20 }, (_, i) => at(`Container Terminal ${i + 101}`, i)), compared: [[12, "Goal"]] },
  "Arabic, with lines of two lines": { series: ["n0"], showValues: true, format: (value) => `${value} طن`, compared: [[500, "الهدف"], [550, "Record"]], data: [at("ميناء الملك عبد العزيز", 420), at("جدة الإسلامي", 610), at("الدمام", 330), at("ينبع Yanbu 2", 180)] },
  "Arabic, sideways, names on two lines": { series: ["n0"], orientation: "horizontal", data: [at("ميناء الملك عبد العزيز بالدمام", 420), at("ميناء جدة الإسلامي على البحر الأحمر", 610)] },
  "a line, small changes of thirteen digits": { lines: true, series: ["n0"], data: [at("January", 1_234_567_890_123), at("February", 1_234_567_890_125), at("March", 1_234_567_890_124)] },
  "a line, numbers that go up and down": { lines: true, series: ["n0"], showValues: true, data: [412, 365, 498, 540, 477, 603].map((value, i) => at(`Month ${i + 1}`, value)) },
  "two lines that cross, with numbers": { lines: true, series: ["n0", "n1"], showValues: true, data: [at("A", 10, 90), at("B", 80, 20), at("C", 30, 70), at("D", 95, 5)], compared: [[50, "Goal"]] },
  "a line, a name in the legend that is longer than the chart": { lines: true, series: ["n0", "n1"], labels: ["Landed", "Sent to the other harbour across the bay, with what waits at the quay until the morning tide"], data: [at("January", 4, 2), at("February", 6, 3), at("March", 5, 4)] },
  "forty short names": { series: ["n0"], data: Array.from({ length: 40 }, (_, i) => at(`Week ${i + 1}, 2026`, i)) },
};

const root = () => createRoot(document.body.appendChild(document.createElement("div")));
let shown: ReturnType<typeof root> | undefined;

const later = (time: number) => new Promise((done) => setTimeout(done, time));

/** Draws one of the cases, and gives back what is wrong with where its words stand. In a tab, it is first drawn while the tab is closed. */
export async function wrongIn(name: string, width: number, direction: "ltr" | "rtl", inTab = false): Promise<string[]> {
  const { series, compared = [], lines = false, labels = [], ...props } = cases[name]!;
  const Chart = lines ? LineChart : BarChart;
  shown?.unmount();
  shown = root();
  const chart = (
    <Chart label={name} x="x" {...props}>
      {series.map((field, i) => (
        <Series key={field} field={field} label={labels[i] ?? `Series ${field}`} />
      ))}
      {compared.map(([value, label]) => (
        <ReferenceLine key={label} at={value} label={label} />
      ))}
    </Chart>
  );
  const page = (tab: string) => (
    <div dir={direction} style={{ width, padding: 16, boxSizing: "content-box" }}>
      {inTab ? (
        <Tabs value={tab}>
          <TabsList>
            <TabsTrigger value="other">Other</TabsTrigger>
            <TabsTrigger value="chart">Chart</TabsTrigger>
          </TabsList>
          <TabsContent value="chart" forceMount>
            {chart}
          </TabsContent>
        </Tabs>
      ) : (
        chart
      )}
    </div>
  );
  flushSync(() => shown!.render(page("other")));
  await later(100);
  if (inTab) {
    if (document.querySelector("[role=application]")) return ["it is drawn in a closed tab"];
    flushSync(() => shown!.render(page("chart")));
    await later(100);
  }
  const drawing = document.querySelector("[role=application] svg")!;
  const room = drawing.getBoundingClientRect();
  const wrong: string[] = [];
  const whole = document.querySelector("figure")!;
  if (whole.scrollWidth > whole.clientWidth) wrong.push("something is wider than the chart, and the page would scroll sideways");
  const texts = [...drawing.querySelectorAll("text")].map((text) => ({ text: text.textContent!, value: text.hasAttribute("data-8gn1-chart-value-label"), leans: text.hasAttribute("transform"), at: text.getBoundingClientRect() }));
  if (texts.length < 4) wrong.push("almost nothing is written");
  for (const [i, one] of texts.entries()) {
    // Firefox answers in whole pixels, rounded outwards.
    const past = Object.entries({ left: room.left - one.at.left - 1.1, right: one.at.right - room.right - 1.1, top: room.top - one.at.top - 3, bottom: one.at.bottom - room.bottom - 3 });
    const out = past.filter(([, by]) => by > 0).map(([side, by]) => `${+(by + (side === "left" || side === "right" ? 1.1 : 3)).toFixed(2)}px on the ${side}`);
    if (out.length) wrong.push(`"${one.text}" leaves the drawing by ${out.join(" and ")}; it is ${+one.at.width.toFixed(2)}px wide, the drawing ${+room.width.toFixed(2)}px`);
    for (const other of texts.slice(i + 1)) {
      // The box around leaning words is mostly empty.
      if (one.leans || other.leans) continue;
      const across = Math.min(one.at.right, other.at.right) - Math.max(one.at.left, other.at.left);
      const down = Math.min(one.at.bottom, other.at.bottom) - Math.max(one.at.top, other.at.top);
      // A line of text is taller than its letters, in Firefox most of all, so two lines may share a little.
      if (across > 0 && down > 6) wrong.push(`"${one.text}" and "${other.text}" lie on each other`);
    }
  }
  // The keyboard on the last row opens the tooltip.
  drawing.closest("[role=application]")!.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
  await later(0);
  const tip = document.querySelector("[role=application] [dir].absolute");
  if (!tip) wrong.push("no tooltip");
  else if (tip.scrollWidth > tip.clientWidth) wrong.push("a word leaves the tooltip");
  return wrong;
}

/** Names in scripts that Safari draws wrong when they have letter spacing (#478), beside names that keep it. */
const NAMES = ["ميناء الملك عبد العزيز بالدمام", "בבל חיפה", "ܠܫܢܐ ܣܘܪܝܝܐ", "ߒߞߏ ߛߓߍ", "ᠮᠣᠩᠭᠣᠯ", "ميناء Jeddah 12", "North Quay", "Порт", "ท่าเรือ"];

/** What a browser does with each label of such a chart that has two lines: how tall it is, and how tall two lines are. */
export function stacked() {
  return [...document.querySelectorAll("[role=application] svg :is([data-8gn1-chart-axis-label], [data-8gn1-chart-value-label])")].flatMap((label) => {
    const lines = label.querySelectorAll("tspan, text").length;
    return lines > 1 ? [{ words: label.textContent!, lines, tall: label.getBoundingClientRect().height, one: Number.parseFloat(getComputedStyle(label).fontSize), parts: label.querySelectorAll("tspan").length }] : [];
  });
}

/** What a browser does with each text of such a chart: its letter spacing, and where its letters stand. */
export async function letters(direction: "ltr" | "rtl") {
  shown?.unmount();
  shown = root();
  flushSync(() =>
    shown!.render(
      <div dir={direction} style={{ width: 900 }}>
        <BarChart label="Letters" x="x" showValues data={NAMES.map((name, i) => at(name, 10 + i))} format={(value) => (value % 2 ? `${value} د.إ` : `${value}`)}>
          <Series field="n0" label="Series" />
          <ReferenceLine at={5} label="الهدف" />
          <ReferenceLine at={15} label="Goal" />
        </BarChart>
      </div>,
    ),
  );
  await later(100);
  return [...document.querySelectorAll<SVGTextElement>("[role=application] svg text")].map((text) => {
    const spacing = Number.parseFloat(getComputedStyle(text).letterSpacing) || 0;
    const length = text.getComputedTextLength();
    const starts = [0, 1].map((i) => (text.getNumberOfChars() > i ? text.getStartPositionOfChar(i).x : 0));
    text.style.letterSpacing = "0px";
    const unspaced = text.getComputedTextLength();
    text.style.letterSpacing = "";
    return { words: text.textContent!, spacing, length, unspaced, starts };
  });
}

/** Opens the tooltip of a chart of a given width, and gives back each of its words that stands on two lines although it
    would fit on one, and each number that does. */
export async function broken(width: number, label: string, series: string, value: number, direction: "ltr" | "rtl"): Promise<string[]> {
  shown?.unmount();
  shown = root();
  flushSync(() =>
    shown!.render(
      <div dir={direction} style={{ width, direction }}>
        {/* One series: a chart with more has a legend, which is not asked about here. */}
        <BarChart label="Broken" x="x" data={[at(label, value)]}>
          <Series field="n0" label={series} />
        </BarChart>
      </div>,
    ),
  );
  await later(50);
  document.querySelector("[role=application]")!.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
  await later(0);
  const tip = document.querySelector<HTMLElement>("[role=application] [dir].absolute")!;
  const style = getComputedStyle(tip);
  const line = tip.clientWidth - Number.parseFloat(style.paddingLeft) - Number.parseFloat(style.paddingRight);
  const found: string[] = [];
  const walk = document.createTreeWalker(tip, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const text = node.textContent!;
    const number = node.parentElement!.classList.contains("tabular-nums");
    for (const match of number ? [{ 0: text, index: 0 }] : text.matchAll(/[^\s-]+/g)) {
      const range = document.createRange();
      range.setStart(node, match.index!);
      range.setEnd(node, match.index! + match[0].length);
      const rects = [...range.getClientRects()];
      const lines = new Set(rects.map((rect) => Math.round(rect.top / 4))).size;
      const long = rects.reduce((sum, rect) => sum + rect.width, 0);
      // A name loses the key's room, and the mark beside it, before it is too long for a line.
      if (lines > 1 && (number || long <= line - 24)) found.push(match[0]);
    }
  }
  if (tip.scrollWidth > tip.clientWidth) found.push("something leaves the tooltip");
  if (tip.offsetWidth > width) found.push("the tooltip is wider than the chart");
  return found;
}

/** How wide words are thought to be, beside how wide they are drawn: on the axis, and in the stronger weight of a number on a bar. */
export function measured(words: string[]): { words: string; strong: boolean; thought: number; drawn: number }[] {
  let answer: { words: string; strong: boolean; thought: number; drawn: number }[] = [];
  function Page() {
    const ref = React.useRef<HTMLDivElement>(null);
    const box = useBox(ref, true);
    React.useLayoutEffect(() => {
      if (box) answer = [...ref.current!.querySelectorAll("text")].map((one) => {
        const [text, strong] = [one.textContent!, one.classList.contains("font-medium")];
        return { words: text, strong, thought: (strong ? box.measureStrong : box.measure)(text), drawn: one.getComputedTextLength() };
      });
    }, [box]);
    return (
      <div ref={ref} className="text-caption">
        <svg>
          {words.map((text, i) => ["", "font-medium"].map((weight) => (
            <text key={i + weight} className={`tabular-nums ${weight}`} style={spacing(text)}>
              {text}
            </text>
          )))}
        </svg>
      </div>
    );
  }
  shown?.unmount();
  shown = root();
  flushSync(() => shown!.render(<Page />));
  const left = document.querySelectorAll("body > div:last-child > div > *").length;
  if (left !== 1) throw new Error(`Measuring left ${left - 1} things in the page`);
  return answer;
}

/** A chart that is shown, then hidden, gets a longer name while it is hidden, and is shown again: how far its texts leave the drawing on the left. */
export async function renamedWhileHidden(name: string): Promise<number> {
  shown?.unmount();
  shown = root();
  const draw = (x: string, hidden: boolean) =>
    flushSync(() =>
      shown!.render(
        <div dir="ltr" style={{ width: 640, display: hidden ? "none" : undefined }}>
          <BarChart label="Hidden" x="x" orientation="horizontal" data={[at("A", 1), at(x, 2)]}>
            <Series field="n0" label="Series" />
          </BarChart>
        </div>,
      ),
    );
  for (const [x, hidden] of [["B", false], ["B", true], [name, true], [name, false]] as const) {
    draw(x, hidden);
    await later(30);
  }
  const drawing = document.querySelector("[role=application] svg")!;
  return Math.max(...[...drawing.querySelectorAll("text")].map((text) => drawing.getBoundingClientRect().left - text.getBoundingClientRect().left));
}

/** A chart with English names gets names of a script whose letters are a file of their own, so they arrive after it is
 *  drawn. Then it is drawn again: how far the longest name stands from the left edge of the drawing. */
export async function lettersCameLate(name: string): Promise<number> {
  const faces = () => [...document.fonts].filter((face) => face.family.includes("Inter") && /U\+400\b/i.test(face.unicodeRange));
  if (!faces().length || faces().some((face) => face.status !== "unloaded")) throw new Error("The letters are not late: this page has them, or never will.");
  shown?.unmount();
  shown = root();
  const draw = (x: string) =>
    flushSync(() =>
      shown!.render(
        <div dir="ltr" style={{ width: 640 }}>
          <BarChart label="Late" x="x" orientation="horizontal" data={[at("A", 1), at(x, 2)]}>
            <Series field="n0" label="Series" />
          </BarChart>
        </div>,
      ),
    );
  draw("North Quay");
  await later(30);
  draw(name);
  await later(30);
  await document.fonts.ready;
  if (!faces().some((face) => face.status === "loaded")) throw new Error("The letters did not come.");
  draw(name);
  await later(30);
  const drawing = document.querySelector("[role=application] svg")!;
  const written = [...drawing.querySelectorAll("text")].find((text) => text.textContent === name)!;
  return written.getBoundingClientRect().left - drawing.getBoundingClientRect().left;
}

/** Which numbers at the points of a line lie on a line or on a point, in a browser's own measure of both; and how many
    numbers there are. The box of a number is its digits, without the room a line of text has over and under them. */
export async function covered(name: string, width: number, direction: "ltr" | "rtl"): Promise<{ numbers: number; wrong: string[] }> {
  await wrongIn(name, width, direction);
  // The tooltip that `wrongIn` opens is not asked about.
  const drawing = document.querySelector<SVGSVGElement>("[role=application] svg.recharts-surface")!;
  const edge = drawing.getBoundingClientRect();
  const along = [...drawing.querySelectorAll<SVGPathElement>("path[data-8gn1-chart-mark]")].flatMap((path) =>
    Array.from({ length: Math.ceil(path.getTotalLength()) }, (_, i) => path.getPointAtLength(i)).map(({ x, y }) => [x + edge.left, y + edge.top] as const),
  );
  const dots = [...drawing.querySelectorAll("circle[data-row]")].map((dot) => dot.getBoundingClientRect());
  const numbers = [...drawing.querySelectorAll<SVGTextElement>("text[data-8gn1-chart-value-label]")].filter((text) => /^[\d,.-]+$/.test(text.textContent!));
  const wrong: string[] = [];
  for (const text of numbers) {
    const box = text.getBoundingClientRect();
    const tall = Number.parseFloat(getComputedStyle(text).fontSize) * 0.75;
    const [top, bottom] = [(box.top + box.bottom - tall) / 2, (box.top + box.bottom + tall) / 2];
    if (along.some(([x, y]) => x > box.left && x < box.right && y > top && y < bottom)) wrong.push(`${text.textContent} lies on a line`);
    if (dots.some((dot) => dot.left < box.right && box.left < dot.right && dot.top < bottom && top < dot.bottom)) wrong.push(`${text.textContent} lies on a point`);
  }
  return { numbers: numbers.length, wrong };
}

/** A long run of days on a phone: which line a press means, and whether a day that is missing is seen as a gap. */
export async function longRun(days: number, width: number) {
  shown?.unmount();
  shown = root();
  const pressed: string[] = [];
  const data = Array.from({ length: days }, (_, i) => at(`Day ${i + 1}`, i === 100 || i === 150 || i === 152 ? null : 10, 20));
  flushSync(() =>
    shown!.render(
      <div style={{ width }}>
        <LineChart label="Days" x="x" data={data} onSelect={(point) => pressed.push(point.field)}>
          <Series field="n0" label="Low" />
          <Series field="n1" label="High" />
        </LineChart>
      </div>,
    ),
  );
  await later(100);
  const plot = document.querySelector("[role=application]")!;
  const edge = plot.getBoundingClientRect();
  const [low] = plot.querySelectorAll<SVGPathElement>("path[data-8gn1-chart-mark]");
  const dot = (row: number, series: number) => plot.querySelector<SVGCircleElement>(`circle[data-row="${row}"][data-series="${series}"]`)!;
  for (const series of [1, 0]) {
    const { cx, cy } = dot(50, series);
    plot.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: edge.left + cx.baseVal.value, clientY: edge.top + cy.baseVal.value }));
  }
  const [x, y] = [(dot(99, 0).cx.baseVal.value + dot(101, 0).cx.baseVal.value) / 2, dot(99, 0).cy.baseVal.value];
  const alone = dot(151, 0);
  const beside = alone.cx.baseVal.value - alone.r.baseVal.value;
  return { pressed, bridged: low!.isPointInStroke(new DOMPoint(x, y)), gapBesideAlone: beside - dot(149, 0).cx.baseVal.value - (getComputedStyle(low!).strokeLinecap === "butt" ? 0 : 1) };
}
