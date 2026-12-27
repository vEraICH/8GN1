import * as React from "react";
import { cn } from "../../lib/cn";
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
const Circle = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" {...stroke}>
    <circle cx="12" cy="12" r="9" />
    {children}
  </svg>
);
const info = (
  <Circle>
    <path d="M12 11v5.5M12 7.8v.1" />
  </Circle>
);
/* One drawing for each tone, so the meaning does not rest on the colour alone. */
const drawings = {
  neutral: info,
  accent: info,
  success: (
    <Circle>
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </Circle>
  ),
  warning: (
    <svg viewBox="0 0 24 24" {...stroke}>
      <path d="M12 4 3 19.5h18z" />
      <path d="M12 10v4.5M12 17.2v.1" />
    </svg>
  ),
  danger: (
    <Circle>
      <path d="M12 7.5v5.5M12 16.2v.1" />
    </Circle>
  ),
};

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
        {icon ?? drawings[tone]}
      </span>
      <div className="grid min-w-0 flex-1 gap-0.5">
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
