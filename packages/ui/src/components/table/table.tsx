import * as React from "react";
import { cn } from "../../lib/cn";

/* A table lies on the page: a border, the middle corner, no shadow. Its room is in steps, so a row's
   height follows the density of its region. */
export const Table = React.forwardRef<HTMLTableElement, React.TableHTMLAttributes<HTMLTableElement>>(
  ({ className, ...props }, ref) => (
    // `relative`: a visually hidden heading (rule 1 asks for one on a column of buttons) is placed
    // absolutely. Without a positioned frame it is not clipped by the frame's scrolling, and on a phone
    // it makes the whole page scroll sideways.
    <div className="relative w-full overflow-x-auto corner-md border border-border">
      <table ref={ref} data-8gn1-table="" className={cn("w-full border-collapse text-small", className)} {...props} />
    </div>
  ),
);
Table.displayName = "Table";

export const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => <thead ref={ref} data-8gn1-table-header="" className={cn("bg-surface-2", className)} {...props} />);
TableHeader.displayName = "TableHeader";

export const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => <tbody ref={ref} data-8gn1-table-body="" className={className} {...props} />);
TableBody.displayName = "TableBody";

export const TableRow = React.forwardRef<HTMLTableRowElement, React.HTMLAttributes<HTMLTableRowElement>>(
  ({ className, ...props }, ref) => (
    <tr
      ref={ref}
      data-8gn1-table-row=""
      className={cn("border-b border-border last:border-0 hover:bg-hover", className)}
      {...props}
    />
  ),
);
TableRow.displayName = "TableRow";

export const TableHead = React.forwardRef<
  HTMLTableCellElement,
  React.ThHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <th
    ref={ref}
    data-8gn1-table-head=""
    className={cn("px-3 py-2 text-left text-caption role-subtle", className)}
    {...props}
  />
));
TableHead.displayName = "TableHead";

export const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <td ref={ref} data-8gn1-table-cell="" className={cn("px-3 py-3 tabular-nums", className)} {...props} />
));
TableCell.displayName = "TableCell";
