// The planted faults of the chart plug-in. The verifier knows the plug-in only by its manifest: it must report
// each line marked FAULT and stay silent on the rest. See docs/conventions/plugin-manifest.md.
// Not a sample: it is never drawn or shipped as an example to copy.
import { BarChart, LineChart, PieChart, ReferenceLine, Series, Sparkline } from "@8gn1/plugin-chart";

declare const rows: { quay: string; boats: number; goal: number }[];

export const emptyName = () => (
  <BarChart data={rows} x="quay" label=""> {/* FAULT bar-has-name */}
    <Series field="boats" label="Boats" />
  </BarChart>
);

export const emptyNameBesideATitle = () => (
  <div>
    <h2>Boats, by quay</h2>
    <BarChart data={rows} x="quay" label=" " hideTitle> {/* FAULT bar-has-name */}
      <Series field="boats" label="Boats" />
    </BarChart>
  </div>
);

export const emptyNameOnALine = () => (
  <LineChart data={rows} x="quay" label=""> {/* FAULT bar-has-name */}
    <Series field="boats" label="Boats" />
  </LineChart>
);

export const emptyNameOnAPie = () => <PieChart data={rows} name="quay" value="boats" label="" />; // FAULT bar-has-name

export const emptyNameOnASparkline = () => <Sparkline data={rows} field="boats" label="" />; // FAULT bar-has-name

// ---- Right: these must stay silent.

export const named = () => (
  <BarChart data={rows} x="quay" label="Boats, by quay" stacked orientation="horizontal" showValues>
    <Series field="boats" label="Boats" />
    <Series field="goal" label="Goal" as="line" />
    <ReferenceLine at={40} label="Record" />
  </BarChart>
);
export const namedSparkline = () => <Sparkline data={rows} field="boats" label="Boats, by quay" fromZero size="sm" />;
export const namedPie = () => <PieChart data={rows} name="quay" value="boats" donut label="Boats, by quay" />;
export const loading = () => (
  <BarChart data={[]} x="quay" label="Boats, by quay" hideTitle loading>
    <Series field="boats" label="Boats" />
  </BarChart>
);
export const namedLine = () => (
  <LineChart data={rows} x="quay" label="Boats, by quay" fromZero showValues>
    <Series field="boats" label="Boats" />
    <ReferenceLine at={40} label="Record" />
  </LineChart>
);
