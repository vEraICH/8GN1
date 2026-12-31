"use client";

import * as React from "react";
import { cn } from "../../lib/cn";
import { Button } from "../button/button";

/* Previous, next, the page numbers and the count. It is told where it is and reports a press; it
   holds no state and knows nothing about the data.
   Its buttons are Buttons, so their heights, ring and touch area are Button's.
   At the first and the last page the button that leads nowhere stays in place and can still be
   focused, so the keyboard is not thrown off the control by the press that reached the end.
   Below `sm` there is no room for numbers: it is previous, "Page 2 of 16" and next. */

/** The numbers to draw, at most seven places, so that the row keeps its width. `null` is a gap. */
function pagesShown(page: number, count: number): (number | null)[] {
  const from = (first: number, length: number) => Array.from({ length }, (_, i) => first + i);
  if (count <= 7) return from(1, count);
  if (page <= 4) return [...from(1, 5), null, count];
  if (page >= count - 3) return [1, null, ...from(count - 4, 5)];
  return [1, null, ...from(page - 1, 3), null, count];
}

const off = "aria-disabled:cursor-default aria-disabled:opacity-50 aria-disabled:hover:bg-transparent aria-disabled:active:scale-100 aria-disabled:forced-off disabled:forced-off";
// On a phone the room at the sides of the two words gives way when the person's text is very large: the row of three
// would be wider than the window. At the usual size it is the button's own, from 320 pixels up.
const edge = "max-sm:px-[min(--spacing(3),4.5vw)]";

export interface PaginationProps extends Omit<React.HTMLAttributes<HTMLElement>, "onChange"> {
  /** The page shown, counted from 1. */
  page: number;
  /** How many pages there are. With one page or none, nothing is drawn. */
  pageCount: number;
  /** Called with the page a person asks for. */
  onPageChange: (page: number) => void;
  /** How many rows or things there are in all. With `pageSize`, the count is shown. */
  total?: number;
  /** How many of them are on one page. */
  pageSize?: number;
  /** The name of this navigation for a screen reader. */
  label?: string;
  /** The words on the button that goes back. */
  previousLabel?: string;
  /** The words on the button that goes on. */
  nextLabel?: string;
  /** The name of a number's button for a screen reader. */
  numberLabel?: (page: number) => string;
  /** The words between the two buttons on a phone. */
  pageLabel?: (page: number, pageCount: number) => string;
  /** The words of the count, shown with `total` and `pageSize`. */
  countLabel?: (from: number, to: number, total: number) => string;
}

export const Pagination = React.forwardRef<HTMLElement, PaginationProps>(
  (
    {
      className,
      page,
      pageCount,
      onPageChange,
      total,
      pageSize,
      label = "Pages",
      previousLabel = "Previous",
      nextLabel = "Next",
      numberLabel = (n) => `Page ${n}`,
      pageLabel = (n, of) => `Page ${n} of ${of}`,
      countLabel = (from, to, of) => `${from} to ${to} of ${of}`,
      ...props
    },
    ref,
  ) => {
    if (pageCount <= 1) return null;
    const at = Math.min(Math.max(page, 1), pageCount);
    const go = (to: number) => {
      if (to !== at && to >= 1 && to <= pageCount) onPageChange(to);
    };
    const count = total !== undefined && pageSize !== undefined ? countLabel((at - 1) * pageSize + 1, Math.min(at * pageSize, total), total) : null;
    return (
      <nav ref={ref} aria-label={label} data-8gn1-pagination="" className={cn("flex flex-wrap items-center justify-between gap-3 tabular-nums", className)} {...props}>
        {count ? <p className="text-small role-subtle max-sm:hidden">{count}</p> : null}
        <div className="flex items-center gap-1 max-sm:w-full max-sm:justify-between">
          <Button variant="ghost" className={cn(off, edge)} aria-disabled={at === 1 || undefined} onClick={() => go(at - 1)}>
            {previousLabel}
          </Button>
          <ul className="flex items-center gap-1 max-sm:hidden">
            {pagesShown(at, pageCount).map((n, i) =>
              n === null ? (
                <li key={i < 3 ? "gap-before" : "gap-after"} aria-hidden="true" className="min-w-8 text-center text-small role-subtle">
                  …
                </li>
              ) : (
                <li key={n}>
                  <Button
                    variant={n === at ? "secondary" : "ghost"}
                    className={cn("min-w-8 px-1.5 disabled:forced-off", n === at ? "forced-chosen" : "border border-transparent forced-no-edge")}
                    aria-label={numberLabel(n)}
                    aria-current={n === at ? "page" : undefined}
                    onClick={() => go(n)}
                  >
                    {n}
                  </Button>
                </li>
              ),
            )}
          </ul>
          <p className="text-small role-default sm:hidden">
            {pageLabel(at, pageCount)}
          </p>
          <Button variant="ghost" className={cn(off, edge)} aria-disabled={at === pageCount || undefined} onClick={() => go(at + 1)}>
            {nextLabel}
          </Button>
        </div>
      </nav>
    );
  },
);
Pagination.displayName = "Pagination";
