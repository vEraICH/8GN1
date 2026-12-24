import { TimeStrip } from "./time-strip";

/** Two sources of time and a line where the estimate is. Here the time recorded is under the estimate. */
export const underEstimate = () => (
  <div className="grid gap-3.5 max-w-xs">
    <TimeStrip
      label="4 hours recorded of a 6 hour estimate: 3 hours by agents, 1 hour by people"
      marker={360}
      segments={[
        { key: "agent", label: "Agent time", value: 180, tone: "agent" },
        { key: "person", label: "People's time", value: 60, tone: "person" },
      ]}
    />
  </div>
);

/** Over the estimate: the strip is now as long as the time recorded, and the line sits inside it. */
export const overEstimate = () => (
  <div className="grid gap-3.5 max-w-xs">
    <TimeStrip
      label="9 hours recorded against a 6 hour estimate: 5 hours by agents, 4 hours by people"
      marker={360}
      segments={[
        { key: "agent", label: "Agent time", value: 300, tone: "agent" },
        { key: "person", label: "People's time", value: 240, tone: "person" },
      ]}
    />
  </div>
);

/** No estimate: no line, and the recorded time fills the strip. */
export const noEstimate = () => (
  <div className="grid gap-3.5 max-w-xs">
    <TimeStrip
      label="2 hours recorded, no estimate: 30 minutes by agents, 1 hour 30 minutes by people"
      segments={[
        { key: "agent", label: "Agent time", value: 30, tone: "agent" },
        { key: "person", label: "People's time", value: 90, tone: "person" },
      ]}
    />
  </div>
);

/** Nothing recorded yet, with and without an estimate. */
export const empty = () => (
  <div className="grid gap-3.5 max-w-xs">
    <TimeStrip label="Nothing recorded of a 6 hour estimate" marker={360} segments={[]} />
    <TimeStrip label="Nothing recorded, no estimate" segments={[]} />
  </div>
);

/** With its numbers in text beside it, which is how it must be used. */
export const withNumbers = () => (
  <div className="max-w-xs">
    <div className="mb-1.5 flex justify-between text-xs text-foreground-2">
      <span>4h recorded</span>
      <span>6h estimated</span>
    </div>
    <TimeStrip
      label="4 hours recorded of a 6 hour estimate: 3 hours by agents, 1 hour by people"
      marker={360}
      segments={[
        { key: "agent", label: "Agent time", value: 180, tone: "agent" },
        { key: "person", label: "People's time", value: 60, tone: "person" },
      ]}
    />
    <div className="mt-1.5 flex gap-3 text-xs text-muted">
      <span className="flex items-center gap-1">
        <span aria-hidden className="h-2 w-2 rounded-full bg-primary" /> Agents 3h
      </span>
      <span className="flex items-center gap-1">
        <span aria-hidden className="h-2 w-2 rounded-full bg-review" /> People 1h
      </span>
    </div>
  </div>
);
