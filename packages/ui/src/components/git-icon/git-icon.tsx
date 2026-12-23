import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/cn";

/* Git marks: branch / commit / pull request / merge. Shapes are lucide's generic git-* ones, inlined rather than
   imported because packages/ui carries no icon dependency (TypeIcon and PriorityIcon set that precedent). They are GENERIC on purpose:
   the provider is always named in text ("GitHub", "GitLab"), never drawn, so the design system holds no brand logo. Monochrome — the
   shape carries the meaning and the colour is inherited. */

export type GitIconKind = "branch" | "commit" | "pull-request" | "merge";

export const GIT_ICON_LABEL: Record<GitIconKind, string> = {
  branch: "Branch",
  commit: "Commit",
  "pull-request": "Pull request",
  merge: "Merge",
};

const gitIconVariants = cva("inline-block shrink-0", {
  variants: {
    size: {
      sm: "h-3 w-3",
      md: "h-3.5 w-3.5",
      lg: "h-4 w-4",
    },
  },
  defaultVariants: { size: "md" },
});

const SHAPES: Record<GitIconKind, React.ReactNode> = {
  branch: (
    <>
      <line x1="6" x2="6" y1="3" y2="15" />
      <circle cx="18" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="M18 9a9 9 0 0 1-9 9" />
    </>
  ),
  commit: (
    <>
      <circle cx="12" cy="12" r="3" />
      <line x1="3" x2="9" y1="12" y2="12" />
      <line x1="15" x2="21" y1="12" y2="12" />
    </>
  ),
  "pull-request": (
    <>
      <circle cx="18" cy="18" r="3" />
      <circle cx="6" cy="6" r="3" />
      <path d="M13 6h3a2 2 0 0 1 2 2v7" />
      <line x1="6" x2="6" y1="9" y2="21" />
    </>
  ),
  merge: (
    <>
      <circle cx="18" cy="18" r="3" />
      <circle cx="6" cy="6" r="3" />
      <path d="M6 21V9a9 9 0 0 0 9 9" />
    </>
  ),
};

export interface GitIconProps
  extends Omit<React.SVGAttributes<SVGSVGElement>, "children">,
    VariantProps<typeof gitIconVariants> {
  kind: GitIconKind;
  /** Decorative when the row already says it in words: hidden from assistive tech instead of announced twice. */
  decorative?: boolean;
}

export function GitIcon({ kind, size, decorative, className, ...props }: GitIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": GIT_ICON_LABEL[kind] })}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn(gitIconVariants({ size }), className)}
      {...props}
    >
      {SHAPES[kind]}
    </svg>
  );
}

export { gitIconVariants };
