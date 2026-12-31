import * as React from "react";
import { PieChart } from "@8gn1/plugin-chart";

const cargo = [
  { kind: "Containers", tonnes: 4820 },
  { kind: "Grain", tonnes: 2140 },
  { kind: "Timber", tonnes: 1180 },
  { kind: "Vehicles", tonnes: 760 },
];

export default function App() {
  // The circle is what opens: a press on a slice shows its numbers.
  const here = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const soon = window.setInterval(() => {
      const circle = here.current?.querySelector('[role="application"]');
      if (circle) {
        circle.setAttribute("data-sample-trigger", "click");
        window.clearInterval(soon);
      }
    }, 50);
    return () => window.clearInterval(soon);
  }, []);
  return (
    <div className="p-4">
      <div ref={here} className="w-[820px]">
        <PieChart data={cargo} name="kind" value="tonnes" label="Cargo landed, by kind" description="Tonnes, this month" />
      </div>
    </div>
  );
}
