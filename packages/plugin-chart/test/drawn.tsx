import * as React from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { BarChart, type BarChartProps, ReferenceLine, Series } from "@8gn1/plugin-chart";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@8gn1/ui";
import { useBox } from "../src/chart-text";

/* A page for the check in a real browser: packages/ui/screenshots/chart-text.spec.ts. The other tests have no
   letters, and count six pixels for each. Whether a number has the room it takes can only be seen here. */

type Row = Record<string, string | number | null>;
type Case = Omit<BarChartProps<Row>, "children" | "label" | "x"> & { series: string[]; compared?: [number, string][] };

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
  "forty short names": { series: ["n0"], data: Array.from({ length: 40 }, (_, i) => at(`Week ${i + 1}, 2026`, i)) },
};

const root = () => createRoot(document.body.appendChild(document.createElement("div")));
let shown: ReturnType<typeof root> | undefined;

const later = (time: number) => new Promise((done) => setTimeout(done, time));

/** Draws one of the cases, and gives back what is wrong with where its words stand. In a tab, it is first drawn while the tab is closed. */
export async function wrongIn(name: string, width: number, direction: "ltr" | "rtl", inTab = false): Promise<string[]> {
  const { series, compared = [], ...props } = cases[name]!;
  shown?.unmount();
  shown = root();
  const chart = (
    <BarChart label={name} x="x" {...props}>
      {series.map((field) => (
        <Series key={field} field={field} label={`Series ${field}`} />
      ))}
      {compared.map(([value, label]) => (
        <ReferenceLine key={label} at={value} label={label} />
      ))}
    </BarChart>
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
    if (one.at.left < room.left - 1.1 || one.at.right > room.right + 1.1 || one.at.top < room.top - 3 || one.at.bottom > room.bottom + 3) wrong.push(`"${one.text}" leaves the drawing`);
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
            <text key={i + weight} className={`tabular-nums ${weight}`}>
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
  return answer;
}
