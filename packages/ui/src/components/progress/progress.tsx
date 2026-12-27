import * as React from "react";
import * as RadixProgress from "@radix-ui/react-progress";
import { cn } from "../../lib/cn";

export interface ProgressProps extends React.ComponentPropsWithoutRef<typeof RadixProgress.Root> {
  value: number; // 0–100
}

export const Progress = React.forwardRef<React.ElementRef<typeof RadixProgress.Root>, ProgressProps>(
  ({ className, value, ...props }, ref) => (
    <RadixProgress.Root
      ref={ref}
      value={value}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-surface-2", className)}
      {...props}
    >
      <RadixProgress.Indicator
        className="h-full bg-primary transition-transform"
        style={{ transform: `translateX(-${100 - Math.min(100, Math.max(0, value))}%)` }}
      />
    </RadixProgress.Root>
  ),
);
Progress.displayName = "Progress";

/** Indeterminate accent loading bar: a thin sweep for surfaces that are fetching with
 *  no measurable progress — e.g. across the top of a skeleton state. Sibling of Progress (which is
 *  determinate); rides --primary so it re-skins with the brand. The segment fades at head and tail
 *  (transparent → accent → transparent, single hue — a comet, not a block) so the sweep reads
 *  smooth instead of hard-edged. Track is transparent by default so it can sit directly on a
 *  border/edge; pass a bg-* className for a visible track. */
export function LoadingBar({ className, label = "Loading" }: { className?: string; label?: string }) {
  return (
    <div role="progressbar" aria-label={label} className={cn("h-0.5 w-full overflow-hidden", className)}>
      <div className="h-full w-3/5 bg-linear-to-r from-transparent via-primary to-transparent animate-loading-bar" />
    </div>
  );
}

export type CapacityTone = "ok" | "warn" | "over";

/** Shared capacity thresholds: amber at/above `warnThreshold`% of capacity, red over
 *  100%. The view reuses this to colour its load numbers so bar and number always agree. */
export function capacityTone(percent: number, warnThreshold = 90): CapacityTone {
  return percent > 100 ? "over" : percent >= warnThreshold ? "warn" : "ok";
}

export interface WorkloadProps extends React.HTMLAttributes<HTMLDivElement> {
  /** load / capacity × 100. */
  percent: number;
  /** Fill turns amber at/above this % (default 90); red above 100. */
  warnThreshold?: number;
  /** Track spans 0 → `scale` × capacity, so an over-capacity fill visibly spills past the capacity
   *  marker instead of being capped at it. */
  scale?: number;
  /** Secondary reading of the same capacity — thinner track, dimmed fill (the next-cycle
   *  bar under the current one). Keeps the same tones and the same capacity marker, so the two bars
   *  are read against one scale; only the visual weight differs. */
  subdued?: boolean;
}

/** The capacity bar: a fill coloured ok/warn/over that spills past a capacity marker when the
 *  teammate is over. Bar only — the view composes the person, numbers, and scale labels around it. */
export function Workload({ percent, warnThreshold = 90, scale = 1.6, subdued, className, ...props }: WorkloadProps) {
  const tone = capacityTone(percent, warnThreshold);
  const fill = tone === "over" ? "bg-overload" : tone === "warn" ? "bg-warning" : "bg-success";
  const fillPct = Math.min(percent / 100 / scale, 1) * 100; // may cross the marker → reads as overload
  const markerPct = (1 / scale) * 100;
  return (
    <div
      className={cn(
        "relative rounded-full border border-border bg-surface-2",
        subdued ? "h-1.5" : "h-2.5",
        className,
      )}
      {...props}
    >
      {/* Fill lives in its own clip layer so the capacity marker (below) can still overflow the
          track edges. Animates transform: scaleX (GPU-composited) instead of `width`.
          Trade-off vs. the old rounded pill: a partial fill now has a square leading edge (the
          rounded left cap comes from the clip layer). */}
      <div className="absolute inset-0 overflow-hidden rounded-full">
        <div
          // Was a fixed 500ms — the only duration in the DS over the 300ms UI budget, and
          // it made a workload bar keep moving after the number beside it had already settled. A
          // fill is movement of something already on screen, so it takes --duration-move.
          // (Written as prose on purpose: Tailwind scans raw file text, so spelling the old class
          // name here would keep generating the dead utility it replaced.)
          className={cn(
            "h-full w-full origin-left transition-transform duration-[var(--duration-move)]",
            fill,
            subdued && "opacity-45",
          )}
          style={{ transform: `scaleX(${Math.max(0, Math.min(fillPct, 100)) / 100})` }}
        />
      </div>
      {/* capacity line — the fill is allowed to reach it; anything past it is over capacity */}
      <span className="absolute -top-1 -bottom-1 w-px bg-foreground/50" style={{ left: `${markerPct}%` }} />
    </div>
  );
}
