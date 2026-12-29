import * as React from "react";
import { createRoot } from "react-dom/client";
import { DateField } from "../src/components/date-field/date-field";

// The page of date-field.spec.ts. Its `format` is as an app writes one: it cuts the text at ten characters and hands it to
// Intl, which throws on "20277-03-1". Thrown while drawing, that takes the whole app away (#541).
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const format = (iso: string) => day.format(new Date(`${iso.slice(0, 10)}T00:00`));

function Due({ inline }: { inline: boolean }) {
  const [value, setValue] = React.useState("2026-03-12");
  const [said, setSaid] = React.useState<string[]>([]);
  return (
    <p>
      <DateField inline={inline} label="Due" value={value} format={format} onValueChange={(next) => (setValue(next), setSaid((all) => [...all, next]))} />
      <output>{said.join(" ")}</output>
      <button type="button">Away</button>
    </p>
  );
}

export function draw(inline: boolean) {
  createRoot(document.body.appendChild(document.createElement("div"))).render(
    <React.StrictMode>
      <Due inline={inline} />
    </React.StrictMode>,
  );
}
