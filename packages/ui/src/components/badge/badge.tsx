import * as React from "react";
import { cn } from "../../lib/cn";
import { variants } from "../../lib/variants";

/* A tone's pale fill with words in the tone's own text shade. The shade, not the mark's colour,
   because the mark is too faint for small words on the fill (docs/design/0.2.0-tones.md).
   With forced colours the fill is gone, and an edge says that this is a label. */
const badgeVariants = variants(
  "inline-flex h-5 max-w-full items-center gap-1 corner-sm px-1.5 text-caption font-semibold whitespace-nowrap [&_svg]:size-3 [&_svg]:shrink-0 forced-edge",
  {
    tone: {
      neutral: "bg-neutral-bg text-neutral-text",
      success: "bg-success-bg text-success-text",
      warning: "bg-warning-bg text-warning-text",
      danger: "bg-danger-bg text-danger-text",
      accent: "bg-accent-bg text-accent-text",
    },
  },
  { tone: "neutral" },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** What kind of news the label is. It sets the colour and nothing else. */
  tone?: "neutral" | "success" | "warning" | "danger" | "accent";
  /** A small drawing before the words. It is hidden from screen readers: the words carry the meaning. */
  icon?: React.ReactNode;
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  { className, tone = "neutral", icon, children, ...props },
  ref,
) {
  return (
    <span ref={ref} data-8gn1-badge={`tone=${tone}`} className={cn(badgeVariants({ tone }), className)} {...props}>
      {icon ? (
        <span aria-hidden="true" className="inline-flex shrink-0">
          {icon}
        </span>
      ) : null}
      <span className="truncate">{children}</span>
    </span>
  );
});
