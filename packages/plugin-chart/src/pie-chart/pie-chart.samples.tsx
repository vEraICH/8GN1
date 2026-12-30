import { Density } from "@8gn1/ui";
import { PieChart } from "@8gn1/plugin-chart";

const cargo = [
  { kind: "Containers", tonnes: 4820 },
  { kind: "Grain", tonnes: 2140 },
  { kind: "Timber", tonnes: 1180 },
  { kind: "Vehicles", tonnes: 760 },
];

const quays = [
  { quay: "North Quay", boats: 412 },
  { quay: "Lighthouse Pier", boats: 38 },
  { quay: "East Basin", boats: 265 },
  { quay: "West Basin", boats: 190 },
  { quay: "Ferry Landing", boats: 21 },
  { quay: "Inner Harbour", boats: 144 },
  { quay: "Outer Mole", boats: 96 },
  { quay: "Timber Wharf", boats: 12 },
  { quay: "Fish Market", boats: 7 },
];

/** Parts of one whole. The list above says each number and its share. */
export const Default = () => <PieChart data={cargo} name="kind" value="tonnes" label="Cargo landed, by kind" description="Tonnes, this month" />;

/** A ring. */
export const Donut = () => <PieChart data={cargo} name="kind" value="tonnes" donut label="Cargo landed, by kind" description="Tonnes, this month" />;

/** More than six: the five largest, and the others together. */
export const Other = () => <PieChart data={quays} name="quay" value="boats" label="Boats moored, by quay" />;

/** One part is nearly all of it. A part that is there is never written as 0 %. */
export const Uneven = () => (
  <PieChart
    data={[
      { state: "Cleared", boxes: 99_900 },
      { state: "Held for papers", boxes: 60 },
      { state: "Held for inspection", boxes: 40 },
    ]}
    name="state"
    value="boxes"
    label="Containers at the gate, by state"
  />
);

/** A number that is missing, and one that is zero: both are listed, and neither is drawn. */
export const Missing = () => (
  <PieChart
    data={[
      { kind: "Ferries", visits: 31 },
      { kind: "Tugs", visits: null },
      { kind: "Barges", visits: 0 },
      { kind: "Trawlers", visits: 18 },
    ]}
    name="kind"
    value="visits"
    label="Visits, by kind of boat"
  />
);

/** One part, the whole. */
export const One = () => <PieChart data={[{ flag: "Local", boats: 214 }]} name="flag" value="boats" label="Boats, by flag" />;

/** Nothing to make a whole of. */
export const AllZero = () => (
  <PieChart data={[{ kind: "Ferries", visits: 0 }, { kind: "Tugs", visits: 0 }]} name="kind" value="visits" label="Visits today, by kind of boat" />
);

/** The app's own way to write a number, and words in its own language. */
export const Format = () => (
  <PieChart
    data={cargo}
    name="kind"
    value="tonnes"
    format={(value) => `${value.toLocaleString("en")} t`}
    totalLabel="Sum"
    label="Cargo landed, by kind"
  />
);

/** While the numbers are on their way. */
export const Loading = () => (
  <div className="grid gap-8" data-sample-lineup="">
    <PieChart size="sm" loading data={[]} name="kind" value="tonnes" label="Cargo landed, by kind" />
    <PieChart size="sm" loading donut data={[]} name="kind" value="tonnes" label="Cargo landed, by kind" />
  </div>
);

/** Nothing in `data`. */
export const Empty = () => <PieChart data={[]} name="kind" value="tonnes" label="Cargo landed, by kind" emptyLabel="Nothing landed this week" />;

/** Long names, and two rows of one name: each is its own slice. */
export const LongNames = () => (
  <PieChart
    data={[
      { berth: "Container Terminal East, the deep water berth beside the long breakwater", calls: 1_234_567_890_123 },
      { berth: "Breakwater Marina", calls: 98_765_432_109 },
      { berth: "Breakwater Marina", calls: 45_678_901_234 },
    ]}
    name="berth"
    value="calls"
    label="Calls, by berth"
  />
);

/** On a page that is read from right to left, the slices run the other way round. */
export const RightToLeft = () => (
  <div dir="rtl">
    <PieChart data={cargo} name="kind" value="tonnes" label="Cargo landed, by kind" />
  </div>
);

/** The three sizes. */
export const Sizes = () => (
  <div className="grid gap-8" data-sample-lineup="">
    {(["sm", "lg"] as const).map((size) => (
      <PieChart key={size} size={size} data={cargo} name="kind" value="tonnes" label={`Cargo landed, ${size}`} />
    ))}
  </div>
);

/** The two densities. On a phone both are comfortable. */
export const Densities = () => (
  <div className="grid gap-8" data-sample-lineup="">
    {(["compact", "comfortable"] as const).map((density) => (
      <Density key={density} value={density}>
        <PieChart data={cargo} name="kind" value="tonnes" size="sm" donut label={`Cargo, ${density}`} />
      </Density>
    ))}
  </div>
);
