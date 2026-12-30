import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { BarChart, LineChart, PieChart, Series } from "@8gn1/plugin-chart";

/* A page for the check of long names in a chart's legend: packages/ui/screenshots/chart-legend.spec.ts. */

export const names = {
  word: "Averyverylongwordwithoutoneplacewherealinemaybreakinitandstillnotattheend",
  words: "Containers transhipped onward through the eastern deep water terminal of the harbour",
};
const data = (long: string) => [
  { month: "Jan", land: 1_234_567_890, sea: 98_765_432 },
  { month: "Feb", land: 2_345_678_901, sea: 87_654_321 },
  { month: long, land: 1, sea: 2 },
];
const slices = (long: string) => [
  { kind: long, tonnes: 1_234_567_890_123 },
  { kind: "Grain", tonnes: 2140 },
];

const charts = {
  bar: (long: string) => (
    <BarChart label="Landed" data={data("Mar")} x="month">
      <Series field="land" label="Land" />
      <Series field="sea" label={long} />
    </BarChart>
  ),
  line: (long: string) => (
    <LineChart label="Landed" data={data("Mar")} x="month">
      <Series field="land" label={long} />
      <Series field="sea" label="Sea" />
    </LineChart>
  ),
  pie: (long: string) => <PieChart label="Cargo" data={slices(long)} name="kind" value="tonnes" />,
  onePie: (long: string) => <PieChart label="Cargo" data={slices(long).slice(0, 1)} name="kind" value="tonnes" />,
};
export type Chart = keyof typeof charts;

/** Where a chart can stand. Each has a smallest width of its own that a long name must not push up. */
export type Place = "block" | "flex" | "grid" | "shrink" | "item" | "cell";

let root: ReturnType<typeof createRoot> | undefined;

export async function draw(chart: Chart, name: keyof typeof names, place: Place, width: number, direction: "ltr" | "rtl" = "ltr") {
  root?.unmount();
  document.body.replaceChildren();
  root = createRoot(document.body.appendChild(document.createElement("div")));
  const one = charts[chart](names[name]);
  flushSync(() =>
    root!.render(
      <div dir={direction} data-around="" style={{ width }}>
        {place === "block" ? (
          one
        ) : place === "flex" ? (
          <div style={{ display: "flex", gap: 8 }}>
            {one}
            <div style={{ flex: "none", width: 40 }} />
          </div>
        ) : place === "grid" ? (
          <div style={{ display: "grid", gridTemplateColumns: "auto" }}>{one}</div>
        ) : place === "item" ? (
          // In a box of its own in a flex row, which has not been told that it may get narrower than what is in it.
          <div style={{ display: "flex" }}>
            <div style={{ flexGrow: 1 }}>{one}</div>
          </div>
        ) : place === "cell" ? (
          <table style={{ width: "100%" }}>
            <tbody>
              <tr>
                <td style={{ padding: 0 }}>{one}</td>
              </tr>
            </tbody>
          </table>
        ) : (
          // A box that is as wide as what is in it, such as a table cell or a popover without a width.
          <div style={{ display: "inline-grid", maxWidth: "100%" }}>{one}</div>
        )}
      </div>,
    ),
  );
  // Two frames: one in which the drawing hears of its size, and one in which it is drawn.
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
}

/** How far, in pixels, anything of the chart reaches past the box around it. */
export function outside(): number {
  const around = document.querySelector("[data-around]")!.getBoundingClientRect();
  const parts = [...document.querySelectorAll("[data-8gn1-chart], [data-8gn1-chart] *:not(.sr-only, .sr-only *)")];
  return Math.round(Math.max(0, ...parts.map((part) => part.getBoundingClientRect()).filter((at) => at.width > 1).map((at) => Math.max(at.right - around.right, around.left - at.left))));
}
