"use client";

import { CartesianChart, type CartesianOptions } from "../cartesian-chart";
import { WORDS } from "../chart-words";

export { ReferenceLine, Series } from "../chart-parts";

export interface BarChartProps<Row extends object> extends CartesianOptions<Row> {
  /** Put the bars of one row on top of each other, to show the whole. */
  stacked?: boolean;
  /** `vertical` bars stand on a line. `horizontal` ones run sideways, for long names. */
  orientation?: "vertical" | "horizontal";
  /** Write its number on each bar, or on a stack its total. Where they do not all fit, none is written. */
  showValues?: boolean;
  /** The word for the total of a stack, in the tooltip and the table. Without it: "Total". */
  totalLabel?: string;
}

/** Amounts side by side. */
export function BarChart<Row extends object>({ orientation = "vertical", totalLabel, ...props }: BarChartProps<Row>) {
  return <CartesianChart name="BarChart" kind="bar" sideways={orientation === "horizontal"} totalLabel={totalLabel ?? WORDS.total} {...props} />;
}
