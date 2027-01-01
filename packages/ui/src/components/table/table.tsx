import * as React from "react";
import { cn } from "../../lib/cn";
import { TableFrame } from "./table-frame";

/* A table lies on the page: a border, the middle corner, no shadow. Its room is in steps, so a row's
   height follows the density of its region. */
export const Table = React.forwardRef<HTMLTableElement, React.TableHTMLAttributes<HTMLTableElement>>(
  ({ className, ...props }, ref) => (
    <TableFrame>
      <table ref={ref} data-8gn1-table="" className={cn("w-full border-collapse text-body", className)} {...props} />
    </TableFrame>
  ),
);
Table.displayName = "Table";

export const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
// With forced colours the head's fill is gone, so a line stands under it. The line is the thead's: its one row is also its
// last, and a last row has none.
>(({ className, ...props }, ref) => <thead ref={ref} data-8gn1-table-header="" className={cn("bg-surface-2 forced-colors:border-b", className)} {...props} />);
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
      // Under the pointer the quiet words take the shade made for words on a fill: the muted colour on the tint reads at
      // only 4.3 to 1 where the table lies on the page.
      className={cn("border-b border-border last:border-0 hover:bg-hover hover:[--muted:var(--neutral-text)]", className)}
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
    className={cn("px-3 py-2 text-left text-small role-subtle", className)}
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
