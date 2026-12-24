import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/cn";

/* Dense property chips: 20px tall, 4px radius, 11px text,
   hairline borders on the neutral variants. in_review rides the dedicated
   --review hue, never the brand accent. */
const badgeVariants = cva(
  "inline-flex h-5 items-center gap-1 rounded-[4px] border px-2 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      variant: {
        // states
        backlog: "text-muted bg-transparent border-border",
        todo: "text-foreground-2 bg-transparent border-border-strong",
        in_progress: "text-warn bg-warn-bg border-transparent",
        in_review: "text-review bg-review-bg border-transparent",
        done: "text-ok bg-ok-bg border-transparent",
        cancelled: "text-muted bg-transparent border-border line-through",
        // priorities
        urgent: "text-danger bg-danger-bg border-transparent",
        high: "text-warn bg-warn-bg border-transparent",
        medium: "text-muted bg-transparent border-border",
        low: "text-muted bg-transparent border-border",
      },
    },
    defaultVariants: { variant: "backlog" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { badgeVariants };
