import { createRoot } from "react-dom/client";
import { DateField } from "../src/components/date-field/date-field";
import { Checkbox, Select } from "../src/components/input/input";

// The page of color-scheme.spec.ts: the browser's own controls in the page, and in a part of the other theme.
function Controls({ where }: { where: string }) {
  return (
    <div className="flex items-center gap-2 bg-surface p-2">
      <Checkbox aria-label={`Done, ${where}`} />
      <DateField label={`Due, ${where}`} value="2026-03-05" format={(day) => day} onValueChange={() => {}} />
      <Select aria-label={`Status, ${where}`}>
        <option>Open</option>
      </Select>
    </div>
  );
}

export function draw() {
  createRoot(document.body.appendChild(document.createElement("div"))).render(
    <>
      <Controls where="page" />
      <div data-theme="light">
        <Controls where="light part" />
      </div>
      <div data-theme="dark">
        <Controls where="dark part" />
      </div>
    </>,
  );
}
