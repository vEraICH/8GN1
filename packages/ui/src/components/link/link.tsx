import * as React from "react";
import { cn } from "../../lib/cn";
import { Slot } from "../../lib/slot";

/* Text that goes somewhere. It takes the size and weight of the words it sits in, and only its
   colour and its underline are its own.
   Its words are in the brand colour's text shade, `--accent-text`: the brand colour itself is too
   faint for small words in the dark theme.
   It is always underlined: colour alone does not tell everyone that words can be pressed, a phone
   has no pointer to rest on them, and the component cannot know whether it stands in a sentence.
   The underline gets heavier under the pointer. */

export interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Put the link's look on the one element inside it, such as your framework's own link. */
  asChild?: boolean;
}

export const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(({ className, asChild = false, ...props }, ref) => {
  const Comp = (asChild ? Slot : "a") as "a";
  return <Comp ref={ref} data-8gn1-link="" className={cn("text-accent-text underline underline-offset-2 hover:decoration-2 focus-ring", className)} {...props} />;
});
Link.displayName = "Link";
