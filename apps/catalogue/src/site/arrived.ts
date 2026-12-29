// The version each component arrived in, written once, for the page Components and for llms.txt.
// What is not listed came with the first release. A component that only took a new name is not new:
// DateField was InlineDate.
import { version } from "../../../../packages/ui/package.json";

const ARRIVED: Record<string, string[]> = {
  "0.2.0": ["banner", "breadcrumbs", "combobox", "density", "link", "number-input", "pagination", "radio-group", "shell", "spinner"],
};

/** "0.2.0" is of the line "0.2". */
const line = (v: string) => v.split(".").slice(0, 2).join(".");

/** "New in 0.2" while the package is of the version line that brought the component, and nothing before or after. */
export function newIn(slug: string) {
  const arrived = Object.keys(ARRIVED).find((v) => ARRIVED[v]!.includes(slug));
  return arrived && line(arrived) === line(version) ? `New in ${line(arrived)}` : "";
}
