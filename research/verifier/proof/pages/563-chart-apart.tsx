import { PieChart } from "@8gn1/plugin-chart";

const cargo = [
  { kind: "Containers", tonnes: 4820 },
  { kind: "Grain", tonnes: 2140 },
  { kind: "Timber", tonnes: 1180 },
];

const quays = [
  { quay: "North Quay", boats: 412 },
  { quay: "Lighthouse Pier", boats: 38 },
  { quay: "East Basin", boats: 265 },
  { quay: "West Basin", boats: 190 },
  { quay: "Ferry Landing", boats: 121 },
  { quay: "Inner Harbour", boats: 144 },
];

export default function App() {
  return (
    <div className="grid grid-cols-2 gap-6 p-4">
      <PieChart data={cargo} name="kind" value="tonnes" size="sm" label="Cargo landed, by kind" description="Tonnes, this month" />
      <PieChart data={quays} name="quay" value="boats" size="lg" label="Boats moored, by quay" description="Every boat that stayed a night or longer" />
    </div>
  );
}
