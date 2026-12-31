import * as React from "react";
import { cn } from "../../lib/cn";
import { variants } from "../../lib/variants";
import { AvatarPicture } from "./avatar.picture";

/* A small disc for one person, or a squarer shape in the review colour for one agent, so that the two are
   never taken for each other. The disc and its letters are sized in steps, so both follow density.
   It never shrinks in a row: a long name beside it squeezed it into a sliver. Its letters never break, also inside
   a text that breaks anywhere. */
const avatarVariants = variants(
  "relative inline-flex flex-none select-none items-center justify-center overflow-hidden whitespace-nowrap border",
  {
    size: {
      sm: "size-4 letters-sm",
      md: "size-5 letters-md",
      lg: "size-7 letters-lg",
    },
    kind: {
      human: "rounded-full border-border bg-surface-2 role-strong",
      // Its letters are part of the mark and take its colour, so they have no text role.
      agent: "corner-sm border-review bg-surface font-semibold text-review",
    },
  },
  { size: "md", kind: "human" },
);

export interface AvatarProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** The letters shown without a picture, while it loads, and when it fails. */
  fallback: string;
  /** The address of the picture. */
  src?: string;
  /** The name a screen reader reads for the picture, and for the letters while they stand in its place. */
  alt?: string;
  /** How large it is. It is not a control, so these are not the control heights. */
  size?: "sm" | "md" | "lg";
  /** `agent` for an AI agent or any automated actor. */
  kind?: "human" | "agent";
}

export const Avatar = React.forwardRef<HTMLSpanElement, AvatarProps>(({ className, src, alt, fallback, size = "md", kind = "human", ...props }, ref) => {
  // A plain element may not carry a name. With one it is a picture, and what is inside it is hidden, so that it is read once.
  const named = props["aria-label"] || props["aria-labelledby"];
  return (
    <span ref={ref} data-8gn1-avatar="" role={named ? "img" : undefined} className={cn(avatarVariants({ size, kind }), className)} {...props}>
      {src ? <AvatarPicture src={src} alt={named ? "" : alt} letters={fallback} /> : <span aria-hidden={named ? true : undefined}>{fallback}</span>}
    </span>
  );
});
Avatar.displayName = "Avatar";

export { avatarVariants };
