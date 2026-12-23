import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/cn";

/* Work item type marks .
   Shapes are lucide's — square-check / circle-slash / sparkles / package-check — inlined rather
   than imported, because packages/ui carries no icon dependency and PriorityIcon sets that
   precedent. Deliberately MONOCHROME: the shape carries the distinction, so types need no hue
   tokens and never compete with --pri-* or the overload red. */

export type WorkItemTypeKey = "task" | "bug" | "enhancement" | "change_request";

/* The ONE definition of how a work item type is written. the app used to keep a second
   copy that said "Change" while this one said "Change request", so the create screen and every list
   disagreed about the same enum value. Both were wrong: the user's term is "Change Request". */
export const TYPE_LABEL: Record<WorkItemTypeKey, string> = {
  task: "Task",
  bug: "Bug",
  enhancement: "Enhancement",
  change_request: "Change Request",
};

const typeIconVariants = cva("inline-block shrink-0", {
  variants: {
    size: {
      sm: "h-3 w-3",
      md: "h-3.5 w-3.5",
      lg: "h-4 w-4",
    },
  },
  defaultVariants: { size: "md" },
});

const SHAPES: Record<WorkItemTypeKey, React.ReactNode> = {
  task: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  bug: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 15 6-6" />
    </>
  ),
  enhancement: (
    <>
      <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
      <path d="M5 3v4" />
      <path d="M19 17v4" />
      <path d="M3 5h4" />
      <path d="M17 19h4" />
    </>
  ),
  change_request: (
    <>
      <path d="m16 16 2 2 4-4" />
      <path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0" />
      <path d="m7.5 4.27 9 5.15" />
      <path d="m3.29 7 8.71 5 8.71-5" />
      <path d="M12 22V12" />
    </>
  ),
};

export interface TypeIconProps
  extends Omit<React.SVGAttributes<SVGSVGElement>, "children">,
    VariantProps<typeof typeIconVariants> {
  type: WorkItemTypeKey;
}

export function TypeIcon({ type, size, className, ...props }: TypeIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      role="img"
      aria-label={TYPE_LABEL[type]}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn(typeIconVariants({ size }), className)}
      {...props}
    >
      {SHAPES[type]}
    </svg>
  );
}

export { typeIconVariants };
