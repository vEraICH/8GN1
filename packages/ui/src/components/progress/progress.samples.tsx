import { LoadingBar, Progress, Workload } from "./progress";

/** `Progress` at none, part and all of the way. */
export const progress = () => (
  <div className="grid gap-4 max-w-sm">
    <Progress value={0} aria-label="Upload, not started" />
    <Progress value={40} aria-label="Upload, 40 percent" />
    <Progress value={100} aria-label="Upload, finished" />
  </div>
);

/** `LoadingBar`: work is going on, and how much is left is not known. It moves; the picture shows one moment. */
export const loadingBar = () => (
  <div className="grid gap-4 max-w-sm">
    <LoadingBar label="Loading tasks" />
    <LoadingBar label="Loading tasks" className="bg-surface-2" />
  </div>
);

/** `Workload` in its three tones: under capacity, close to it, and over it. The line marks full capacity. */
export const workload = () => (
  <div className="grid gap-4 max-w-sm">
    <Workload percent={55} role="img" aria-label="55 percent of capacity" />
    <Workload percent={95} role="img" aria-label="95 percent of capacity" />
    <Workload percent={130} role="img" aria-label="130 percent of capacity" />
  </div>
);

/** A second, quieter bar under the first, read against the same line: this period, then the next. */
export const workloadSubdued = () => (
  <div className="grid gap-1.5 max-w-sm">
    <Workload percent={95} role="img" aria-label="This week, 95 percent of capacity" />
    <Workload percent={60} subdued role="img" aria-label="Next week, 60 percent of capacity" />
  </div>
);

/** Changing where the fill turns amber, and how far past capacity the track runs. */
export const workloadTuned = () => (
  <div className="grid gap-4 max-w-sm">
    <Workload percent={75} warnThreshold={70} role="img" aria-label="75 percent of capacity" />
    <Workload percent={180} scale={2} role="img" aria-label="180 percent of capacity" />
  </div>
);
