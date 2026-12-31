"use client";

import * as React from "react";
import { Button, cn } from "@8gn1/ui";
import { type Box, useBox } from "./chart-text";
import { WORDS } from "./chart-words";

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
  /** The word for a number that is not there, for a screen reader and in a pie's list. Without it: "missing". */
  missingLabel?: string;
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

/** The six colours, in their order, and after them the brand's, for a chart of one series. Written out, so that
    Tailwind finds each class. With forced colours the page may turn black under a light theme, where a dark brand is not
    seen: there one series has the first colour, which is seen on black and on white. */
export const fills = ["fill-chart-1", "fill-chart-2", "fill-chart-3", "fill-chart-4", "fill-chart-5", "fill-chart-6", "fill-primary forced-colors:fill-chart-1"];
export const strokes = ["stroke-chart-1", "stroke-chart-2", "stroke-chart-3", "stroke-chart-4", "stroke-chart-5", "stroke-chart-6", "stroke-primary forced-colors:stroke-chart-1"];
/** The place of the brand's colour in the two lists. */
export const BRAND = 6;

const plain = new Intl.NumberFormat("en", { maximumFractionDigits: 6 });
export const writePlain = (value: number) => plain.format(value);

/** What stands where a number is missing. */
export const MISSING = "–";

/** Zero has a sign in a computer, after Math.round(-0.3) for one, and is then written "-0". */
export const positiveZero = (value: number) => value + 0;

/** The number under a name in a row, or nothing where there is none that can be drawn. */
export const numberIn = (row: object, field: string) => {
  const value = (row as Record<string, unknown>)[field];
  return typeof value === "number" && Number.isFinite(value) ? positiveZero(value) : null;
};

const decimals = (value: number) => {
  const [, part = "", power = "0"] = /(?:\.(\d+))?(?:e(.+))?$/.exec(String(value))!;
  return Math.max(0, part.length - Number(power));
};

/** Numbers together. 0.1 and 0.2 make 0.3, and not the 0.30000000000000004 of a computer: a sum has no more decimals than its parts. */
export function totalOf(numbers: (number | null)[]): number | null {
  const known = numbers.filter((value) => value !== null);
  if (known.length === 0) return null;
  const sum = known.reduce((all, value) => all + value, 0);
  return positiveZero(Number(sum.toFixed(Math.min(100, Math.max(...known.map(decimals))))));
}

/** Which series are hidden, by their place. Remembered by what a series is and not by its place, so that another set
    of series does not hide another one. One series alone has no button that could bring it back. */
export function useHidden(keys: string[]): [ReadonlySet<number>, (index: number) => void] {
  const [put, setPut] = React.useState<ReadonlySet<string>>(new Set());
  const hidden = new Set(keys.length > 1 ? keys.flatMap((key, i) => (put.has(key) ? [i] : [])) : []);
  const toggle = (index: number) =>
    setPut((old) => {
      const next = new Set(old);
      if (!next.delete(keys[index]!)) next.add(keys[index]!);
      return next;
    });
  return [hidden, toggle];
}

/** What an entry of the legend, or a row of the tooltip, is about: its colour, and whether it is drawn as a line. */
export interface Entry {
  label: string;
  colour: number;
  line?: boolean;
  /** What a list says beside the name: a pie's number and its share. */
  value?: string;
  share?: string;
}

/** The colour of a series beside its name, in the shape it is drawn in. Hollow when the series is hidden. */
export function Key({ colour, line, hidden, className }: Pick<Entry, "colour" | "line"> & { hidden?: boolean; className?: string }) {
  const paint = cn(hidden ? "fill-none" : fills[colour], strokes[colour], "stroke-2");
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={cn("size-4 shrink-0", className)}>
      {line ? <path d="M1 8H15" className={paint} /> : null}
      {line ? <circle cx={8} cy={8} r={3} className={cn(paint, hidden && "fill-surface")} /> : <rect x={3} y={3} width={10} height={10} rx={2} className={paint} />}
    </svg>
  );
}

/** A row of the table. A number is written as the chart writes numbers, a word as it is. */
export interface TableRow {
  name: string;
  numbers: (number | string | null)[];
}

export interface ChartTable {
  /** The names over the columns of numbers, where they have names. */
  columns: string[];
  rows: TableRow[];
  /** Rows that belong together, under a name of their own: what a pie has in "Other". */
  group?: { name: string; rows: TableRow[] };
  /** Single values to compare with, each with its name. */
  foot?: { name: string; number: number }[];
}

/** Letters of the scripts that run from right to left. */
const LEFTWARD = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;
/** A sign before a digit, with no mark of direction (U+200E, U+200F, U+061C) between it and what is before it. */
const BARE_SIGN = /(^|[^\p{Nd}\u200e\u200f\u061c])(?=[-−+<]\p{Nd})/gu;

/** The app's `format`, with the mark that `Intl` puts before a sign (U+200E) where the app put none: beside Hebrew or
    Arabic letters, "-4 טון" is else shown as "4- טון". Every other number stays as the app wrote it. */
export const signed = (format: (value: number) => string) => (value: number) => {
  const words = format(value);
  return LEFTWARD.test(words) ? words.replace(BARE_SIGN, "$1\u200e") : words;
};

/** A number, or a share, in its own direction, whichever way the page is read. Else a page from right to left shows "-4"
    as "4-", and "<1%" as "1%>". Its first letter says which. `bdi` alone would ask the mark before the sign, and then the
    unit of "-4 טון" stands on another side than that of "4 טון". */
export function Written({ children }: { children: string }) {
  const letter = /\p{L}/u.exec(children)?.[0];
  return <bdi dir={letter && (LEFTWARD.test(letter) ? "rtl" : "ltr")}>{children}</bdi>;
}

/** The numbers of the chart, always in the page for a person who cannot see the drawing. */
function Table({ caption, table: { columns, rows, group, foot = [] }, write, missing }: { caption: string; table: ChartTable; write: (value: number) => string; missing: string }) {
  const across = Math.max(columns.length, ...rows.map((row) => row.numbers.length));
  const line = (row: TableRow, i: number) => (
    <tr key={i}>
      <th scope="row">{row.name}</th>
      {row.numbers.map((number, j) => (
        <td key={j}>{number === null ? missing : typeof number === "string" ? number : write(number)}</td>
      ))}
    </tr>
  );
  return (
    <div className="sr-only">
      {/* Each cell of numbers has its own direction, with no element more in the table. It is read and not seen. */}
      <table data-8gn1-chart-table="" className="[&_td]:[unicode-bidi:plaintext]">
        <caption>{caption}</caption>
        {columns.length > 0 ? (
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
        ) : null}
        <tbody>{rows.map(line)}</tbody>
        {group ? (
          <tbody>
            <tr>
              <th scope="rowgroup" colSpan={across + 1}>
                {group.name}
              </th>
            </tr>
            {group.rows.map(line)}
          </tbody>
        ) : null}
        {foot.length > 0 ? (
          <tfoot>
            {foot.map(({ name, number }, i) => (
              <tr key={i}>
                <th scope="row">{name}</th>
                <td colSpan={across}>{write(number)}</td>
              </tr>
            ))}
          </tfoot>
        ) : null}
      </table>
    </div>
  );
}

/** While the numbers are on their way: the shape of a chart, at the height the chart will have. */
const Waiting = ({ kind, donut }: { kind: string; donut?: boolean }) => kind === "pie" ? (
  <svg aria-hidden viewBox="0 0 100 100" className="size-full animate-pulse fill-none stroke-active">
    {/* A ring as wide as the pie, or a full circle: a stroke as wide as its own radius. */}
    <circle cx={50} cy={50} r={donut ? 40 : 25} strokeWidth={donut ? 20 : 50} />
  </svg>
) : kind === "line" ? (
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
  /** The legend is a list that says the numbers, so it stands there for one entry too. */
  listed?: boolean;
  /** While it loads: a ring and not a circle. */
  donut?: boolean;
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
  missingLabel,
  legend,
  listed = false,
  donut,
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
    <figure aria-labelledby={title} aria-busy={loading || undefined} {...props} data-8gn1-chart={`kind=${kind}`} className={cn("relative grid w-full min-w-0 grid-cols-1 content-start gap-3", className)}>
      <figcaption className={cn("grid wrap-anywhere", hideTitle && !description && "sr-only")}>
        <span id={title} className={cn("text-body role-strong", hideTitle && "sr-only")}>
          {label}
        </span>
        {description ? <span className="text-small role-subtle">{description}</span> : null}
      </figcaption>
      {legend.length > (listed ? 0 : 1) && !empty && !(listed && loading) ? (
        <div role="group" aria-labelledby={title} className="-ms-1.5 flex flex-wrap gap-x-2 gap-y-1 max-sm:gap-y-3">
          {legend.map((entry, i) => {
            const gone = off.has(i);
            const name = (
              <>
                <Key {...entry} hidden={gone} />
                <span className={cn("min-w-0 truncate", gone && "text-muted line-through")}>{entry.label}</span>
              </>
            );
            const words = (
              <>
                {/* In a list the colour stays beside its name, also where the numbers go to the next line. */}
                {listed ? <span className="flex max-w-full min-w-0 items-center gap-1.5">{name}</span> : name}
                {entry.value === undefined ? null : (
                  <>
                    {" "}
                    <span className={cn("whitespace-nowrap tabular-nums", gone ? "text-muted" : "role-strong")}>
                      <Written>{entry.value}</Written>
                    </span>
                  </>
                )}
                {entry.share === undefined ? null : (
                  <>
                    {" "}
                    <span className="whitespace-nowrap tabular-nums role-subtle">
                      <Written>{entry.share}</Written>
                    </span>
                  </>
                )}
              </>
            );
            // With one entry there is nothing to hide: the list only says it.
            return legend.length === 1 ? (
              <span key={i} data-8gn1-chart-legend-entry="" className="ms-1.5 flex min-w-0 max-w-full flex-wrap items-center gap-x-1.5 text-small">
                {words}
              </span>
            ) : (
              <Button key={i} type="button" variant="ghost" size="xs" aria-pressed={!gone} disabled={loading} onClick={() => onSwitch(i)} data-8gn1-chart-legend-entry="" className={cn("min-w-0 max-w-full", listed && "h-auto! min-h-5 flex-wrap justify-start gap-y-0")}>
                {words}
              </Button>
            );
          })}
        </div>
      ) : null}
      {empty ? (
        <div className={cn("grid place-items-center corner-md border border-dashed border-border-strong p-3 text-center text-small role-subtle wrap-anywhere", heights[size])}>{emptyLabel}</div>
      ) : (
        <div ref={place} className={cn("relative min-w-0 text-caption", heights[size])}>
          {loading ? <Waiting kind={kind} donut={donut} /> : box && box.width > 0 ? children(box) : null}
        </div>
      )}
      {loading || empty ? null : <Table caption={label} table={table} write={write} missing={missingLabel ?? WORDS.missing} />}
    </figure>
  );
}
