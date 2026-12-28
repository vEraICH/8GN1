import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle, Density } from "@8gn1/ui";
import { BarChart, type ChartPoint, ReferenceLine, Series } from "@8gn1/plugin-chart";

const months = [
  { month: "January", landed: 412, sent: 380, goal: 400 },
  { month: "February", landed: 365, sent: 342, goal: 400 },
  { month: "March", landed: 498, sent: 455, goal: 450 },
  { month: "April", landed: 540, sent: 512, goal: 450 },
  { month: "May", landed: 477, sent: 490, goal: 500 },
  { month: "June", landed: 603, sent: 561, goal: 500 },
];

const quays = [
  { quay: "North Quay", onTime: 128, late: 14, cancelled: 3 },
  { quay: "Lighthouse Pier", onTime: 96, late: 22, cancelled: 5 },
  { quay: "Old Fish Market", onTime: 74, late: 9, cancelled: 0 },
  { quay: "Container Terminal East", onTime: 61, late: 31, cancelled: 8 },
  { quay: "Ferry Landing", onTime: 45, late: 4, cancelled: 1 },
];

/** One series. The title says what it is, so there is no legend. */
export const Default = () => (
  <BarChart data={months} x="month" label="Containers landed, by month" description="North harbour, January to June">
    <Series field="landed" label="Landed" />
  </BarChart>
);

/** Two series side by side. From two series on there is a legend, and each entry shows or hides its series. */
export const Grouped = () => (
  <BarChart data={months} x="month" label="Containers, by month" description="North harbour, January to June">
    <Series field="landed" label="Landed" />
    <Series field="sent" label="Sent" />
  </BarChart>
);

/** The parts of a whole on top of each other. */
export const Stacked = () => (
  <BarChart data={quays} x="quay" stacked label="Departures, by quay" description="This week">
    <Series field="onTime" label="On time" />
    <Series field="late" label="Late" />
    <Series field="cancelled" label="Cancelled" />
  </BarChart>
);

/** Sideways, for long names. */
export const Sideways = () => (
  <BarChart data={quays} x="quay" orientation="horizontal" label="Departures on time, by quay" description="This week">
    <Series field="onTime" label="On time" />
  </BarChart>
);

/** Sideways and stacked. */
export const SidewaysStacked = () => (
  <BarChart data={quays} x="quay" orientation="horizontal" stacked label="Departures, by quay" description="This week">
    <Series field="onTime" label="On time" />
    <Series field="late" label="Late" />
    <Series field="cancelled" label="Cancelled" />
  </BarChart>
);

/** A series drawn as a line over the bars, and a line to compare with. */
export const WithLines = () => (
  <BarChart data={months} x="month" label="Containers landed, by month" description="North harbour, January to June">
    <Series field="landed" label="Landed" />
    <Series field="goal" label="Goal" as="line" />
    <ReferenceLine at={580} label="Record" />
  </BarChart>
);

/** Two lines to compare with that are close together. What they say stands under each other. */
export const TwoLines = () => (
  <BarChart data={months} x="month" label="Containers landed, by month" description="North harbour, January to June">
    <Series field="landed" label="Landed" />
    <ReferenceLine at={550} label="Goal" />
    <ReferenceLine at={580} label="Record" />
  </BarChart>
);

/** On a page that is read from right to left, everything is mirrored, upright and sideways. */
export const RightToLeft = () => (
  <div dir="rtl" className="grid gap-8" data-sample-lineup="">
    <BarChart data={months} x="month" label="Containers, by month">
      <Series field="landed" label="Landed" />
      <Series field="sent" label="Sent" />
      <ReferenceLine at={580} label="Record" />
    </BarChart>
    <BarChart data={quays} x="quay" stacked orientation="horizontal" showValues label="Departures, by quay">
      <Series field="onTime" label="On time" />
      <Series field="late" label="Late" />
      <Series field="cancelled" label="Cancelled" />
    </BarChart>
  </div>
);

/** The number on each bar, where the exact number matters and the bars are few. */
export const Values = () => (
  <BarChart data={months} x="month" showValues label="Containers landed, by month" description="North harbour, January to June">
    <Series field="landed" label="Landed" />
  </BarChart>
);

/** On a stack stands its total. The parts are in the tooltip and the table. */
export const ValuesStacked = () => (
  <BarChart data={quays} x="quay" stacked showValues label="Departures, by quay" description="This week">
    <Series field="onTime" label="On time" />
    <Series field="late" label="Late" />
    <Series field="cancelled" label="Cancelled" />
  </BarChart>
);

/** Sideways, the number stands at the end of its bar. */
export const ValuesSideways = () => (
  <BarChart data={quays} x="quay" orientation="horizontal" showValues label="Departures on time, by quay" description="This week">
    <Series field="onTime" label="On time" />
  </BarChart>
);

/** Two series. Below zero, the number stands under its bar. */
export const ValuesGrouped = () => (
  <BarChart
    data={[
      { month: "January", fees: 320, costs: -210 },
      { month: "February", fees: 295, costs: -400 },
      { month: "March", fees: 0, costs: -180 },
      { month: "April", fees: 410, costs: -265 },
    ]}
    x="month"
    showValues
    label="Harbour fees and costs"
  >
    <Series field="fees" label="Fees" />
    <Series field="costs" label="Costs" />
  </BarChart>
);

/** Six series, the most a chart takes. */
export const Six = () => (
  <BarChart
    data={[
      { year: "Last year", north: 40, south: 32, east: 51, west: 28, inner: 19, outer: 36 },
      { year: "This year", north: 46, south: 30, east: 58, west: 35, inner: 24, outer: 31 },
    ]}
    x="year"
    label="Boats moored, by basin"
  >
    <Series field="north" label="North" />
    <Series field="south" label="South" />
    <Series field="east" label="East" />
    <Series field="west" label="West" />
    <Series field="inner" label="Inner" />
    <Series field="outer" label="Outer" />
  </BarChart>
);

/** Below zero, zero, and a number that is missing. */
export const BelowZero = () => (
  <BarChart
    data={[
      { month: "January", balance: 320 },
      { month: "February", balance: -140 },
      { month: "March", balance: 0 },
      { month: "April", balance: null },
      { month: "May", balance: -260 },
      { month: "June", balance: 410 },
    ]}
    x="month"
    label="Harbour fees less costs"
    description="In thousands"
  >
    <Series field="balance" label="Balance" />
    <ReferenceLine at={200} label="Goal" />
  </BarChart>
);

/** Numbers written the app's own way, on the axis, in the tooltip and in the table. */
export const Format = () => (
  <BarChart
    data={[
      { year: "2023", fees: 1_240_000_000 },
      { year: "2024", fees: 1_810_000_000 },
      { year: "2025", fees: 2_460_000_000 },
    ]}
    x="year"
    label="Harbour fees, by year"
    format={(value) => `${value / 1_000_000} million`}
  >
    <Series field="fees" label="Fees" />
  </BarChart>
);

/** Sixty rows: thin bars, and as many of the names as fit. */
export const Many = () => (
  <BarChart data={Array.from({ length: 60 }, (_, i) => ({ day: `Day ${i + 1}`, boats: 20 + ((i * 37) % 41) }))} x="day" label="Boats at anchor, by day">
    <Series field="boats" label="Boats" />
  </BarChart>
);

/** More long names than fit side by side: they lean, so that each is written. Sideways bars read better. */
export const LongNames = () => (
  <BarChart
    data={[
      ...quays,
      { quay: "Container Terminal West", onTime: 58, late: 12, cancelled: 2 },
      { quay: "Breakwater Marina North", onTime: 33, late: 6, cancelled: 0 },
      { quay: "Breakwater Marina South", onTime: 29, late: 3, cancelled: 1 },
    ]}
    x="quay"
    label="Departures on time, by quay"
  >
    <Series field="onTime" label="On time" />
  </BarChart>
);

/** One row. The bar does not grow to fill the width. */
export const One = () => (
  <BarChart data={[{ quay: "North Quay", boats: 42 }]} x="quay" label="Boats moored today">
    <Series field="boats" label="Boats" />
  </BarChart>
);

/** The three heights. */
export const Sizes = () => (
  <div className="grid gap-8" data-sample-lineup="">
    {(["sm", "md", "lg"] as const).map((size) => (
      <BarChart key={size} size={size} data={months} x="month" label={`Containers landed, ${size}`}>
        <Series field="landed" label="Landed" />
      </BarChart>
    ))}
  </div>
);

/** In a card that has the title already, so the chart does not show it. */
export const InACard = () => (
  <Card>
    <CardHeader>
      <CardTitle>Containers, by month</CardTitle>
    </CardHeader>
    <CardContent>
      <BarChart data={months} x="month" label="Containers, by month" hideTitle size="sm">
        <Series field="landed" label="Landed" />
        <Series field="sent" label="Sent" />
      </BarChart>
    </CardContent>
  </Card>
);

/** The two densities. On a phone both are comfortable. */
export const Densities = () => (
  <div className="grid gap-8" data-sample-lineup="">
    {(["compact", "comfortable"] as const).map((density) => (
      <Density key={density} value={density}>
        <BarChart data={months} x="month" size="sm" label={`Containers, ${density}`}>
          <Series field="landed" label="Landed" />
          <Series field="sent" label="Sent" />
        </BarChart>
      </Density>
    ))}
  </div>
);

/** While the numbers are on their way. */
export const Loading = () => (
  <BarChart loading data={[]} x="month" label="Containers, by month" description="North harbour, January to June">
    <Series field="landed" label="Landed" />
    <Series field="sent" label="Sent" />
  </BarChart>
);

/** Nothing to show, with words that say why. */
export const Empty = () => (
  <BarChart data={[] as typeof months} x="month" label="Containers, by month" description="North harbour, July" emptyLabel="No container has landed in July yet">
    <Series field="landed" label="Landed" />
    <Series field="sent" label="Sent" />
  </BarChart>
);

function Pressed() {
  const [point, setPoint] = React.useState<ChartPoint<(typeof months)[number]> | null>(null);
  return (
    <div className="grid gap-3">
      <BarChart data={months} x="month" label="Containers, by month" onSelect={setPoint}>
        <Series field="landed" label="Landed" />
        <Series field="sent" label="Sent" />
      </BarChart>
      <p className="text-small">{point ? `${point.row.month}: ${point.value} ${point.field}` : "Press a bar"}</p>
    </div>
  );
}
/** Pressing a bar, or choosing it with the arrow keys and Enter, tells the app which number was meant. */
export const Select = () => <Pressed />;
