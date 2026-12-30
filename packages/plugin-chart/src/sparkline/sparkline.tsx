"use client";

import * as React from "react";
import { cn } from "@8gn1/ui";
import { type ChartOptions, numberIn, writePlain } from "../chart-frame";
import { fittedTo } from "../chart-reach";
import { WORDS } from "../chart-words";

export interface SparklineProps<Row extends object> extends Pick<ChartOptions<Row>, "data" | "label" | "format" | "size" | "loading" | "emptyLabel" | "missingLabel">, Omit<React.HTMLAttributes<HTMLSpanElement>, "children" | "onSelect"> {
  /** The name of the number in each row. */
  field: keyof Row & string;
  /** Its name for a screen reader. It is not shown: write the words beside it. */
  label: string;
  /** Its height, in the size of the text around it: `sm` and `md` stand in a line, `lg` is for a card. A class sets its width. */
  size?: "sm" | "md" | "lg";
  /** How a number is written in the table for a screen reader. Without it: with English commas. */
  format?: (value: number) => string;
  /** The word in that table for a number that is not there. Without it: "missing". */
  missingLabel?: string;
  /** Start the scale at zero. Without it the scale fits the numbers, so that a small change is seen. */
  fromZero?: boolean;
}

/* A line in a line of text. It is not measured and no engine draws it: the path is written in a box of 100 by
   100, which the page stretches to the place, while the stroke keeps its width. So it is there on a server's
   page, in a closed tab and on paper, and two hundred of them cost little. Everything here is a `span`,
   for a `div` or a `table` would end the paragraph it stands in. */

/** The height and the width, in the size of the text around it. `md` is the height of one letter and its accent, so a
    line of text does not grow. The least width keeps it in sight in a row that shrinks. */
const sizes = {
  sm: "h-[0.75em] w-[4em] min-w-[2em]",
  md: "h-[1em] w-[5em] min-w-[2em]",
  lg: "h-[3em] w-[10em] min-w-[2em]",
};

const short = (value: number) => Number(value.toFixed(3));

/** The line as a path, and the numbers that have no neighbour to be joined to, each as a path of no length, which a
    round end draws as a dot. */
export function pathsOf(numbers: (number | null)[], fromZero: boolean): { line: string; dots: string } {
  const known = numbers.filter((value) => value !== null);
  // Numbers near the largest a computer has make a span it cannot hold. The shape of a line is the same at any
  // size, and a division by a power of two loses nothing.
  const largest = known.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
  const size = largest > 0 ? 2 ** Math.floor(Math.log2(largest)) : 1;
  const scaled = known.map((value) => value / size);
  let [low, high] = fromZero ? scaled.reduce(([least, most], value) => [Math.min(least!, value), Math.max(most!, value)], [0, 0]) : fittedTo(scaled);
  if (low === high) high = 1;
  const at = (i: number) => `${short(numbers.length === 1 ? 50 : (i / (numbers.length - 1)) * 100)} ${short(((high! - numbers[i]! / size) / (high! - low!)) * 100)}`;
  let [line, dots] = ["", ""];
  numbers.forEach((value, i) => {
    if (value === null) return;
    if ((numbers[i - 1] ?? null) !== null) line += `L${at(i)}`;
    else if ((numbers[i + 1] ?? null) !== null) line += `M${at(i)}`;
    else dots += `M${at(i)}h0`;
  });
  return { line, dots };
}

/** The shape of a change, in a line of text, a cell or a card. */
export function Sparkline<Row extends object>({ data, field, label, format, size = "md", fromZero = false, loading = false, emptyLabel = "No data", missingLabel, className, ...props }: SparklineProps<Row>) {
  const caption = React.useId();
  const empty = !loading && data.length === 0;
  const numbers = data.map((row) => numberIn(row, field));
  const { line, dots } = pathsOf(numbers, fromZero);
  const write = format ?? writePlain;
  const missing = missingLabel ?? WORDS.missing;
  const stroke = "fill-none stroke-chart-1 [stroke-linecap:round] [stroke-linejoin:round] forced-colors:stroke-[CanvasText]";
  return (
    <span
      aria-busy={loading || undefined}
      {...props}
      data-8gn1-chart="kind=sparkline"
      // The bottom of the box is a little under the line of the letters, so that the lowest number stands on it.
      className={cn("relative inline-block max-w-full align-[-0.125em]", sizes[size], empty && "h-auto w-auto align-baseline", empty && size === "lg" && "min-h-[3em]", className)}
    >
      {empty ? (
        <>
          <span className="sr-only">{label} </span>
          <span className="role-subtle">{emptyLabel}</span>
        </>
      ) : (
        // Half a stroke and half a dot stick out of the drawing, into this room. It is mirrored as its own place is
        // written: `rtl:` would also mirror it in a part from left to right of a page from right to left.
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute start-0.5 top-0.5 h-[calc(100%-0.25rem)] w-[calc(100%-0.25rem)] overflow-visible [span:dir(rtl)>&]:-scale-x-100">
          {loading ? (
            <path d="M0 80L25 40L45 60L65 20L80 45L100 0" vectorEffect="non-scaling-stroke" className="animate-pulse fill-none stroke-active stroke-2" />
          ) : (
            <>
              {line ? <path data-8gn1-chart-mark="" d={line} vectorEffect="non-scaling-stroke" className={cn(stroke, "stroke-[1.5px]")} /> : null}
              {dots ? <path data-8gn1-chart-mark="" d={dots} vectorEffect="non-scaling-stroke" className={cn(stroke, "stroke-4")} /> : null}
            </>
          )}
        </svg>
      )}
      {loading ? <span className="sr-only">{label}</span> : null}
      {loading || empty ? null : (
        // Not part of what a person marks and copies with the sentence.
        <span role="table" aria-labelledby={caption} data-8gn1-chart-table="" className="sr-only select-none">
          <span role="caption" id={caption}>
            {label}
          </span>
          <span role="rowgroup">
            {numbers.map((number, i) => (
              <span role="row" key={i}>
                <span role="cell">{`${number === null ? missing : write(number)} `}</span>
              </span>
            ))}
          </span>
        </span>
      )}
    </span>
  );
}
