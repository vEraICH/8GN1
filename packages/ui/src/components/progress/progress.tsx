import * as React from "react";
import { cn } from "../../lib/cn";

/* Three bars. Each is drawn with colours alone, and a system that forces its own colours takes those away. So
   there the fill takes the system's highlight colour, and a track gets a line around it. */
const FILL = "forced-colors:bg-[Highlight]";
/* From right to left a bar is the same bar seen in a mirror: it fills, marks and sweeps from the right. The theme says
   which way the nearest `dir` runs. Not `:dir(rtl)`: a build for older browsers (Vite's own setting) turns that into a
   list of languages, and then a page that says `dir="rtl"` alone stays as it was. Not `rtl:`: that matches a part from
   left to right in a page from right to left too. */
const MIRRORED = "[scale:var(--mirrored)]";

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  /** How much is done, from 0 to `max`. A number outside that is taken as the nearest end. */
  value: number;
  /** The value that means finished. 100 unless you say otherwise. */
  max?: number;
  /** The words a screen reader reads for the value, in place of the percentage. */
  getValueLabel?: (value: number, max: number) => string;
}

export const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(({ className, value, max: given, getValueLabel, ...props }, ref) => {
  const max = given !== undefined && given > 0 && given < Infinity ? given : 100;
  // No number, from code that is not typed: the amount is unknown. The bar is empty and says no value.
  const now = typeof value === "number" && !Number.isNaN(value) ? Math.min(max, Math.max(0, value)) : undefined;
  const percent = ((now ?? 0) / max) * 100;
  return (
    <div
      ref={ref}
      role="progressbar"
      data-8gn1-progress=""
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={now}
      aria-valuetext={now === undefined ? undefined : getValueLabel ? getValueLabel(now, max) : `${Math.round(percent)}%`}
      data-state={now === undefined ? "indeterminate" : now === max ? "complete" : "loading"}
      data-value={now}
      data-max={max}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-surface-2 forced-colors:outline", MIRRORED, className)}
      {...props}
    >
      <div className={cn("h-full bg-primary transition-transform", FILL)} style={{ transform: `translateX(-${100 - percent}%)` }} />
    </div>
  );
});
Progress.displayName = "Progress";

export interface LoadingBarProps {
  /** Its name for a screen reader: what is loading. */
  label?: string;
  /** For its width, and a background such as `bg-surface-2` for a track that can be seen. */
  className?: string;
}

/** A thin sweep for something that is loading when nobody knows how much is left. It fades at both ends, so it
 *  has no hard edge. The track is see-through, so that the bar can lie on an edge. */
export function LoadingBar({ className, label = "Loading" }: LoadingBarProps) {
  return (
    <div role="progressbar" data-8gn1-loading-bar="" aria-label={label} className={cn("h-0.5 w-full overflow-hidden", MIRRORED, className)}>
      <div className={cn("h-full w-3/5 bg-linear-to-r from-transparent via-primary to-transparent animate-loading-bar", FILL)} />
    </div>
  );
}

/** The tone of a load: one of the theme's tones, so a number or a `Badge` beside the bar can take the same. */
export type CapacityTone = "success" | "warning" | "danger";

/** `danger` over 100 percent of capacity, `warning` from `warnThreshold` on, `success` below. */
export function capacityTone(percent: number, warnThreshold = 90): CapacityTone {
  return percent > 100 ? "danger" : percent >= warnThreshold ? "warning" : "success";
}

export interface WorkloadProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The load divided by the capacity, times 100. */
  percent: number;
  /** From this percentage on the fill is in the warning colour. Over 100 it is in the danger colour. */
  warnThreshold?: number;
  /** How far the track runs, in capacities. Above 1, so that a load over capacity goes past the line. */
  scale?: number;
  /** A thinner and dimmer bar, for a second reading of the same capacity under the first. */
  subdued?: boolean;
}

const LOAD: Record<CapacityTone, string> = { success: "bg-success", warning: "bg-warning", danger: "bg-danger" };

/** The bar alone. The person, the numbers and the words are the caller's. */
export function Workload({ percent, warnThreshold = 90, scale = 1.6, subdued, className, ...props }: WorkloadProps) {
  const fill = Math.max(0, Math.min(percent / 100 / scale, 1));
  return (
    <div data-8gn1-workload="" className={cn("relative rounded-full border border-border bg-surface-2", subdued ? "h-1.5" : "h-2.5", MIRRORED, className)} {...props}>
      {/* The fill is cut off by a layer of its own, so that the line of capacity can stand out over the track. */}
      <div className="absolute inset-0 overflow-hidden rounded-full">
        <div
          className={cn("h-full w-full origin-left transition-transform duration-[var(--duration-move)]", LOAD[capacityTone(percent, warnThreshold)], FILL, subdued && "opacity-45")}
          style={{ transform: `scaleX(${fill})` }}
        />
      </div>
      <span className="absolute -top-1 -bottom-1 w-px bg-foreground/50 forced-colors:bg-[CanvasText]" style={{ left: `${(1 / scale) * 100}%` }} />
    </div>
  );
}
