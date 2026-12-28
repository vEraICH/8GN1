import * as React from "react";
import { Slot } from "../../lib/slot";

export interface DensityProps {
  /** How much room the region inside gets. `comfortable` has a sixth more room than `compact`. */
  value: "comfortable" | "compact";
  /** Put the density on the one child element instead of adding a wrapper. */
  asChild?: boolean;
  children: React.ReactNode;
}

/** Sets the density of everything inside it. It draws nothing: the wrapper takes no box of its own
 *  (`display: contents`), so the layout around it does not change. Density is one value in the
 *  theme, the spacing step; this component only says which step a region uses. The theme decides
 *  the rest, including that a phone always gets comfortable. */
export function Density({ value, asChild = false, children }: DensityProps) {
  if (asChild) return <Slot data-density={value} data-8gn1-density="">{children}</Slot>;
  return (
    <div data-density={value} data-8gn1-density="" className="contents">
      {children}
    </div>
  );
}
