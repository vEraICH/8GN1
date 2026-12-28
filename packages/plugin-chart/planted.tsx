// The planted faults of the chart plug-in. The verifier knows the plug-in only by its manifest: it must report
// each line marked FAULT and stay silent on the rest. See docs/conventions/plugin-manifest.md.
// Not a sample: it is never drawn or shipped as an example to copy.
import { BarChart, ReferenceLine, Series } from "@8gn1/plugin-chart";

declare const rows: { quay: string; boats: number }[];
declare const quay: string | undefined;

export const nameless = () => (
  // @ts-expect-error -- the type asks for a name; plain JavaScript does not
  <BarChart data={rows} x="quay"> {/* FAULT bar-has-name */}
    <Series field="boats" label="Boats" />
  </BarChart>
);

export const emptyName = () => (
  <BarChart data={rows} x="quay" label=""> {/* FAULT bar-has-name */}
    <Series field="boats" label="Boats" />
  </BarChart>
);

export const hiddenTitle = () => (
  <div>
    <h2>Boats, by quay</h2>
    {/* @ts-expect-error -- a title beside the chart does not name it */}
    <BarChart data={rows} x="quay" hideTitle> {/* FAULT bar-has-name */}
      <Series field="boats" label="Boats" />
    </BarChart>
  </div>
);

export const sometimes = () => (
  <BarChart data={rows} x="quay" label={quay ? quay : ""}> {/* MAYBE bar-has-name */}
    <Series field="boats" label="Boats" />
  </BarChart>
);

// ---- Right: these must stay silent.

export const named = () => (
  <BarChart data={rows} x="quay" label="Boats, by quay" stacked orientation="horizontal">
    <Series field="boats" label="Boats" />
    <Series field="goal" label="Goal" as="line" />
    <ReferenceLine at={40} label="Record" />
  </BarChart>
);
export const loading = () => (
  <BarChart data={[]} x="quay" label="Boats, by quay" hideTitle loading>
    <Series field="boats" label="Boats" />
  </BarChart>
);
