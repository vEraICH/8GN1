"use client";

import * as React from "react";
import { cn } from "@8gn1/ui";
import { Bar, type BarShapeProps, CartesianGrid, ComposedChart, Curve, type CurveProps, DefaultZIndexes, getNiceTickValues, Line, ReferenceLine, XAxis, type XAxisTickContentProps, YAxis, type YAxisTickContentProps, ZIndexLayer } from "recharts";
import { ChartFrame, type ChartOptions, fills, strokes, writePlain } from "./chart-frame";
import { checkFields, checkTicks, MOST_SERIES, readParts } from "./chart-parts";
import { ChartPoints, type Drawn } from "./chart-points";
import { type Box, fitText, spacing } from "./chart-text";

/* A chart with a line of names and one line of numbers. The engine places and draws the marks. What is
   worked out here is what the engine leaves to its caller: which numbers stand on the axis, how many
   names and numbers fit. */

export interface CartesianOptions<Row extends object> extends ChartOptions<Row> {
  /** The name of the value in each row that says what the row is: the month, the place. It is written as it is. */
  x: keyof Row & string;
  /** What is drawn: `Series`, and `ReferenceLine`. */
  children: React.ReactNode;
}

interface CartesianChartProps<Row extends object> extends CartesianOptions<Row> {
  /** The chart's name in code, for what a developer is told. */
  name: string;
  kind: "bar" | "line";
  stacked?: boolean;
  /** The bars run sideways, and the names stand at the side. */
  sideways?: boolean;
  /** Write its number on each bar, or on each point of a line. */
  showValues?: boolean;
  /** A line's scale holds zero too. A bar's always does. */
  fromZero?: boolean;
  /** The word for the total of a stack. Nothing else has one. */
  totalLabel?: string;
}

/** Sizes the drawing needs as numbers. Everything else is a class of the theme. */
const GAP = 8;
const THICKEST = 32;
const BETWEEN_BARS = 2;
const BETWEEN_NAMES = 2;
/** How much of the room of a row its bars take, when they are not at their thickest. */
const FILLED = 0.64;
/** Up to this many rows, every name is written. */
const EVERY_NAME = 12;
/** How far a name that leans reaches, sideways and down, for each pixel of its length: 45 degrees. */
const SLANT = Math.SQRT1_2;
/** How close names may stand above each other, in lines. */
const CLOSEST = 0.8;
/** How much of the height may go to what is said about the lines to compare with. Two of them are always written. */
const COMPARED = 0.6;
/** How much of what they span a line's scale has above and below its numbers. */
const ROOM = 0.05;
/** The radius of a point of a line, and how far its number stands from its middle. */
const DOT = 3;
const OFF_POINT = 6;

/** Zero has a sign in a computer, after Math.round(-0.3) for one, and is then written "-0". */
const positiveZero = (value: number) => value + 0;

const numberIn = (row: object, field: string) => {
  const value = (row as Record<string, unknown>)[field];
  return typeof value === "number" && Number.isFinite(value) ? positiveZero(value) : null;
};

/** The lowest and the highest place the numbers reach. The line of numbers holds zero, for a bar is read by its
    length. A scale that is `fitted`, of a line, which shows change, holds what is drawn and a little room. */
function reach(series: Drawn[], stacked: boolean, rows: number, references: number[], fitted: boolean): [number, number] {
  if (fitted) return fittedTo([series.flatMap((one) => one.numbers.filter((value) => value !== null)), references].flat());
  let [low, high] = [Math.min(0, ...references), Math.max(0, ...references)];
  for (let i = 0; i < rows; i++) {
    let [below, above] = [0, 0];
    for (const { line, numbers } of series) {
      const value = numbers[i] ?? 0;
      if (stacked && !line) value < 0 ? (below += value) : (above += value);
      else [below, above] = [Math.min(below, value), Math.max(above, value)];
      [low, high] = [Math.min(low, below), Math.max(high, above)];
    }
  }
  return low === high ? [0, 1] : [low, high];
}

function fittedTo(numbers: number[]): [number, number] {
  if (numbers.length === 0) return [0, 1];
  const low = numbers.reduce((least, value) => Math.min(least, value));
  const high = numbers.reduce((most, value) => Math.max(most, value));
  // Numbers that are all the same have no span: the room is taken from their size. All zero have neither.
  const room = (high - low || Math.abs(low)) * ROOM;
  if (room === 0) return [0, 1];
  // The room never takes the scale past zero: there is nothing below zero where no number is.
  return [low >= 0 ? Math.max(0, low - room) : low - room, high <= 0 ? Math.min(0, high + room) : high + room];
}

/** How the app writes no number of its own: a scale of very small steps needs more decimals than six, or its numbers read the same. */
function writeFine([low, high]: [number, number]) {
  const decimals = Math.min(20, 3 - Math.floor(Math.log10(high - low)));
  if (decimals <= 6) return writePlain;
  const fine = new Intl.NumberFormat("en", { maximumFractionDigits: decimals });
  return (value: number) => fine.format(value);
}

/** The numbers written along the line: round ones, `most` of them at most, that reach just past what is drawn and no further. */
function pickTicks([low, high]: [number, number], most: number, whole: boolean): number[] {
  let best: number[] = [];
  for (let count = 3; count <= Math.max(3, most); count++) {
    const all = getNiceTickValues([low, high], count, !whole, "snap125");
    const ticks = all.filter((_, i) => !(all[i - 1]! >= high) && !(all[i + 1]! <= low));
    const span = (some: number[]) => some.at(-1)! - some[0]!;
    if (best.length === 0 || span(ticks) <= span(best)) best = ticks;
  }
  return best;
}

interface Value {
  row: number;
  /** Which of the bars that stand side by side it is on. */
  slot: number;
  /** How far the bar reaches. */
  end: number;
  words: string;
}

const decimals = (value: number) => {
  const [, part = "", power = "0"] = /(?:\.(\d+))?(?:e(.+))?$/.exec(String(value))!;
  return Math.max(0, part.length - Number(power));
};

/** The numbers of one row together. 0.1 and 0.2 make 0.3, and not the 0.30000000000000004 of a computer: a sum has no more decimals than its parts. */
export function totalOf(numbers: (number | null)[]): number | null {
  const known = numbers.filter((value) => value !== null);
  if (known.length === 0) return null;
  const sum = known.reduce((all, value) => all + value, 0);
  return positiveZero(Number(sum.toFixed(Math.min(100, Math.max(...known.map(decimals))))));
}

/** What is written on the bars: the number of each, or the whole of each stack. */
function valuesOn(bars: Drawn[], stacked: boolean, rows: number, write: (value: number) => string): Value[] {
  const values: Value[] = [];
  for (let row = 0; row < rows; row++) {
    const numbers = bars.map((one) => one.numbers[row]!);
    if (!stacked) {
      numbers.forEach((value, slot) => {
        if (value !== null) values.push({ row, slot, end: value, words: write(value) });
      });
    } else {
      const whole = totalOf(numbers);
      if (whole === null) continue;
      // A stack has parts over zero and parts under it. Its number stands past the end of the side it is on.
      const end = numbers.reduce<number>((all, value) => (value !== null && value < 0 === whole < 0 ? all + value : all), 0);
      values.push({ row, slot: 0, end, words: write(whole) });
    }
  }
  return values;
}

/** A place in the drawing: from and to, across and down. */
type Place = [left: number, right: number, top: number, bottom: number];
const touch = (a: Place, b: Place, apart: number) => a[0] < b[1] + apart && b[0] < a[1] + apart && a[2] < b[3] && b[2] < a[3];

/** A straight piece of a line: from one end to the other. */
type Piece = [x1: number, y1: number, x2: number, y2: number];

/** Whether a piece of a line runs through a place: the part of it that is between each pair of sides must be the same part. */
function runsThrough([left, right, top, bottom]: Place, [x1, y1, x2, y2]: Piece): boolean {
  let [from, to] = [0, 1];
  for (const [start, step, low, high] of [[x1, x2 - x1, left, right], [y1, y2 - y1, top, bottom]] as const) {
    if (step === 0) {
      if (start <= low || start >= high) return false;
      continue;
    }
    const [a, b] = [(low - start) / step, (high - start) / step];
    [from, to] = [Math.max(from, Math.min(a, b)), Math.min(to, Math.max(a, b))];
  }
  return from < to;
}

/** Stands each number of a line over its point, or under it (a low point between two higher ones: under it first),
    where it covers no line, no point and no other number and stays in the drawing. Where the line is steep it stands
    to one side: over the start of a rise, for one, the line takes the right half. All of them or none. */
function beside(points: { x: number; y: number; wide: number; low: boolean }[], pieces: Piece[], line: number, [left, right, top, bottom]: Place): Place[] | null {
  const taken: Place[] = [];
  const dots: Place[] = points.map(({ x, y }) => [x - DOT, x + DOT, y - DOT, y + DOT]);
  for (const { x, y, wide, low } of points) {
    const [over, under] = [y - OFF_POINT - line, y + OFF_POINT];
    const free = [0, -wide / 2, wide / 2]
      .flatMap((aside) => (low ? [under, over] : [over, under]).map((from): Place => [x + aside - wide / 2, x + aside + wide / 2, from, from + line]))
      .find(
        (one) =>
          one[0] >= left && one[1] <= right && one[2] >= top && one[3] <= bottom &&
          !taken.some((other) => touch(one, other, 3)) &&
          !dots.some((other) => touch(one, other, 0)) &&
          !pieces.some((piece) => runsThrough([one[0] - 1, one[1] + 1, one[2], one[3]], piece)),
      );
    if (!free) return null;
    taken.push(free);
  }
  return taken;
}

/** What is written about one line to compare with. */
interface Compared {
  at: number;
  /** Its name, on one line or two, and its number. */
  words: string[];
  numbered: boolean;
  /** Over a sideways chart: the middle of the words, half their width, and the row they stand in, counted from the drawing. */
  middle?: number;
  half?: number;
  row?: number;
}

/** Two lines are always named, with their numbers. More of them may have no room: then the numbers stay in the table, and at last the names too. */
function firstThatFits<Some>(count: number, write: (numbered: boolean) => Some[], fits: (some: Some[]) => boolean): Some[] {
  const all = write(true);
  if (count <= 2 || fits(all)) return all;
  const names = write(false);
  return fits(names) ? names : [];
}

const rowsOf = (some: Compared[]) => Math.max(0, ...some.map((one) => one.row! + 1));

/** Gives each the first row in which it touches nothing. */
function inRows(some: Omit<Required<Compared>, "row">[]): Compared[] {
  const ends: number[] = [];
  return [...some]
    .sort((a, b) => a.middle - b.middle)
    .map((one) => {
      const free = ends.findIndex((end) => end + GAP <= one.middle - one.half);
      const row = free < 0 ? ends.length : free;
      ends[row] = one.middle + one.half;
      return { ...one, row };
    });
}

/** One label of one or more lines, under each other. They are parts of one text, except where the letters are of
    another script: Safari writes two lines of right-to-left words of one text on top of each other (#478). */
function Label({ lines, x, y, line, anchor, mark, className, lineClass }: { lines: string[]; x: number; y: number; line: number; anchor: "start" | "middle" | "end"; mark: Record<`data-${string}`, "">; className: string; lineClass?: (i: number) => string | undefined }) {
  const style = spacing(lines.join(""));
  if (style && lines.length > 1)
    return (
      <g {...mark}>
        {lines.map((words, i) => (
          <text key={i} x={x} y={y + i * line} dy="0.35em" textAnchor={anchor} className={cn(className, lineClass?.(i))} style={spacing(words)}>
            {words}
          </text>
        ))}
      </g>
    );
  return (
    <text {...mark} x={x} y={y} textAnchor={anchor} className={className} style={style}>
      {lines.map((words, i) => (
        <tspan key={i} x={x} dy={i === 0 ? "0.35em" : line} className={lineClass?.(i)}>
          {words}
        </tspan>
      ))}
    </text>
  );
}

/** Stands words under each other, each as near to its own place as the others let it. */
function apart<Words extends { middle: number; tall: number }>(some: Words[], height: number): (Words & { top: number })[] {
  let from = 0;
  const placed = [...some]
    .sort((a, b) => a.middle - b.middle)
    .map((one) => {
      const top = Math.max(from, one.middle - one.tall / 2);
      from = top + one.tall;
      return { ...one, top };
    });
  let to = height;
  for (const one of placed.reverse()) to = one.top = Math.min(one.top, to - one.tall);
  return placed;
}

export function CartesianChart<Row extends object>({ name, kind, x, stacked = false, sideways = false, showValues = false, fromZero = false, totalLabel = "", children, format, onSelect, ...frame }: CartesianChartProps<Row>) {
  const { data } = frame;
  const { series: parts, references: compared } = readParts(name, children, frame.loading);
  if (!frame.loading) checkFields(name, parts, data);
  // A value to compare with that is not known yet has no place on the line.
  const references = compared.filter((one) => Number.isFinite(one.at));
  // Remembered by what a series is and not by its place, so that another set of series does not hide another one.
  const [put, setPut] = React.useState<ReadonlySet<string>>(new Set());
  const keys = parts.map((one) => `${one.as ?? ""} ${one.field}`);
  // One series alone has no legend that could bring it back.
  const hidden: ReadonlySet<number> = new Set(parts.length > 1 ? keys.flatMap((key, i) => (put.has(key) ? [i] : [])) : []);
  const series = parts.map(
    ({ field, label, as }, colour): Drawn => ({ field, label, colour, line: kind === "line" || as === "line", numbers: data.map((row) => numberIn(row, field)) }),
  );
  const names = data.map((row) => String(row[x] ?? ""));
  const fitted = kind === "line" && !fromZero;
  // Of every series, shown or not, so that a number is written the same way before and after one is hidden.
  const write = format ?? (kind === "line" ? writeFine(reach(series, false, data.length, references.map((one) => one.at), true)) : writePlain);
  const toggle = (index: number) =>
    setPut((old) => {
      const next = new Set(old);
      if (!next.delete(keys[index]!)) next.add(keys[index]!);
      return next;
    });
  const parted = series.filter((one) => !one.line);
  const totals = stacked && parted.length > 1;
  return (
    <ChartFrame
      {...frame}
      kind={kind}
      write={write}
      legend={series.slice(0, MOST_SERIES)}
      off={hidden}
      onSwitch={toggle}
      table={{
        columns: [...series.map((one) => one.label), ...(totals ? [totalLabel] : [])],
        rows: names.map((rowName, i) => ({ name: rowName, numbers: [...series.map((one) => one.numbers[i]!), ...(totals ? [totalOf(parted.map((one) => one.numbers[i]!))] : [])] })),
        foot: references.map(({ label, at }) => ({ name: label, number: at })),
      }}
    >
      {(box) => (
        <Plot
          box={box}
          label={frame.label}
          names={names}
          series={series.slice(0, MOST_SERIES)}
          hidden={hidden}
          references={references}
          stacked={stacked}
          sideways={sideways}
          showValues={showValues}
          lined={kind === "line"}
          fitted={fitted}
          totalLabel={totalLabel}
          write={write}
          onSelect={onSelect && ((index, { field, numbers }) => onSelect({ row: data[index]!, index, field, value: numbers[index]! }))}
        />
      )}
    </ChartFrame>
  );
}

type AxisTick = XAxisTickContentProps | YAxisTickContentProps;

interface PlotProps {
  box: Box;
  label: string;
  names: string[];
  series: Drawn[];
  hidden: ReadonlySet<number>;
  references: { at: number; label: string }[];
  stacked: boolean;
  sideways: boolean;
  showValues: boolean;
  /** Every series is a line, and its numbers stand at its points. */
  lined: boolean;
  /** The scale holds what is drawn, and zero only when that is among it. */
  fitted: boolean;
  totalLabel: string;
  write: (value: number) => string;
  onSelect?: (index: number, series: Drawn) => void;
}

function Plot({ box, label, names, series, hidden, references, stacked, sideways, showValues, lined, fitted, totalLabel, write, onSelect }: PlotProps) {
  const { line, rtl, measure, measureStrong } = box;
  const shown = series.filter((_, i) => !hidden.has(i));
  const marks = names.length;

  // ---- The line of numbers. With every series hidden it stays as it was.
  const reached = reach(shown.length ? shown : series, stacked, marks, references.map((one) => one.at), fitted);
  const whole = [...series.flatMap((one) => one.numbers), ...references.map((one) => one.at)].every((value) => value === null || Number.isInteger(value));
  const ticksFor = (most: number) => pickTicks(reached, most, whole);
  const widest = (values: number[]) => Math.max(...values.map((value) => measure(write(value))));

  // ---- The room around the drawing.
  let compared: Compared[] = [];
  let top = line / 2;
  const nameWidth = Math.max(0, ...names.map(measure));
  let ticks: number[];
  let sideRoom: number; // for what stands at the start: the numbers, or the names of a sideways chart
  let endRoom = 0;
  let nameLines = 1;
  let slanted = false;
  let every = 1; // one name in how many is written
  let nameRoom: number; // the width a name may take
  let bottom = line + GAP;
  /** On up to three lines, well apart from its neighbours; closer to them when one of its words needs the room. */
  const wrapped = (name: string, room: number) => {
    const apart = fitText(name, room - GAP, 3, measure);
    return apart.some((part) => part.includes("…")) ? fitText(name, room, 3, measure) : apart;
  };
  const height = () => box.height - top - bottom;
  if (sideways) {
    nameRoom = Math.min(nameWidth, box.width * 0.4);
    for (let most = 6; ; most--) {
      ticks = ticksFor(most);
      const wide = widest(ticks);
      endRoom = Math.ceil(wide / 2) + 1;
      if (most === 3 || (wide + GAP * 2) * ticks.length <= box.width - nameRoom - GAP) break;
    }
    // The first number on the axis stands half under the names, and may be wider than they are.
    sideRoom = Math.max(nameRoom + GAP, Math.ceil(measure(write(ticks[0]!)) / 2) + 1);
  } else {
    ticks = ticksFor(Math.max(4, Math.min(6, Math.round(box.height / 48))));
    sideRoom = Math.ceil(widest(ticks)) + GAP;
    // What a line to compare with says stands beside the drawing, at the end of its line, so it never lies over a bar.
    compared = firstThatFits(
      references.length,
      (numbered) => references.map(({ at, label }) => ({ at, numbered, words: [...fitText(label, box.width / 5, numbered ? 2 : 1, measure), ...(numbered ? [write(at)] : [])] })),
      (some) => some.reduce((all, { words }) => all + words.length * line, 0) <= box.height * COMPARED,
    );
    for (const { words } of compared) endRoom = Math.max(endRoom, Math.max(...words.map(measureStrong)) + GAP);
    const bandWith = () => (box.width - sideRoom - endRoom) / marks;
    nameRoom = bandWith() - BETWEEN_NAMES;
    if (nameWidth > nameRoom - GAP) {
      const written = names.map((name) => wrapped(name, nameRoom));
      if (!written.some((lines) => lines.at(-1)!.includes("…"))) {
        // Each word has room, so every name is written, on up to three lines.
        nameLines = Math.max(...written.map((lines) => lines.length));
        bottom += line * (nameLines - 1);
      } else if (marks <= EVERY_NAME) {
        // A name that is cut short may lose the one word that tells it from its neighbour, so the names lean.
        slanted = true;
        nameRoom = Math.min(nameWidth, box.height * 0.4);
        const band = bandWith();
        // The first names lean out past the numbers.
        sideRoom = Math.max(sideRoom, ...names.map((name, i) => Math.min(measure(name), nameRoom) * SLANT + line / 2 - band * (i + 0.5)));
        bottom = nameRoom * SLANT + line + GAP / 2;
      } else {
        // A long run is days or weeks, and is read without each of its names.
        const band = bandWith();
        /** The width each name may take when one in `step` is written. */
        const roomWith = (step: number) => {
          const between = band * step - BETWEEN_NAMES;
          // The first and the last name stand inside the drawing. A wide one is pushed off its row, towards its
          // neighbour, and takes from the room between them what it has too little of at the edge.
          const edge = Math.min(sideRoom + band / 2, endRoom + band * (((marks - 1) % step) + 0.5));
          return Math.min(between, ((edge + between) * 2) / 3, (box.width - BETWEEN_NAMES) / 2);
        };
        const wanted = Math.min(nameWidth, 96);
        const first = Math.ceil((wanted + GAP) / band);
        // Rather a few names less than names that are cut.
        every = Array.from({ length: first }, (_, i) => first + i).find((step) => step < marks && roomWith(step) >= wanted) ?? first;
        nameRoom = roomWith(every);
      }
    }
  }

  if (lined) checkTicks(label, ticks.map(write));

  // ---- Room for the numbers on the bars, past the end of the longest ones.
  const bars = shown.filter((one) => !one.line);
  const [low, high] = [ticks[0]!, ticks.at(-1)!];
  const values = showValues ? valuesOn(bars, stacked, marks, write) : [];
  const takes = (value: Value) => (sideways ? measureStrong(value.words) + GAP : line + 2);
  const roomFor = (some: Value[], left: (value: Value) => number, there: number) => {
    const each = (sideways ? box.width - sideRoom - endRoom : height()) / (high - low);
    return some.some((value) => left(value) * each + there < takes(value)) ? Math.max(...some.map(takes)) : there;
  };
  const above = roomFor(values.filter((value) => value.end >= 0), (value) => high - value.end, sideways ? endRoom : top);
  const below = roomFor(values.filter((value) => value.end < 0), (value) => value.end - low, 0);
  if (sideways) endRoom = above;
  else [top, bottom] = [above, bottom + below];
  // Room over the highest point of the lines for its number, and under the lowest, where they have none.
  const pointed = lined && showValues ? shown.flatMap((one) => one.numbers.filter((value) => value !== null)) : [];
  let dip = 0;
  if (pointed.length > 0) {
    const need = OFF_POINT + line;
    // How far from an end of the scale a number stands, in the least height the drawing may be left with.
    const free = (part: number) => (part / (high - low)) * (height() - need * 2);
    const [over, under] = [free(high - Math.max(...pointed)), free(Math.min(...pointed) - low)];
    if (over < need) top = Math.max(top, need);
    if (under < need) dip = need;
    bottom += dip;
  }
  const under = sideways ? 0 : below + dip;
  const start = sideRoom + (sideways ? below : 0);
  const [left, wide] = [rtl ? endRoom : start, Math.max(1, box.width - start - endRoom)];
  /** How far along its line a number stands, from 0 to 1. */
  const part = (value: number) => (value - low) / (high - low);
  const across = (value: number) => left + wide * (rtl ? 1 - part(value) : part(value));

  if (sideways) {
    // What a line to compare with says stands over the drawing: in one row, or in more where two would touch.
    compared = firstThatFits(
      references.length,
      (numbered) => inRows(references.map(({ at, label }) => {
        const number = numbered ? ` ${write(at)}` : "";
        const words = fitText(label, box.width - measureStrong(number), 1, measureStrong)[0]! + number;
        const half = measureStrong(words) / 2;
        return { at, numbered, words: [words], middle: Math.max(half, Math.min(box.width - half, across(at))), half };
      })),
      (some) => rowsOf(some) * line <= box.height * (COMPARED / 2),
    );
    if (compared.length > 0) top = rowsOf(compared) * line + GAP / 2;
    const band = height() / marks;
    nameLines = band >= line * 2 + GAP / 2 ? 2 : 1;
    every = Math.ceil((line * CLOSEST) / band);
  }

  const area = { x: left, y: top, width: wide, height: Math.max(1, height()) };
  const band = (sideways ? area.height : area.width) / marks;
  /** Where a row stands, along the line of names. */
  const at = (index: number) => (sideways ? area.y + band * index : area.x + band * (rtl ? marks - 1 - index : index));

  // ---- The bars, and the numbers on them.
  const slots = stacked ? 1 : bars.length;
  const thick = Math.max(1, Math.min(THICKEST, Math.floor((band * FILLED - BETWEEN_BARS * (slots - 1)) / slots)));
  /** Where a number stands along its line. */
  const reaches = (value: number) => (sideways ? across(value) : area.y + area.height * (1 - part(value)));
  const middleOf = ({ row, slot }: Value) => at(row) + band / 2 + (rtl && !sideways ? -1 : 1) * (slot - (slots - 1) / 2) * (thick + BETWEEN_BARS);
  /** Where a number is written: past the end of its bar. */
  const placeOf = (value: Value): Place => {
    const [end, middle, wide] = [reaches(value.end), middleOf(value), measureStrong(value.words)];
    if (!sideways) return value.end < 0 ? [middle - wide / 2, middle + wide / 2, end + 2, end + 2 + line] : [middle - wide / 2, middle + wide / 2, end - 2 - line, end - 2];
    return value.end < 0 !== rtl ? [end - GAP / 2 - wide, end - GAP / 2, middle - line / 2, middle + line / 2] : [end + GAP / 2, end + GAP / 2 + wide, middle - line / 2, middle + line / 2];
  };
  const barOf = (value: Value): Place => {
    const [zero, end, middle] = [reaches(0), reaches(value.end), middleOf(value)];
    const [from, to] = [Math.min(zero, end), Math.max(zero, end)];
    return sideways ? [from, to, middle - thick / 2, middle + thick / 2] : [middle - thick / 2, middle + thick / 2, from, to];
  };
  // All of them or none: where one would touch another, or a bar beside it, or leave the drawing, no number is written.
  const places = values.map(placeOf);
  const solid = values.map(barOf);
  const fit = places.every(
    (one, i) =>
      (sideways ? one[2] >= area.y && one[3] <= area.y + area.height : one[0] >= area.x && one[1] <= area.x + area.width) &&
      places.every((other, j) => j <= i || !touch(one, other, 3)) &&
      solid.every((other, j) => j === i || !touch(one, other, 0)),
  );

  // ---- The numbers at the points of lines.
  const points = lined && showValues ? shown.flatMap((one) => one.numbers.flatMap((value, row) => (value === null ? [] : [{ row, colour: one.colour, words: write(value), low: (one.numbers[row - 1] ?? -Infinity) > value && (one.numbers[row + 1] ?? -Infinity) > value, x: at(row) + band / 2, y: reaches(value) }]))) : [];
  let atPoints: Place[] | null = null;
  // Each number needs some width of its own, and a long run is not tried one by one.
  if (points.length > 0 && marks * line <= area.width * 2) {
    const pieces = shown.flatMap(({ numbers }) =>
      numbers.flatMap((value, row): Piece[] => {
        const next = numbers[row + 1];
        return value === null || next == null ? [] : [[at(row) + band / 2, reaches(value), at(row + 1) + band / 2, reaches(next)]];
      }),
    );
    for (const one of references) pieces.push([area.x, reaches(one.at), area.x + area.width, reaches(one.at)]);
    atPoints = beside(points.map((one) => ({ ...one, wide: measureStrong(one.words) })), pieces, line, [area.x, area.x + area.width, 0, area.y + area.height + dip]);
  }
  const written = lined
    ? (atPoints ?? []).map((place, i) => ({ key: `${points[i]!.row}-${points[i]!.colour}`, words: points[i]!.words, place }))
    : (fit ? values : []).map(({ row, slot, words }, i) => ({ key: `${row}-${slot}`, words, place: places[i]! }));

  // ---- What the engine is given: rows of numbers under names of our own, so that two rows with one name stay two.
  const rows = names.map((_, i) => Object.fromEntries([["row", i], ...series.map((one, s) => [`s${s}`, one.numbers[i]])]));
  // The engine cuts what it draws at the ends of a scale that may overflow: half a line, where the numbers are zero. The
  // scale of lines holds them all, so there it need not.
  const numbers = { type: "number" as const, domain: [ticks[0]!, ticks.at(-1)!], ticks, interval: 0 as const, includeHidden: true, allowDataOverflow: !lined, axisLine: false, tickLine: false };
  const naming = { type: "category" as const, scale: "band" as const, dataKey: "row", interval: every - 1, axisLine: false, tickLine: false };
  const strongText = "fill-foreground forced-colors:fill-[CanvasText] font-medium tabular-nums";
  // A line may run through a number on a bar. An edge in the colour of the ground keeps the number readable.
  // With forced colours the grid is as strong as the words, so there every number has the edge.
  const crossed = references.length > 0 || shown.some((one) => one.line);
  const small = "fill-muted forced-colors:fill-[CanvasText] tabular-nums";

  const numberTick = ({ x, y, payload }: AxisTick) => (
    <text data-8gn1-chart-axis-label="" x={sideways ? x : rtl ? box.width : sideRoom - GAP} y={sideways ? box.height - line * 0.25 : y} dy={sideways ? 0 : "0.35em"} textAnchor={sideways ? "middle" : "end"} className={small} style={spacing(write(Number(payload.value)))}>
      {write(Number(payload.value))}
    </text>
  );
  const nameTick = ({ payload }: AxisTick) => {
    const index = Number(payload.value);
    const written = sideways || slanted || every > 1 ? fitText(names[index]!, nameRoom, nameLines, measure) : wrapped(names[index]!, nameRoom);
    const middle = at(index) + band / 2;
    if (slanted) {
      const y = area.y + area.height + under + GAP + 2;
      return (
        <text data-8gn1-chart-axis-label="" x={middle} y={y} dy="0.35em" transform={`rotate(${rtl ? 45 : -45} ${middle} ${y})`} textAnchor={rtl ? "start" : "end"} className={small} style={spacing(written[0]!)}>
          {written[0]}
        </text>
      );
    }
    const half = Math.max(...written.map(measure)) / 2;
    const [tx, ty] = sideways ? [rtl ? box.width - sideRoom + GAP : sideRoom - GAP, middle - ((written.length - 1) * line) / 2] : [Math.max(half, Math.min(box.width - half, middle)), area.y + area.height + under + GAP / 2 + line / 2];
    return <Label mark={{ "data-8gn1-chart-axis-label": "" }} lines={written} x={tx} y={ty} line={line} anchor={!sideways ? "middle" : rtl ? "start" : "end"} className={small} />;
  };

  /** What the lines to compare with say. */
  const comparedWords = sideways
    ? compared.map(({ words, middle, row }, i) => (
        <text key={i} data-8gn1-chart-value-label="" x={middle} y={(rowsOf(compared) - 1 - row!) * line + line * 0.75} textAnchor="middle" className={strongText} style={spacing(words[0]!)}>
          {words[0]}
        </text>
      ))
    : apart(compared.map(({ at, words, numbered }) => ({ words, numbered, middle: reaches(at), tall: words.length * line })), box.height).map(({ words, numbered, top: from }, i) => {
        const x = rtl ? area.x - GAP : area.x + area.width + GAP;
        return <Label key={i} mark={{ "data-8gn1-chart-value-label": "" }} lines={words} x={x} y={from + line / 2} line={line} anchor={rtl ? "end" : "start"} className={small} lineClass={(j) => (numbered && j === words.length - 1 ? strongText : undefined)} />;
      });

  const bar = (one: Drawn) => (shape: BarShapeProps) => {
    const row = (shape.payload as { row: number }).row;
    const value = one.numbers[row];
    if (value == null) return <g />;
    // Which way it grows on the screen, and what of its stack is under it and over it.
    const same = stacked ? bars.filter((other) => (other.numbers[row] ?? 0) * value > 0) : [one];
    const outer = same.at(-1) === one;
    const forward = sideways ? value > 0 !== rtl : value < 0;
    let [left, high, wide, tall] = [Math.min(shape.x, shape.x + shape.width), Math.min(shape.y, shape.y + shape.height), Math.abs(shape.width), Math.abs(shape.height)];
    // A number that is not zero is seen, however small it is beside the others.
    const least = value === 0 || stacked ? 0 : 2;
    if (sideways && wide < least) [left, wide] = [forward ? left : left + wide - least, least];
    if (!sideways && tall < least) [high, tall] = [forward ? high : high + tall - least, least];
    // The gap between two parts of a stack is cut out of the part and not painted over it, so the ground shows through, whatever it is.
    const cut = stacked && same[0] !== one ? Math.min(BETWEEN_BARS, (sideways ? wide : tall) / 3) : 0;
    const round = outer ? "calc(var(--corner) * 0.5)" : "0px";
    const clip = sideways
      ? forward
        ? `inset(0 0 0 ${cut}px round 0 ${round} ${round} 0)`
        : `inset(0 ${cut}px 0 0 round ${round} 0 0 ${round})`
      : forward
        ? `inset(${cut}px 0 0 0 round 0 0 ${round} ${round})`
        : `inset(0 0 ${cut}px 0 round ${round} ${round} 0 0)`;
    return (
      <rect
        data-8gn1-chart-mark=""
        data-row={row}
        data-series={one.colour}
        x={left}
        y={high}
        width={wide}
        height={tall}
        style={{ clipPath: `${clip} fill-box` }}
        className={cn(fills[one.colour], "data-now:stroke-foreground data-now:stroke-4")}
      />
    );
  };
  /** So many rows that their points would touch: they are not drawn. */
  const dense = band < 24;
  const dot = (one: Drawn) => (at: { cx?: number; cy?: number; payload?: { row: number } }) => {
    const { row } = at.payload!;
    const { numbers: all } = one;
    if (all[row] == null || at.cx == null || at.cy == null) return <g key={row} />;
    const alone = all[row - 1] == null && all[row + 1] == null;
    const seen = !dense || alone;
    // Where it is not seen it still has its place, or a press would not know which line is near. One that stands alone
    // in a long run is smaller, so that the gaps beside it stay open.
    return <circle key={row} data-row={row} data-series={one.colour} cx={at.cx} cy={at.cy} r={dense && alone ? Math.min(DOT, Math.max(DOT / 2, band * 2 - 1.5)) : DOT} className={cn(fills[one.colour], !seen && "opacity-0 data-now:opacity-100", "data-now:stroke-foreground data-now:stroke-2 data-now:[r:5px]")} />;
  };

  const total = stacked && bars.length > 1 ? { label: totalLabel, numbers: names.map((_, i) => totalOf(bars.map((one) => one.numbers[i]!))) } : undefined;
  // The engine draws in the order things came. What comes back must stand where it stood, so another set is another drawing.
  const drawing = (
    <ComposedChart
      key={[rtl, ...shown.map((one) => `${one.colour}${one.line}`)].join()}
      width={box.width}
      height={box.height}
      data={rows}
      layout={sideways ? "vertical" : "horizontal"}
      stackOffset="sign"
      margin={{ top, right: rtl ? 0 : endRoom, bottom: 0, left: rtl ? endRoom : 0 }}
      barGap={BETWEEN_BARS}
      barSize={thick}
      accessibilityLayer={false}
    >
      <CartesianGrid horizontal={!sideways} vertical={sideways} stroke="var(--border)" />
      <XAxis {...(sideways ? numbers : naming)} height={bottom} reversed={rtl} tick={sideways ? numberTick : nameTick} />
      <YAxis {...(sideways ? naming : numbers)} width={start} orientation={rtl ? "right" : "left"} tick={sideways ? nameTick : numberTick} />
      {/* The engine stands the first of a group on the left. From right to left the first is on the right. */}
      {(rtl && !sideways && !stacked ? [...bars].reverse() : bars).map((one) => (
        <Bar key={one.colour} dataKey={`s${one.colour}`} stackId={stacked ? "all" : undefined} isAnimationActive={false} shape={bar(one)} />
      ))}
      {shown.length === 0 ? <Line dataKey="s0" hide /> : null /* The engine drops an axis that nothing stands on. */}
      <ReferenceLine {...(sideways ? { x: 0 } : { y: 0 })} stroke="var(--border-strong)" />
      {references.map((one, i) => (
        <ReferenceLine
          key={i}
          {...(sideways ? { x: one.at } : { y: one.at })}
          stroke="var(--muted)"
          strokeWidth={1.5}
          strokeDasharray="6 4"
        />
      ))}
      {shown
        .filter((one) => one.line)
        .map((one) => (
          <Line
            key={one.colour}
            dataKey={`s${one.colour}`}
            type="linear"
            isAnimationActive={false}
            activeDot={false}
            dot={dot(one)}
            shape={(curve: CurveProps) => <Curve {...curve} data-8gn1-chart-mark="" stroke={undefined} strokeWidth={undefined} fill="none" className={cn("stroke-2 [stroke-linejoin:round]", !dense && "[stroke-linecap:round]", strokes[one.colour])} />}
          />
        ))}
      <ZIndexLayer zIndex={DefaultZIndexes.label}>
        {comparedWords}
        {written.map(({ key, words, place: [left, right, from, to] }) => {
          return (
            <text key={key} data-8gn1-chart-value-label="" x={(left + right) / 2} y={(from + to) / 2} dy="0.35em" textAnchor="middle" className={cn(strongText, "[paint-order:stroke] forced-colors:stroke-[Canvas] forced-colors:stroke-[3px]", crossed && "stroke-surface stroke-[3px]")} style={spacing(words)}>
              {words}
            </text>
          );
        })}
      </ZIndexLayer>
    </ComposedChart>
  );
  return <ChartPoints box={box} label={label} names={names} series={shown} area={area} sideways={sideways} write={write} total={total} onSelect={onSelect} drawing={drawing} />;
}
