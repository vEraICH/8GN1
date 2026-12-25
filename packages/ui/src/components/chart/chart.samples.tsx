import { BarChart, BurnupChart, DotStrip } from "./chart";

const hours = (v: number) => `${v}h`;
const days = [
  { x: 0, label: "Mon 2" },
  { x: 4, label: "Fri 6" },
  { x: 9, label: "Wed 11" },
  { x: 13, label: "Sun 15" },
];
const legend = { scope: "Scope", done: "Done", stored: "Start of day", live: "Now" };

/** A burn-up over a fixed period. Scope is the dashed line, done the solid one; the hollow points are each morning's stored figures, the filled point is now, and the shaded part is the days left. */
export const burnup = () => (
  <BurnupChart
    label="Burn-up for the two weeks from 2 March: 31 of 52 hours done with five days left"
    scope={[
      { x: 0, y: 40 },
      { x: 2, y: 40 },
      { x: 4, y: 48 },
      { x: 7, y: 52 },
      { x: 8, y: 52 },
    ]}
    done={[
      { x: 0, y: 0 },
      { x: 2, y: 8 },
      { x: 4, y: 15 },
      { x: 7, y: 24 },
      { x: 8, y: 28 },
    ]}
    now={{ x: 8.6, scope: 52, done: 31 }}
    end={13}
    xTicks={days}
    formatY={hours}
    labels={{ lastPoint: "Tue 10, start of day · 28h", now: "Now · 31h", scopeEnd: "Scope 52h", rest: "Days left" }}
    legend={legend}
  />
);

/** A burn-up before its first stored figures: only the point for now, and a note over the plot. It counts items, so the axis uses whole numbers. */
export const burnupEmpty = () => (
  <BurnupChart
    label="Burn-up: 2 of 9 items done, no earlier figures yet"
    scope={[]}
    done={[]}
    now={{ x: 0, scope: 9, done: 2 }}
    xTicks={[{ x: 0, label: "Today" }]}
    formatY={(v) => String(v)}
    integerAxis
    labels={{ now: "Now · 2 of 9", scopeEnd: "Scope 9" }}
    legend={legend}
    empty="The line starts tomorrow"
  />
);

const weeks = [
  { key: "w1", label: "2 to 8 March", value: 22, valueLabel: "22h" },
  { key: "w2", label: "9 to 15 March", value: 31, valueLabel: "31h" },
  { key: "w3", label: "16 to 22 March", value: 18, valueLabel: "18h" },
  { key: "w4", label: "This week", value: 9, valueLabel: "9h so far", muted: true },
];

/** Horizontal bars: a row each, labelled on the left, the figure on the right. The lighter bar is a period that is not over. */
export const barsHorizontal = () => (
  <div className="max-w-lg">
    <BarChart orientation="horizontal" label="Hours done per week: 22, 31, 18, and 9 so far this week" bars={weeks} />
  </div>
);

/** The same figures in a sentence under the chart. The ones printed on the bars are part of the picture, so the page says them in text too. */
export const barsWithSentence = () => {
  const finding = "Hours done per week: 22, 31, 18, and 9 so far this week";
  return (
    <div className="flex max-w-lg flex-col gap-2">
      <BarChart orientation="horizontal" label={finding} bars={weeks} />
      <p className="text-sm text-foreground">{finding}.</p>
    </div>
  );
};

/** Vertical bars: a column each, the figure above and the label below. */
export const barsVertical = () => (
  <div className="max-w-sm">
    <BarChart
      orientation="vertical"
      label="Items finished per month: 12 in January, 17 in February, 9 so far in March"
      bars={[
        { key: "jan", label: "Jan", value: 12, valueLabel: "12" },
        { key: "feb", label: "Feb", value: 17, valueLabel: "17" },
        { key: "mar", label: "Mar", value: 9, valueLabel: "9", muted: true },
      ]}
    />
  </div>
);

/** A dot per item on one axis, with the median as a dark line and one outlier in red. */
export const dotStrip = () => (
  <div className="max-w-lg">
    <DotStrip
      label="Days to finish each of 9 items: median 3 days, one took 11"
      max={12}
      median={3}
      ticks={[
        { value: 0, label: "0" },
        { value: 4, label: "4d" },
        { value: 8, label: "8d" },
        { value: 12, label: "12d" },
      ]}
      dots={[1, 1.5, 2, 2.5, 3, 3.5, 4, 5.5, 11].map((v, i) => ({ key: String(i), value: v, outlier: v > 10 }))}
    />
  </div>
);
