import * as React from "react";
import { cn } from "../../lib/cn";
import { ToneSign } from "../../lib/tone-sign";
import { variants } from "../../lib/variants";
import { Button } from "../button/button";

/* A tone's pale fill with no border. The icon takes the tone's mark colour; the words stay the
   page's own text colour, because a sentence in a colour is tiring to read
   (docs/design/0.2.0-tones.md). */
const bannerVariants = variants(
  "flex items-start gap-2.5 corner-md p-3 text-small",
  {
    tone: {
      neutral: "bg-neutral-bg [&>[data-part=icon]]:text-neutral",
      success: "bg-success-bg [&>[data-part=icon]]:text-success",
      warning: "bg-warning-bg [&>[data-part=icon]]:text-warning",
      danger: "bg-danger-bg [&>[data-part=icon]]:text-danger",
      accent: "bg-accent-bg [&>[data-part=icon]]:text-accent",
    },
  },
  { tone: "neutral" },
);

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
/** Which drawing says each tone. */
const signs = { neutral: "info", accent: "info", success: "success", warning: "warning", danger: "danger" } as const;

export interface BannerProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /** What kind of news the message is. It sets the fill, the icon and how a screen reader announces it. */
  tone?: "neutral" | "success" | "warning" | "danger" | "accent";
  /** A few words that say what happened. Read first. */
  title?: React.ReactNode;
  /** Another drawing in place of the tone's own. */
  icon?: React.ReactNode;
  /** One thing the person can do about it, usually a small secondary `Button`. */
  action?: React.ReactNode;
  /** Pass it to show a close button. Called when the person presses it; you take the banner away. */
  onClose?: () => void;
  /** The close button's name for a screen reader. */
  closeLabel?: string;
}

export const Banner = React.forwardRef<HTMLDivElement, BannerProps>(function Banner(
  { className, tone = "neutral", title, icon, action, onClose, closeLabel = "Close", children, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      // A danger is announced at once; anything else waits until the screen reader is free.
      role={tone === "danger" ? "alert" : "status"}
      data-8gn1-banner={`tone=${tone}`}
      className={cn(bannerVariants({ tone }), className)}
      {...props}
    >
      <span data-part="icon" aria-hidden="true" className="mt-0.5 inline-flex shrink-0 [&_svg]:size-4">
        {icon ?? <ToneSign of={signs[tone]} />}
      </span>
      {/* The one column is as wide as its box, not as its longest word, so that a word too long for the line breaks.
          `100%` counts as `auto` where a parent asks for the smallest width, so no ordinary word is cut in a row. */}
      <div className="grid min-w-0 flex-1 grid-cols-[100%] gap-0.5 wrap-break-word">
        {title ? <div className="role-strong">{title}</div> : null}
        {children ? <div className="role-default">{children}</div> : null}
        {action ? <div className="mt-1.5 flex flex-wrap gap-2">{action}</div> : null}
      </div>
      {onClose ? (
        <Button variant="ghost" size="xs" iconOnly aria-label={closeLabel} onClick={onClose} className="shrink-0">
          <svg viewBox="0 0 24 24" {...stroke}>
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </Button>
      ) : null}
    </div>
  );
});
