"use client";

import { CartesianChart, type CartesianOptions } from "../cartesian-chart";

export interface BarChartProps<Row extends object> extends CartesianOptions<Row> {
  /** Put the bars of one row on top of each other, to show the whole. */
  stacked?: boolean;
  /** `vertical` bars stand on a line. `horizontal` ones run sideways, for long names. */
  orientation?: "vertical" | "horizontal";
}

/** Amounts side by side. */
export function BarChart<Row extends object>({ orientation = "vertical", ...props }: BarChartProps<Row>) {
  return <CartesianChart name="BarChart" kind="bar" sideways={orientation === "horizontal"} {...props} />;
}
