"use client";

import * as React from "react";
import { cn } from "@8gn1/ui";
import { type ChartOptions, numberIn, writePlain } from "../chart-frame";
import { fittedTo } from "../chart-reach";

export interface SparklineProps<Row extends object> extends Pick<ChartOptions<Row>, "data" | "label" | "format" | "size" | "loading" | "emptyLabel">, Omit<React.HTMLAttributes<HTMLSpanElement>, "children" | "onSelect"> {
  /** The name of the number in each row. */
  field: keyof Row & string;
  /** Its name for a screen reader. It is not shown: write the words beside it. */
  label: string;
  /** Its height, in the size of the text around it: `sm` and `md` stand in a line, `lg` is for a card. A class sets its width. */
  size?: "sm" | "md" | "lg";
  /** How a number is written in the sentence for a screen reader. Without it: with English commas. */
  format?: (value: number) => string;
  /** Writes that sentence in another language, from its facts. Each number is text, written by `format`; the two counts
      are numbers. Without it the sentence is English. */
  summary?: (facts: { label: string; first: string; last: string; lowest: string; highest: string; count: number; missing: number }) => string;
  /** Start the scale at zero. Without it the scale fits the numbers, so that a small change is seen. */
  fromZero?: boolean;
}

/* A line in a line of text. It is not measured and no engine draws it: the path is written in a box of 100 by
   100, which the page stretches to the place, while the stroke keeps its width. So it is there on a server's
   page, in a closed tab and on paper, and two hundred of them cost little. Everything here is a `span`,
   for a `div` would end the paragraph it stands in. */

/** The height and the width, in the size of the text around it. `md` is the height of one letter and its accent, so a
    line of text does not grow. The least width keeps it in sight in a row that shrinks. */
const sizes = {
  sm: "h-[0.75em] w-[4em] min-w-[2em]",
  md: "h-[1em] w-[5em] min-w-[2em]",
  lg: "h-[3em] w-[10em] min-w-[2em]",
};

/* From right to left time runs from the right: the line is the same line seen in a mirror. The theme says which way the
   nearest `dir` runs. Not `:dir(rtl)`: a build for older browsers (Vite's own setting) turns that into a list of
   languages, and then a page that says `dir="rtl"` alone stays as it was. Not `rtl:`: that matches a part from left to
   right in a page from right to left too. */
const MIRRORED = "[scale:var(--mirrored)]";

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

type Facts = Parameters<NonNullable<SparklineProps<object>["summary"]>>[0];

/** What a screen reader is told in place of the drawing, in English. */
function inEnglish({ label, first, last, lowest, highest, count, missing }: Facts) {
  const shape = count - missing === 1 ? `${first}.` : `from ${first} to ${last}, lowest ${lowest}, highest ${highest}.`;
  return `${label}: ${shape}${missing ? ` ${writePlain(missing)} of ${writePlain(count)} ${missing === 1 ? "is" : "are"} missing.` : ""}`;
}

/** The shape of a change, in a line of text, a cell or a card. */
export function Sparkline<Row extends object>({ data, field, label, format, size = "md", fromZero = false, loading = false, emptyLabel = "No data", summary, className, ...props }: SparklineProps<Row>) {
  const empty = !loading && data.length === 0;
  const numbers = data.map((row) => numberIn(row, field));
  const { line, dots } = pathsOf(numbers, fromZero);
  // The sentence in place of the drawing. With no number to tell of, it says what a chart with no rows says.
  const sentence = () => {
    if (loading) return label;
    const known = numbers.filter((value) => value !== null);
    if (known.length === 0) return `${label} ${emptyLabel}`;
    const write = format ?? writePlain;
    const [lowest, highest] = known.reduce(([least, most], value) => [Math.min(least!, value), Math.max(most!, value)], [known[0]!, known[0]!]);
    const facts = { label, first: write(known[0]!), last: write(known.at(-1)!), lowest: write(lowest!), highest: write(highest!), count: numbers.length, missing: numbers.length - known.length };
    // A chart is never without its name, also when the app's function gives nothing.
    return summary ? summary(facts)?.trim() || label : inEnglish(facts);
  };
  const stroke = "fill-none stroke-chart-1 [stroke-linecap:round] [stroke-linejoin:round] forced-colors:stroke-[CanvasText]";
  return (
    <span
      aria-busy={loading || undefined}
      {...props}
      data-8gn1-chart="kind=sparkline"
      // The bottom of the box is a little under the line of the letters, so that the lowest number stands on it.
      className={cn("relative inline-block max-w-full align-[-0.125em]", sizes[size], empty && "h-auto w-auto align-baseline", empty && size === "lg" && "min-h-[3em]", className)}
    >
      {/* What a screen reader has in place of the drawing. It is not part of what a person marks and copies. */}
      <span className="sr-only select-none">{empty ? `${label} ` : sentence()}</span>
      {empty ? (
        <span className="role-subtle">{emptyLabel}</span>
      ) : (
        // Half a stroke and half a dot stick out of the drawing, into this room.
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className={cn("absolute start-0.5 top-0.5 h-[calc(100%-0.25rem)] w-[calc(100%-0.25rem)] overflow-visible", MIRRORED)}>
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
    </span>
  );
}
