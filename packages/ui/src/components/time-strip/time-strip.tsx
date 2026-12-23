import * as React from "react";
import { cn } from "../../lib/cn";

export type TimeStripTone = "agent" | "person";

export interface TimeStripSegment {
  key: string;
  /** What the segment is, for people who cannot see colour ("Agent time"). */
  label: string;
  /** Any non-negative number in one unit (minutes); only the proportions are drawn. */
  value: number;
  tone: TimeStripTone;
}

export interface TimeStripProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  segments: readonly TimeStripSegment[];
  /** Where the estimate sits on the same scale, or null/undefined when there is none. */
  marker?: number | null;
  /** The numbers in words: the strip is an image to assistive technology, so this must say what is drawn. */
  label: string;
}

const TONE: Record<TimeStripTone, string> = { agent: "bg-primary", person: "bg-review" };

/**
 * A thin horizontal bar of time by source, scaled against the larger of what was recorded and the estimate marker. Two source tones (agent time rides the brand
 * accent, what people added rides the review hue) and a one-pixel-wide marker where the estimate is. The bar is a picture: the meaning is in `label` (role="img"), and the screen
 * that uses it states the same numbers in text, so nothing depends on colour.
 */
export function TimeStrip({ segments, marker, label, className, ...props }: TimeStripProps) {
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  const hasMarker = typeof marker === "number" && marker > 0;
  const scale = Math.max(total, hasMarker ? marker : 0);
  const pct = (v: number) => (scale > 0 ? Math.min(100, (Math.max(0, v) / scale) * 100) : 0);
  return (
    <div role="img" aria-label={label} className={cn("relative h-2 w-full overflow-hidden rounded-full bg-surface-2", className)} {...props}>
      <div className="flex h-full w-full">
        {segments.map((s) =>
          s.value > 0 ? <div key={s.key} data-segment={s.key} data-tone={s.tone} className={cn("h-full", TONE[s.tone])} style={{ width: `${pct(s.value)}%` }} /> : null,
        )}
      </div>
      {hasMarker ? <div data-marker className="absolute inset-y-0 w-0.5 bg-foreground" style={{ left: `calc(${pct(marker)}% - 1px)` }} /> : null}
    </div>
  );
}
