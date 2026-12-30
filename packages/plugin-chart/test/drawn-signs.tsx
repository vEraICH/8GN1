import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { BarChart, LineChart, PieChart, ReferenceLine, Series, Sparkline } from "@8gn1/plugin-chart";

/* A page for the check of signs from right to left: packages/ui/screenshots/chart-signs.spec.ts. */

const months = [
  { month: "يناير", net: -4 },
  { month: "فبراير", net: 9 },
  { month: "مارس", net: -7 },
];
const cargo = [
  { kind: "حبوب", tonnes: 100_000 },
  { kind: "خشب", tonnes: 1 },
  { kind: "Returns", tonnes: -4 },
];
/** How an app may write a number: with no `format`, with a unit after or before it that it adds itself, and by `Intl`,
    which puts a mark of direction before the sign. */
const writes = {
  plain: undefined,
  latin: (value: number) => `${value} t`,
  arabic: (value: number) => `${value} طن`,
  before: (value: number) => `طن ${value}`,
  intl: (value: number) => new Intl.NumberFormat("he", { style: "unit", unit: "kilogram" }).format(value),
};
export type Way = keyof typeof writes;
/** More rows than a pie has slices, so that its tooltip counts the rest: "+2". */
const many = ["حبوب", "خشب", "نفط", "ملح", "رمل", "تمر", "قطن", "حديد", "فحم", "سكر", "أرز", "صوف"].map((kind, i) => ({ kind, tonnes: 100 - i }));

const charts = {
  bar: (format?: (value: number) => string) => (
    <BarChart label="الصافي" data={months} x="month" showValues format={format}>
      <Series field="net" label="الصافي" />
      <ReferenceLine at={-2} label="الهدف" />
    </BarChart>
  ),
  sideways: (format?: (value: number) => string) => (
    <BarChart label="الصافي" data={months} x="month" orientation="horizontal" showValues format={format}>
      <Series field="net" label="الصافي" />
      <ReferenceLine at={-2} label="الهدف" />
    </BarChart>
  ),
  line: (format?: (value: number) => string) => (
    <LineChart label="الصافي" data={months} x="month" showValues format={format}>
      <Series field="net" label="الصافي" />
      <ReferenceLine at={-2} label="Goal" />
    </LineChart>
  ),
  pie: (format?: (value: number) => string) => <PieChart label="الشحن" data={cargo} name="kind" value="tonnes" format={format} />,
  many: (format?: (value: number) => string) => <PieChart label="الشحن" data={many} name="kind" value="tonnes" format={format} />,
  sparkline: (format?: (value: number) => string) => <Sparkline label="Net" data={months} field="net" format={format} />,
};
export type Chart = keyof typeof charts;

let root: ReturnType<typeof createRoot> | undefined;

export async function draw(chart: Chart, way: Way = "plain", direction: "ltr" | "rtl" = "rtl") {
  root?.unmount();
  document.body.replaceChildren();
  root = createRoot(document.body.appendChild(document.createElement("div")));
  flushSync(() =>
    root!.render(
      <div dir={direction} style={{ width: 640 }}>
        {charts[chart](writes[way])}
      </div>,
    ),
  );
  await new Promise((done) => setTimeout(done, 100));
}

/** Every number with a sign before it, as it is drawn or read, and whether the sign stands left of its first digit. */
export function signs(): { where: string; words: string; before: boolean }[] {
  const found: { where: string; words: string; before: boolean }[] = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const left = (node: Node, at: number) => {
    range.setStart(node, at);
    range.setEnd(node, at + 1);
    return range.getBoundingClientRect().left;
  };
  while (walk.nextNode()) {
    const node = walk.currentNode as Text;
    const element = node.parentElement!;
    const where = element.closest("table") ? "table" : element.closest("[role=status]") ? "said" : element.closest("svg") ? "drawing" : element.closest("[data-8gn1-chart-legend-entry]") ? "list" : element.closest(".sr-only") ? "sentence" : "tooltip";
    for (const match of node.data.matchAll(/[-−+<](?=\d)/g)) found.push({ where, words: node.data, before: left(node, match.index) < left(node, match.index + 1) });
  }
  return found;
}

/** On which side of its number the unit of the tooltip's last row stands. */
export function unitSide(): "left" | "right" {
  const text = [...document.querySelectorAll("[role=application] [dir].absolute .tabular-nums")].at(-1)!;
  const node = document.createTreeWalker(text, NodeFilter.SHOW_TEXT).nextNode() as Text;
  const range = document.createRange();
  const left = (at: number) => (range.setStart(node, at), range.setEnd(node, at + 1), range.getBoundingClientRect().left);
  return left(node.data.search(/\p{L}/u)) < left(node.data.search(/\d/)) ? "left" : "right";
}
