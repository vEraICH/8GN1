// The planted faults of the chart plug-in. The verifier knows the plug-in only by its manifest: it must report
// the line marked FAULT and stay silent on the rest. See docs/conventions/plugin-manifest.md.
// Not a sample: it is never drawn or shipped as an example to copy.
import { ChartEmpty } from "@8gn1/plugin-chart";

export const named = () => <ChartEmpty label="Deals won" />;
export const nameless = () => <ChartEmpty label="" />; // FAULT bar-has-name
