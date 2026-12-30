"use client";

import * as React from "react";

/* The parts written inside a chart. They draw nothing themselves: the chart reads what they say. */

export interface SeriesProps {
  /** The name of the number in each row. */
  field: string;
  /** What the number is, in words: in the legend, the tooltip and the table. */
  label: string;
  /** In a `BarChart`: draw this one as a line over the bars. */
  as?: "line";
}

/** One thing that is drawn: a number of every row, with its name. */
export function Series(_: SeriesProps): null {
  return null;
}

export interface ReferenceLineProps {
  /** The value the line stands at. */
  at: number;
  /** What the value is, in words. It is written on the line, with the value. */
  label: string;
}

/** A line to compare with: a goal, a limit, a record. */
export function ReferenceLine(_: ReferenceLineProps): null {
  return null;
}

/** The theme has six chart colours, so a chart has six series at most. */
export const MOST_SERIES = 6;

function wrong(message: string) {
  if (process.env.NODE_ENV !== "production") throw new Error(message);
}

const told = new Set<string>();

/** Says once, in development, that a series finds nothing under its name. */
export function checkFields(chart: string, series: SeriesProps[], data: readonly object[]) {
  if (process.env.NODE_ENV === "production" || data.length === 0) return;
  for (const { field } of series) {
    const message = `<${chart}> has a <Series field="${field}">, and no row of its data has a "${field}".`;
    if (told.has(message) || data.some((row) => field in row)) continue;
    told.add(message);
    console.warn(message);
  }
}

/** Says once, in development, that two places on the axis are written the same. A scale that does not start at zero then says nothing. */
export function checkTicks(label: string, written: string[]) {
  const twice = written.find((words, i) => written.indexOf(words) !== i);
  if (process.env.NODE_ENV === "production" || twice === undefined) return;
  const message = `<LineChart label="${label}"> writes different numbers on its axis as "${twice}". Its \`format\` must tell near numbers apart, or nobody can read the scale.`;
  if (told.has(message)) return;
  told.add(message);
  console.warn(message);
}

/** The parts a chart was given, in the order they are written. While it loads they may not be known yet. */
export function readParts(chart: string, children: React.ReactNode, loading = false) {
  const series: SeriesProps[] = [];
  const references: ReferenceLineProps[] = [];
  const read = (nodes: React.ReactNode) =>
    React.Children.forEach(nodes, (node) => {
      if (node == null) return;
      const props = React.isValidElement(node) ? (node.props as object) : {};
      if (React.isValidElement(node) && node.type === React.Fragment) read((props as React.PropsWithChildren).children);
      // By what it says and not by its type: a page drawn on a server hands over the same part under another type.
      else if ("field" in props) series.push(props as SeriesProps);
      else if ("at" in props) references.push(props as ReferenceLineProps);
      else wrong(`<${chart}> takes <Series> and <ReferenceLine>, written directly inside it, and nothing else.`);
    });
  read(children);
  if (series.length === 0 && !loading) wrong(`<${chart}> has nothing to draw: give it a <Series>.`);
  if (series.length > MOST_SERIES) wrong(`<${chart}> has ${series.length} series. There are six chart colours, so six is the most: leave some out, or make two charts.`);
  return { series, references };
}
