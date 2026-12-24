import * as React from "react";
import * as RadixAvatar from "@radix-ui/react-avatar";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/cn";

/* Dense avatars: sm ~16px / md ~20px / lg ~28px.
   Agent teammates render square-ish on the --review hue so a human and an
   agent are never confusable at a glance. */
const avatarVariants = cva(
  "relative inline-flex select-none items-center justify-center overflow-hidden border bg-surface-2 font-semibold text-foreground",
  {
    variants: {
      size: {
        sm: "h-4 w-4 text-[8px]",
        md: "h-5 w-5 text-[9px]",
        lg: "h-7 w-7 text-xs",
      },
      kind: {
        human: "rounded-full border-border",
        // An agent avatar never shrinks inside a flex row (a long name beside it squeezed the square into a sliver).
        agent: "flex-none rounded-[5px] border-review bg-surface text-review",
      },
    },
    defaultVariants: { size: "md", kind: "human" },
  },
);

export interface AvatarProps
  extends React.ComponentPropsWithoutRef<typeof RadixAvatar.Root>,
    VariantProps<typeof avatarVariants> {
  src?: string;
  alt?: string;
  fallback: string;
}

export const Avatar = React.forwardRef<React.ElementRef<typeof RadixAvatar.Root>, AvatarProps>(
  ({ className, src, alt, fallback, kind, size, ...props }, ref) => (
    <RadixAvatar.Root ref={ref} className={cn(avatarVariants({ size, kind }), className)} {...props}>
      {src ? (
        <RadixAvatar.Image src={src} alt={alt ?? fallback} className="h-full w-full object-cover" />
      ) : null}
      <RadixAvatar.Fallback>{fallback}</RadixAvatar.Fallback>
    </RadixAvatar.Root>
  ),
);
Avatar.displayName = "Avatar";

export { avatarVariants };
