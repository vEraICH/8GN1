import * as React from "react";
import { cn } from "@8gn1/ui";

export interface ChartEmptyProps extends Omit<React.HTMLAttributes<HTMLElement>, "children"> {
  /** The chart's name, shown as its title. */
  label: string;
  /** A line under the title: the unit, the period. */
  description?: string;
  /** The words said when there is nothing to draw. */
  emptyLabel?: string;
}

/** A chart with nothing to show: its name, and the words that say so, where the drawing will stand. */
export function ChartEmpty({ label, description, emptyLabel = "No data", className, ...props }: ChartEmptyProps) {
  const title = React.useId();
  return (
    <figure aria-labelledby={title} data-8gn1-chart-empty="" className={cn("grid gap-2", className)} {...props}>
      <figcaption className="grid">
        <span id={title} className="text-body role-strong">
          {label}
        </span>
        {description ? <span className="text-small role-subtle">{description}</span> : null}
      </figcaption>
      <div className="grid min-h-40 place-items-center corner-md border border-dashed border-border-strong p-3 text-small role-subtle">{emptyLabel}</div>
    </figure>
  );
}
