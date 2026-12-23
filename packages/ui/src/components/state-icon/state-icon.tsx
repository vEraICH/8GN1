import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/cn";

/* Radial state icons, keyed by state CATEGORY so configurable lanes all
   render consistently: backlog = dashed circle, unstarted = circle, started = dashed ring with an
   inner progress pie, completed = filled check, cancelled = filled X. The hue is the lane's own
   `color` (any CSS colour) when given, else a per-category fallback token. */

export type StateCategory = "backlog" | "unstarted" | "started" | "completed" | "cancelled";

const CATEGORY_LABEL: Record<StateCategory, string> = {
  backlog: "Backlog",
  unstarted: "Unstarted",
  started: "Started",
  completed: "Completed",
  cancelled: "Cancelled",
};

// Fallback hue when a lane carries no explicit colour (e.g. group headers).
const CATEGORY_HUE: Record<StateCategory, string> = {
  backlog: "text-muted",
  unstarted: "text-muted",
  started: "text-warn",
  completed: "text-ok",
  cancelled: "text-muted",
};

const sizeVariants = cva("inline-block shrink-0", {
  variants: {
    size: { sm: "h-3 w-3", md: "h-3.5 w-3.5", lg: "h-4 w-4" },
  },
  defaultVariants: { size: "sm" },
});

/** Inner pie geometry: r=2.4 ring drawn at stroke-width 4.8 ⇒ full disc. */
const PIE_CIRCUMFERENCE = 2 * Math.PI * 2.4;

export interface StateIconProps
  extends Omit<React.SVGAttributes<SVGSVGElement>, "children">,
    VariantProps<typeof sizeVariants> {
  category: StateCategory;
  /** The lane's colour (any CSS colour). When set, overrides the category fallback hue. */
  color?: string;
  /** Accessible label — the lane's name; defaults to the category label. */
  label?: string;
  /** Pie fill for the `started` category (0–1). Default 0.4. */
  progress?: number;
}

export function StateIcon({ category, color, label, size, progress, className, style, ...props }: StateIconProps) {
  const p = Math.min(1, Math.max(0, progress ?? 0.4));
  let shape: React.ReactNode;
  if (category === "backlog") {
    shape = (
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.4 2.4" />
    );
  } else if (category === "unstarted") {
    shape = <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" />;
  } else if (category === "started") {
    shape = (
      <>
        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.4 2.4" />
        <circle
          cx="8"
          cy="8"
          r="2.4"
          fill="none"
          stroke="currentColor"
          strokeWidth="4.8"
          strokeDasharray={`${(p * PIE_CIRCUMFERENCE).toFixed(2)} ${PIE_CIRCUMFERENCE.toFixed(2)}`}
          transform="rotate(-90 8 8)"
        />
      </>
    );
  } else if (category === "completed") {
    shape = (
      <>
        <circle cx="8" cy="8" r="7" fill="currentColor" />
        <path
          d="M5 8.2l2 2 4-4.2"
          fill="none"
          stroke="var(--surface)"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    );
  } else {
    shape = (
      <>
        <circle cx="8" cy="8" r="7" fill="currentColor" />
        <path
          d="M5.8 5.8l4.4 4.4M10.2 5.8l-4.4 4.4"
          fill="none"
          stroke="var(--surface)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </>
    );
  }
  return (
    <svg
      viewBox="0 0 16 16"
      role="img"
      aria-label={label ?? CATEGORY_LABEL[category]}
      className={cn(sizeVariants({ size }), color ? undefined : CATEGORY_HUE[category], className)}
      style={color ? { color, ...style } : style}
      {...props}
    >
      {shape}
    </svg>
  );
}
