import { LoadingBar, Progress, Workload } from "./progress";

const column = { display: "grid", gap: 16, maxWidth: 360 } as const;

/** `Progress` at none, part and all of the way. */
export const progress = () => (
  <div style={column}>
    <Progress value={0} aria-label="Upload, not started" />
    <Progress value={40} aria-label="Upload, 40 percent" />
    <Progress value={100} aria-label="Upload, finished" />
  </div>
);

/** `LoadingBar`: work is going on, and how much is left is not known. It moves; the picture shows one moment. */
export const loadingBar = () => (
  <div style={column}>
    <LoadingBar label="Loading tasks" />
    <LoadingBar label="Loading tasks" className="bg-surface-2" />
  </div>
);

/** `Workload` in its three tones: under capacity, close to it, and over it. The line marks full capacity. */
export const workload = () => (
  <div style={column}>
    <Workload percent={55} role="img" aria-label="55 percent of capacity" />
    <Workload percent={95} role="img" aria-label="95 percent of capacity" />
    <Workload percent={130} role="img" aria-label="130 percent of capacity" />
  </div>
);

/** A second, quieter bar under the first, read against the same line: this period, then the next. */
export const workloadSubdued = () => (
  <div style={{ ...column, gap: 6 }}>
    <Workload percent={95} role="img" aria-label="This week, 95 percent of capacity" />
    <Workload percent={60} subdued role="img" aria-label="Next week, 60 percent of capacity" />
  </div>
);

/** Changing where the fill turns amber, and how far past capacity the track runs. */
export const workloadTuned = () => (
  <div style={column}>
    <Workload percent={75} warnThreshold={70} role="img" aria-label="75 percent of capacity" />
    <Workload percent={180} scale={2} role="img" aria-label="180 percent of capacity" />
  </div>
);
