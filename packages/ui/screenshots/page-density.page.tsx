import { createRoot } from "react-dom/client";
import { Button } from "../src/components/button/button";
import { Density } from "../src/components/density/density";
import { Input } from "../src/components/input/input";

// The page of page-density.spec.ts: a medium and a large field and button, on a page with no `Density`, and in a
// compact region on the same page.
const controls = (where: string) =>
  (["md", "lg"] as const).map((size) => (
    <div key={size} className="flex gap-2 p-2">
      <Input aria-label={`${where} ${size}`} data-control={`${where} ${size} field`} size={size} />
      <Button data-control={`${where} ${size} button`} size={size}>Save</Button>
    </div>
  ));

export function draw() {
  createRoot(document.body.appendChild(document.createElement("div"))).render(
    <>
      {controls("page")}
      <Density value="compact">{controls("compact")}</Density>
    </>,
  );
}
