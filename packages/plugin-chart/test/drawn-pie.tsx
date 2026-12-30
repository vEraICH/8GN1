import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { PieChart } from "@8gn1/plugin-chart";

/* A page for the check of a pie in a real browser: packages/ui/screenshots/pie-chart.spec.ts. */

const long = "Container Terminal East, the deep water berth beside the long breakwater";
const data = (names: string[], values: number[]) => values.map((tonnes, i) => ({ kind: names[i]!, tonnes }));
export const cases = {
  four: data(["Containers", "Grain", "Timber", "Vehicles"], [4820, 2140, 1180, 760]),
  other: data(["North", "Pier", "East", "West", "Ferry", "Inner", "Mole", "Wharf", "Market"], [412, 38, 265, 190, 21, 144, 96, 12, 7]),
  long: data([long, "Averyverylongwordwithoutoneplacewherealinemaybreakinitandstillnotattheend", "Breakwater Marina"], [1_234_567_890_123, 98_765_432_109, 45_678_901_234]),
};

let root: ReturnType<typeof createRoot> | undefined;

/** Draws a pie in a box of a width, with room under it, so that the page can be scrolled. */
export async function pie(name: keyof typeof cases, { width = 420, direction = "ltr" as "ltr" | "rtl", donut = false, tall = 0 } = {}) {
  root?.unmount();
  document.body.replaceChildren();
  root = createRoot(document.body.appendChild(document.createElement("div")));
  flushSync(() =>
    root!.render(
      <div dir={direction} style={{ width, padding: 16, boxSizing: "border-box", maxWidth: "100%" }}>
        <PieChart label="Cargo landed" description="Tonnes" data={cases[name]} name="kind" value="tonnes" donut={donut} />
        <div style={{ height: tall }} />
        <button type="button">After</button>
      </div>,
    ),
  );
  await new Promise((done) => setTimeout(done, 100));
}
