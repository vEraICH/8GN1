import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/cn";

/* Signal-bar priority icons:
   urgent = alert circle, high/medium/low = signal bars with the unlit bars
   faded, none = ban. Each priority rides its --pri-* hue. */

export type TaskPriority = "urgent" | "high" | "medium" | "low" | "none";

const PRIORITY_LABEL: Record<TaskPriority, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
  none: "No priority",
};

const priorityIconVariants = cva("inline-block shrink-0", {
  variants: {
    priority: {
      urgent: "text-pri-urgent",
      high: "text-pri-high",
      medium: "text-pri-medium",
      low: "text-pri-low",
      none: "text-pri-none",
    },
    size: {
      sm: "h-3 w-3",
      md: "h-3.5 w-3.5",
      lg: "h-4 w-4",
    },
  },
  defaultVariants: { size: "md" },
});

const BAR = { b1: "M5 20v-1", b2: "M10 20v-6", b3: "M15 20V9", b4: "M20 20V4" };

export interface PriorityIconProps
  extends Omit<React.SVGAttributes<SVGSVGElement>, "children">,
    Omit<VariantProps<typeof priorityIconVariants>, "priority"> {
  priority: TaskPriority;
}

export function PriorityIcon({ priority, size, className, ...props }: PriorityIconProps) {
  let shape: React.ReactNode;
  if (priority === "urgent") {
    shape = (
      <>
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.9" />
        <path d="M12 7.5V13" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="12" cy="16.4" r="1.15" fill="currentColor" />
      </>
    );
  } else if (priority === "none") {
    shape = (
      <>
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.9" />
        <path d="M5.6 5.6l12.8 12.8" fill="none" stroke="currentColor" strokeWidth="1.9" />
      </>
    );
  } else {
    const lit =
      priority === "high" ? [BAR.b1, BAR.b2, BAR.b3, BAR.b4] : priority === "medium" ? [BAR.b1, BAR.b2, BAR.b3] : [BAR.b1, BAR.b2];
    const dim =
      priority === "high" ? [] : priority === "medium" ? [BAR.b4] : [BAR.b3, BAR.b4];
    shape = (
      <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d={lit.join("")} />
        {dim.length ? <path d={dim.join("")} opacity=".25" /> : null}
      </g>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      role="img"
      aria-label={PRIORITY_LABEL[priority]}
      className={cn(priorityIconVariants({ priority, size }), className)}
      {...props}
    >
      {shape}
    </svg>
  );
}

export { priorityIconVariants };
