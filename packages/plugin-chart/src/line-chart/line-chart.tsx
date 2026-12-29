"use client";

import { CartesianChart, type CartesianOptions } from "../cartesian-chart";

export { ReferenceLine, Series } from "../chart-parts";

export interface LineChartProps<Row extends object> extends CartesianOptions<Row> {
  /** Start the scale at zero. Without it the scale fits the numbers, so that a small change is seen. */
  fromZero?: boolean;
  /** Write its number at each point. Where one would cover a line or another number, none is written. */
  showValues?: boolean;
}

/** Change over time. */
export function LineChart<Row extends object>(props: LineChartProps<Row>) {
  return <CartesianChart name="LineChart" kind="line" {...props} />;
}
