import * as React from "react";
import { cn } from "../../lib/cn";

// A neutral loading placeholder block. Compose several to mirror a real layout so the
// swap to loaded content is a cheap fill-in rather than a reflow — which is what makes a modal /
// panel open read as smooth. `bg-surface-2` sits on the DS neutral ramp; `animate-pulse` is the
// standard soft opacity breathe. With forced colours the fill is gone: a dashed outline says that something is coming.
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div aria-hidden data-8gn1-skeleton="" className={cn("animate-pulse corner-sm bg-surface-2 forced-waiting", className)} {...props} />;
}
