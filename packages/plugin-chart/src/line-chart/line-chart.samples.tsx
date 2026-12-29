import { Density } from "@8gn1/ui";
import { LineChart, ReferenceLine, Series } from "@8gn1/plugin-chart";

const months = [
  { month: "January", landed: 412, sent: 380 },
  { month: "February", landed: 365, sent: 342 },
  { month: "March", landed: 498, sent: 455 },
  { month: "April", landed: 540, sent: 512 },
  { month: "May", landed: 477, sent: 490 },
  { month: "June", landed: 603, sent: 561 },
];

const levels = [
  { day: "Monday", level: 1002.4 },
  { day: "Tuesday", level: 1003.1 },
  { day: "Wednesday", level: 1001.8 },
  { day: "Thursday", level: 1004.6 },
  { day: "Friday", level: 1006.2 },
  { day: "Saturday", level: 1005.4 },
  { day: "Sunday", level: 1007.9 },
];

/** One series. The scale fits the numbers, and its lowest tick says where it starts. */
export const Default = () => (
  <LineChart data={months} x="month" label="Containers landed, by month" description="North harbour, January to June">
    <Series field="landed" label="Landed" />
  </LineChart>
);

/** Two lines, with the legend. Each entry shows or hides its line. */
export const Two = () => (
  <LineChart data={months} x="month" label="Containers, by month" description="North harbour, January to June">
    <Series field="landed" label="Landed" />
    <Series field="sent" label="Sent" />
  </LineChart>
);

/** Small changes of large numbers are seen, because the scale does not start at zero. */
export const Close = () => (
  <LineChart data={levels} x="day" label="Water level at the lock" description="Centimetres, this week">
    <Series field="level" label="Level" />
    <ReferenceLine at={1008} label="Highest" />
  </LineChart>
);

/** `fromZero`, where the size of the numbers matters as much as their change. */
export const FromZero = () => (
  <LineChart data={months} x="month" fromZero label="Containers landed, by month">
    <Series field="landed" label="Landed" />
    <ReferenceLine at={650} label="Room" />
  </LineChart>
);

/** Numbers that are missing leave a gap, never a line to zero. A number with none beside it is a point. */
export const Missing = () => (
  <LineChart
    data={[
      { week: "Week 1", boats: null },
      { week: "Week 2", boats: 31 },
      { week: "Week 3", boats: 36 },
      { week: "Week 4", boats: null },
      { week: "Week 5", boats: 29 },
      { week: "Week 6", boats: null },
      { week: "Week 7", boats: null },
      { week: "Week 8", boats: 42 },
      { week: "Week 9", boats: 39 },
      { week: "Week 10", boats: null },
    ]}
    x="week"
    label="Boats moored, by week"
  >
    <Series field="boats" label="Boats" />
  </LineChart>
);

/** Above and below zero. */
export const BelowZero = () => (
  <LineChart
    data={[
      { month: "January", balance: 320 },
      { month: "February", balance: -140 },
      { month: "March", balance: 0 },
      { month: "April", balance: 85 },
      { month: "May", balance: -260 },
      { month: "June", balance: 410 },
    ]}
    x="month"
    showValues
    label="Harbour fees less costs"
    description="In thousands"
  >
    <Series field="balance" label="Balance" />
  </LineChart>
);

/** The number at each point, where the exact number matters and the points are few. */
export const Values = () => (
  <LineChart data={months} x="month" showValues label="Containers landed, by month" description="North harbour, January to June">
    <Series field="landed" label="Landed" />
  </LineChart>
);

/** While the numbers are on their way. */
export const Loading = () => (
  <LineChart loading data={[]} x="month" label="Containers, by month" description="North harbour, January to June">
    <Series field="landed" label="Landed" />
  </LineChart>
);

const basins = ["north", "south", "east", "west", "inner", "outer"] as const;

/** Six lines, the most, that cross. Hiding one in the legend shows what is under it. */
export const Six = () => (
  <LineChart
    data={Array.from({ length: 8 }, (_, i) => ({
      year: `${2018 + i}`,
      north: 40 + ((i * 7) % 23),
      south: 62 - i * 4,
      east: 30 + i * 5,
      west: 50 + ((i * 11) % 17),
      inner: 45,
      outer: 58 - ((i * 13) % 29),
    }))}
    x="year"
    label="Boats moored, by basin"
  >
    {basins.map((basin) => (
      <Series key={basin} field={basin} label={`${basin[0]!.toUpperCase()}${basin.slice(1)} basin`} />
    ))}
  </LineChart>
);

/** Two hundred points: as many of the names as fit, and each point in the tooltip and the table. */
export const Many = () => (
  <LineChart data={Array.from({ length: 200 }, (_, i) => ({ day: `Day ${i + 1}`, depth: 64 + Math.round(Math.sin(i / 9) * 14 + ((i * 37) % 11)) / 10 }))} x="day" label="Depth at the quay, by day">
    <Series field="depth" label="Depth" />
  </LineChart>
);

/** On a page that is read from right to left, time runs from right to left. */
export const RightToLeft = () => (
  <div dir="rtl">
    <LineChart data={months} x="month" label="Containers, by month">
      <Series field="landed" label="Landed" />
      <Series field="sent" label="Sent" />
      <ReferenceLine at={580} label="Record" />
    </LineChart>
  </div>
);

/** One point, and a number that never changes. */
export const Still = () => (
  <div className="grid gap-8" data-sample-lineup="">
    <LineChart size="sm" data={[{ month: "June", boats: 42 }]} x="month" label="Boats moored, the first month">
      <Series field="boats" label="Boats" />
    </LineChart>
    <LineChart size="sm" data={[{ month: "May", berths: 120 }, { month: "June", berths: 120 }, { month: "July", berths: 120 }]} x="month" label="Berths, by month">
      <Series field="berths" label="Berths" />
    </LineChart>
  </div>
);

/** The two densities. On a phone both are comfortable. */
export const Densities = () => (
  <div className="grid gap-8" data-sample-lineup="">
    {(["compact", "comfortable"] as const).map((density) => (
      <Density key={density} value={density}>
        <LineChart data={months} x="month" size="sm" label={`Containers, ${density}`}>
          <Series field="landed" label="Landed" />
          <Series field="sent" label="Sent" />
        </LineChart>
      </Density>
    ))}
  </div>
);
