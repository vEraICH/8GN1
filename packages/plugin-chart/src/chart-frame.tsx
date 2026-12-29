"use client";

import * as React from "react";
import { Button, cn } from "@8gn1/ui";
import { type Box, useBox } from "./chart-text";

/* What every chart has around its drawing, the same way each time: the title, the legend, the place of
   the drawing with its height, the words when there is nothing, the look while it loads, and the table
   of the same numbers for a screen reader. Only the drawing differs from kind to kind. */

export interface ChartOptions<Row extends object> extends Omit<React.HTMLAttributes<HTMLElement>, "children" | "onSelect"> {
  /** The rows: a list of plain objects. */
  data: readonly Row[];
  /** The chart's name. Shown as its title, and always its name for a screen reader. */
  label: string;
  /** Do not show the name, where a title beside the chart says it already. */
  hideTitle?: boolean;
  /** A line under the title: the unit, the period. */
  description?: string;
  /** The app's one way to write a number. Without it a number is written with English commas. */
  format?: (value: number) => string;
  /** Its height. It always takes the width it is given. */
  size?: "sm" | "md" | "lg";
  /** The numbers are on their way. */
  loading?: boolean;
  /** The words when `data` is empty. */
  emptyLabel?: string;
  /** Called with the point a person presses, or chooses with the keyboard. */
  onSelect?: (point: ChartPoint<Row>) => void;
}

/** One number of one row. */
export interface ChartPoint<Row extends object = Record<string, unknown>> {
  /** The row it is in, as it was given. */
  row: Row;
  /** The row's place in `data`, from 0. */
  index: number;
  /** The name of the number in the row. */
  field: string;
  value: number;
}

const heights = { sm: "h-40", md: "h-64", lg: "h-96" };

/** The six colours, in their order. Written out, so that Tailwind finds each class. */
export const fills = ["fill-chart-1", "fill-chart-2", "fill-chart-3", "fill-chart-4", "fill-chart-5", "fill-chart-6"];
export const strokes = ["stroke-chart-1", "stroke-chart-2", "stroke-chart-3", "stroke-chart-4", "stroke-chart-5", "stroke-chart-6"];

const plain = new Intl.NumberFormat("en", { maximumFractionDigits: 6 });
export const writePlain = (value: number) => plain.format(value);

/** What stands where a number is missing. */
export const MISSING = "–";

/** What an entry of the legend, or a row of the tooltip, is about: its colour, and whether it is drawn as a line. */
export interface Entry {
  label: string;
  colour: number;
  line?: boolean;
}

/** The colour of a series beside its name, in the shape it is drawn in. Hollow when the series is hidden. */
export function Key({ colour, line, hidden, className }: Omit<Entry, "label"> & { hidden?: boolean; className?: string }) {
  const paint = cn(hidden ? "fill-none" : fills[colour], strokes[colour], "stroke-2");
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={cn("size-4 shrink-0", className)}>
      {line ? <path d="M1 8H15" className={paint} /> : null}
      {line ? <circle cx={8} cy={8} r={3} className={cn(paint, hidden && "fill-surface")} /> : <rect x={3} y={3} width={10} height={10} rx={2} className={paint} />}
    </svg>
  );
}

export interface ChartTable {
  /** The names over the columns of numbers. */
  columns: string[];
  rows: { name: string; numbers: (number | null)[] }[];
  /** Single values to compare with, each with its name. */
  foot?: { name: string; number: number }[];
}

/** The numbers of the chart, always in the page for a person who cannot see the drawing. */
function Table({ caption, table: { columns, rows, foot = [] }, write }: { caption: string; table: ChartTable; write: (value: number) => string }) {
  return (
    <div className="sr-only">
      <table data-8gn1-chart-table="">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <td />
            {columns.map((column, i) => (
              <th key={i} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              <th scope="row">{row.name}</th>
              {row.numbers.map((number, j) => (
                <td key={j}>{number === null ? MISSING : write(number)}</td>
              ))}
            </tr>
          ))}
        </tbody>
        {foot.length > 0 ? (
          <tfoot>
            {foot.map(({ name, number }, i) => (
              <tr key={i}>
                <th scope="row">{name}</th>
                <td colSpan={columns.length}>{write(number)}</td>
              </tr>
            ))}
          </tfoot>
        ) : null}
      </table>
    </div>
  );
}

/** While the numbers are on their way: the shape of a chart, at the height the chart will have. */
const Waiting = ({ line }: { line: boolean }) => line ? (
  <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="size-full animate-pulse border-b border-border-strong fill-none stroke-active stroke-4">
    <path d="M4 70L22 48L40 58L60 32L78 42L96 18" vectorEffect="non-scaling-stroke" />
  </svg>
) : (
  <div aria-hidden className="flex size-full animate-pulse items-end justify-around gap-2 border-b border-border-strong">
    {["h-2/5", "h-3/5", "h-1/2", "h-4/5", "h-2/3", "h-1/3"].map((height) => (
      <div key={height} className={cn("w-8 min-w-0 corner-sm rounded-b-none bg-active", height)} />
    ))}
  </div>
);

interface ChartFrameProps<Row extends object> extends Omit<ChartOptions<Row>, "format" | "onSelect"> {
  /** The kind of chart, for its name on the element. */
  kind: string;
  /** The entries of the legend. A chart of one series has none. */
  legend: Entry[];
  /** The entries whose series is hidden, by their place. */
  off: ReadonlySet<number>;
  onSwitch: (index: number) => void;
  table: ChartTable;
  write: (value: number) => string;
  /** Draws the chart, once the size of its place is known. */
  children: (box: Box) => React.ReactNode;
}

export function ChartFrame<Row extends object>({
  kind,
  data,
  label,
  hideTitle = false,
  description,
  size = "md",
  loading = false,
  emptyLabel = "No data",
  legend,
  off,
  onSwitch,
  table,
  write,
  className,
  children,
  ...props
}: ChartFrameProps<Row>) {
  const title = React.useId();
  const place = React.useRef<HTMLDivElement>(null);
  const empty = !loading && data.length === 0;
  const box = useBox(place, !loading && !empty);
  return (
    <figure aria-labelledby={title} aria-busy={loading || undefined} {...props} data-8gn1-chart={`kind=${kind}`} className={cn("relative grid w-full min-w-0 grid-cols-1 gap-3", className)}>
      <figcaption className={cn("grid wrap-anywhere", hideTitle && !description && "sr-only")}>
        <span id={title} className={cn("text-body role-strong", hideTitle && "sr-only")}>
          {label}
        </span>
        {description ? <span className="text-small role-subtle">{description}</span> : null}
      </figcaption>
      {legend.length > 1 && !empty ? (
        <div role="group" aria-labelledby={title} className="-ms-1.5 flex flex-wrap gap-x-2 gap-y-1 max-sm:gap-y-3">
          {legend.map((entry, i) => (
            <Button key={i} type="button" variant="ghost" size="xs" aria-pressed={!off.has(i)} disabled={loading} onClick={() => onSwitch(i)} data-8gn1-chart-legend-entry="" className="min-w-0 max-w-full">
              <Key {...entry} hidden={off.has(i)} />
              <span className={cn("truncate", off.has(i) && "text-muted line-through")}>{entry.label}</span>
            </Button>
          ))}
        </div>
      ) : null}
      {empty ? (
        <div className={cn("grid place-items-center corner-md border border-dashed border-border-strong p-3 text-center text-small role-subtle wrap-anywhere", heights[size])}>{emptyLabel}</div>
      ) : (
        <div ref={place} className={cn("relative min-w-0 text-caption", heights[size])}>
          {loading ? <Waiting line={kind === "line"} /> : box && box.width > 0 ? children(box) : null}
        </div>
      )}
      {loading || empty ? null : <Table caption={label} table={table} write={write} />}
    </figure>
  );
}
