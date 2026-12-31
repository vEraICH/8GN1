import * as React from "react";
import { cn } from "../../lib/cn";
import { Slot } from "../../lib/slot";

/* Text that goes somewhere. It takes the size and weight of the words it sits in, and only its
   colour and its underline are its own.
   Its words are in the brand colour's text shade, `--accent-text`: the brand colour itself is too
   faint for small words in the dark theme.
   It is underlined: colour alone does not tell everyone that words can be pressed, a phone has no
   pointer to rest on them, and the component cannot know whether it stands in a sentence. The one
   place it does know is a cell of a `Table`: there it is one of many in a list that is read, and it is
   quiet, underlined only while it is pointed at or has the focus. Not in the table's caption, which
   holds sentences. With forced colours it is underlined everywhere, since the system gives the colour.
   `quiet` is the same for a list of rows of the app's own, which nothing here can tell from a text.
   The underline gets heavier under the pointer. */

export interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Put the link's look on the one element inside it, such as your framework's own link. */
  asChild?: boolean;
  /** Underline it only while it is pointed at or has the focus. For a list of rows of your own, never for a link in a sentence. In a cell of a `Table` it is so when you leave this out, and `false` underlines it there too. */
  quiet?: boolean;
}

/* Both written out whole: Tailwind finds a class only when it stands in the code in full. */
const QUIET = "not-[:hover,:focus]:not-forced-colors:no-underline";
/* A `Popover`'s panel stands where it is written, so in a cell when it is opened from one, and it holds sentences. */
const QUIET_IN_A_CELL =
  "in-[[data-8gn1-table-cell],[data-8gn1-table-head]]:not-in-[:is([data-8gn1-table-cell],[data-8gn1-table-head])_[popover]]:not-[:hover,:focus]:not-forced-colors:no-underline";

export const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(({ className, asChild = false, quiet, ...props }, ref) => {
  const Comp = (asChild ? Slot : "a") as "a";
  return <Comp ref={ref} data-8gn1-link="" className={cn("text-accent-text underline underline-offset-2 hover:decoration-2 focus-ring", quiet === undefined ? QUIET_IN_A_CELL : quiet && QUIET, className)} {...props} />;
});
Link.displayName = "Link";
