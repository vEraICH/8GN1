"use client";

import * as React from "react";
import { cn } from "@8gn1/ui";
import { Bar, type BarShapeProps, CartesianGrid, ComposedChart, Curve, type CurveProps, getNiceTickValues, Line, ReferenceLine, XAxis, type XAxisTickContentProps, YAxis, type YAxisTickContentProps } from "recharts";
import { ChartFrame, type ChartOptions, fills, MISSING, strokes, writePlain } from "./chart-frame";
import { MOST_SERIES, readParts } from "./chart-parts";
import { type Box, fitText } from "./chart-text";
import { ChartTooltip } from "./chart-tooltip";

/* A chart with a line of names and one line of numbers. The engine places and draws the marks. What is
   worked out here is what the engine leaves to its caller: which numbers stand on the axis, how many
   names fit, and where the keyboard is. */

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
}

/** Sizes the drawing needs as numbers. Everything else is a class of the theme. */
const GAP = 8;
const THICKEST = 32;
const BETWEEN_BARS = 2;
const BETWEEN_NAMES = 3;
/** Up to this many rows, every name is written. */
const EVERY_NAME = 12;
/** How far a name that leans reaches, sideways and down, for each pixel of its length: 45 degrees. */
const SLANT = Math.SQRT1_2;

interface Drawn {
  field: string;
  label: string;
  colour: number;
  line: boolean;
  numbers: (number | null)[];
}
interface Active {
  index: number;
  /** The series the keyboard is on. The pointer is on all of them. */
  series: number | null;
}

const numberIn = (row: object, field: string) => {
  const value = (row as Record<string, unknown>)[field];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
};

/** The lowest and the highest place the numbers reach. The line of numbers always holds zero: a bar is read by its length. */
function reach(series: Drawn[], stacked: boolean, rows: number, references: number[]): [number, number] {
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

export function CartesianChart<Row extends object>({ name, kind, x, stacked = false, sideways = false, children, format, onSelect, ...frame }: CartesianChartProps<Row>) {
  const { data } = frame;
  const write = format ?? writePlain;
  const { series: parts, references } = readParts(name, children);
  const [hidden, setHidden] = React.useState<ReadonlySet<number>>(new Set());
  const series = parts.map(
    ({ field, label, as }, colour): Drawn => ({ field, label, colour, line: kind === "line" || as === "line", numbers: data.map((row) => numberIn(row, field)) }),
  );
  const names = data.map((row) => String(row[x] ?? ""));
  const toggle = (index: number) =>
    setHidden((old) => {
      const next = new Set(old);
      if (!next.delete(index)) next.add(index);
      return next;
    });
  return (
    <ChartFrame
      {...frame}
      kind={kind}
      write={write}
      legend={series.slice(0, MOST_SERIES)}
      off={hidden}
      onSwitch={toggle}
      table={{
        columns: series.map((one) => one.label),
        rows: names.map((rowName, i) => ({ name: rowName, numbers: series.map((one) => one.numbers[i]!) })),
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
  write: (value: number) => string;
  onSelect?: (index: number, series: Drawn) => void;
}

function Plot({ box, label, names, series, hidden, references, stacked, sideways, write, onSelect }: PlotProps) {
  const { line, rtl, measure } = box;
  const [active, setActive] = React.useState<Active | null>(null);
  const place = React.useRef<HTMLDivElement>(null);
  const shown = series.filter((_, i) => !hidden.has(i));
  const marks = names.length;

  // ---- The line of numbers. With every series hidden it stays as it was.
  const reached = reach(shown.length ? shown : series, stacked, marks, references.map((one) => one.at));
  const whole = [...series.flatMap((one) => one.numbers), ...references.map((one) => one.at)].every((value) => value === null || Number.isInteger(value));
  const ticksFor = (most: number) => pickTicks(reached, most, whole);
  const widest = (values: number[]) => Math.max(...values.map((value) => measure(write(value))));

  // ---- The room around the drawing.
  const marked = references.map(({ at, label }) => ({ at, words: [...(sideways ? [label] : fitText(label, box.width / 5, 2, measure)), write(at)] }));
  const top = sideways && references.length > 0 ? line + GAP / 2 : line / 2;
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
    sideRoom = Math.min(nameWidth, box.width * 0.4) + GAP;
    nameRoom = sideRoom - GAP;
    for (let most = 6; ; most--) {
      ticks = ticksFor(most);
      const wide = widest(ticks);
      endRoom = Math.ceil(wide / 2) + 1;
      if (most === 3 || (wide + GAP * 2) * ticks.length <= box.width - sideRoom) break;
    }
    const band = height() / marks;
    nameLines = band >= line * 2 + GAP / 2 ? 2 : 1;
    every = Math.ceil((line + 1) / band);
  } else {
    ticks = ticksFor(Math.max(4, Math.min(6, Math.round(box.height / 48))));
    sideRoom = Math.ceil(widest(ticks)) + GAP;
    // What a line to compare with says stands beside the drawing, at the end of its line, so it never lies over a bar.
    for (const { words } of marked) endRoom = Math.max(endRoom, Math.max(...words.map(measure)) + GAP);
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
        every = Math.ceil((Math.min(nameWidth, 96) + GAP) / bandWith());
        nameRoom = bandWith() * every - BETWEEN_NAMES;
      }
    }
  }
  const area = { x: rtl ? endRoom : sideRoom, y: top, width: Math.max(1, box.width - sideRoom - endRoom), height: Math.max(1, height()) };
  const band = (sideways ? area.height : area.width) / marks;
  /** Where a row stands, along the line of names. */
  const at = (index: number) => (sideways ? area.y + band * index : area.x + band * (rtl ? marks - 1 - index : index));

  // ---- Where the pointer or the keyboard is.
  const now = active && active.index < marks && shown.length ? active : null;
  const current = now?.series == null ? null : (shown.find((one) => one.colour === now.series) ?? shown[0]!);
  React.useEffect(() => {
    if (!active) return;
    const pressed = (event: Event) => {
      if (!place.current?.contains(event.target as Node)) setActive(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // One press closes one thing: a dialog the chart is in stays open.
      event.preventDefault();
      event.stopPropagation();
      setActive(null);
    };
    document.addEventListener("pointerdown", pressed);
    document.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", pressed);
      document.removeEventListener("keydown", escape, true);
    };
  }, [active]);

  const under = (event: React.MouseEvent) => {
    const edge = place.current!.getBoundingClientRect();
    const along = sideways ? event.clientY - edge.top - area.y : event.clientX - edge.left - area.x;
    const index = Math.max(0, Math.min(marks - 1, Math.floor(along / band)));
    return !sideways && rtl ? marks - 1 - index : index;
  };
  const point = (event: React.PointerEvent) => {
    const index = under(event);
    if (now?.index !== index || now.series !== null) setActive({ index, series: null });
  };
  /** A press means the mark it is on, or the nearest one of the same row: a thin bar is hard to hit. */
  const press = (event: React.MouseEvent) => {
    const index = under(event);
    let nearest = Number.POSITIVE_INFINITY;
    let found: Drawn | undefined;
    for (const mark of place.current!.querySelectorAll<SVGElement>(`[data-row="${index}"]`)) {
      const edge = mark.getBoundingClientRect();
      const far = Math.hypot(Math.max(edge.left - event.clientX, 0, event.clientX - edge.right), Math.max(edge.top - event.clientY, 0, event.clientY - edge.bottom));
      if (far < nearest) [nearest, found] = [far, series[Number(mark.dataset.series)]];
    }
    if (found) onSelect?.(index, found);
  };
  const key = (event: React.KeyboardEvent) => {
    if (!shown.length || event.altKey || event.ctrlKey || event.metaKey) return;
    const from = now ?? { index: -1, series: null };
    const beside = shown.indexOf(current ?? shown[0]!);
    const [back, on] = sideways ? ["ArrowUp", "ArrowDown"] : rtl ? ["ArrowRight", "ArrowLeft"] : ["ArrowLeft", "ArrowRight"];
    const [less, more] = !sideways ? ["ArrowUp", "ArrowDown"] : rtl ? ["ArrowRight", "ArrowLeft"] : ["ArrowLeft", "ArrowRight"];
    let { index } = from;
    let next = beside;
    if (event.key === back) index -= 1;
    else if (event.key === on) index += 1;
    else if (event.key === "Home") index = 0;
    else if (event.key === "End") index = marks - 1;
    else if (event.key === less && shown.length > 1) next -= 1;
    else if (event.key === more && shown.length > 1) next += 1;
    else if ((event.key === "Enter" || event.key === " ") && onSelect && now) {
      const chosen = current ?? shown[0]!;
      if (chosen.numbers[now.index] !== null) onSelect(now.index, chosen);
    } else return;
    event.preventDefault();
    const clamp = (value: number, most: number) => Math.max(0, Math.min(most, value));
    setActive({ index: clamp(index, marks - 1), series: shown[clamp(next, shown.length - 1)]!.colour });
  };

  // ---- What the engine is given: rows of numbers under names of our own, so that two rows with one name stay two.
  const rows = names.map((_, i) => Object.fromEntries([["row", i], ...series.map((one, s) => [`s${s}`, one.numbers[i]])]));
  const bars = shown.filter((one) => !one.line);
  const numbers = { type: "number" as const, domain: [ticks[0]!, ticks.at(-1)!], ticks, interval: 0 as const, includeHidden: true, axisLine: false, tickLine: false };
  const naming = { type: "category" as const, dataKey: "row", interval: every - 1, axisLine: false, tickLine: false };
  const small = "fill-muted forced-colors:fill-[CanvasText] tabular-nums";

  const numberTick = ({ x, y, payload }: AxisTick) => (
    <text data-8gn1-chart-axis-label="" x={sideways ? x : rtl ? box.width : sideRoom - GAP} y={sideways ? box.height - line * 0.25 : y} dy={sideways ? 0 : "0.35em"} textAnchor={sideways ? "middle" : "end"} className={small}>
      {write(Number(payload.value))}
    </text>
  );
  const nameTick = ({ payload }: AxisTick) => {
    const index = Number(payload.value);
    const written = sideways || slanted || every > 1 ? fitText(names[index]!, nameRoom, nameLines, measure) : wrapped(names[index]!, nameRoom);
    const middle = at(index) + band / 2;
    if (slanted) {
      const y = area.y + area.height + GAP + 2;
      return (
        <text data-8gn1-chart-axis-label="" x={middle} y={y} dy="0.35em" transform={`rotate(${rtl ? 45 : -45} ${middle} ${y})`} textAnchor={rtl ? "start" : "end"} className={small}>
          {written[0]}
        </text>
      );
    }
    const half = Math.max(...written.map(measure)) / 2;
    const [tx, ty] = sideways ? [rtl ? box.width - sideRoom + GAP : sideRoom - GAP, middle - ((written.length - 1) * line) / 2] : [Math.max(half, Math.min(box.width - half, middle)), area.y + area.height + GAP / 2 + line / 2];
    return (
      <text data-8gn1-chart-axis-label="" x={tx} y={ty} textAnchor={!sideways ? "middle" : rtl ? "start" : "end"} className={small}>
        {written.map((words, i) => (
          <tspan key={i} x={tx} dy={i === 0 ? "0.35em" : line}>
            {words}
          </tspan>
        ))}
      </text>
    );
  };

  const referenceLabel = (index: number, where: { x: number; y: number }) => {
    const { words } = marked[index]!;
    const strong = "fill-foreground forced-colors:fill-[CanvasText] font-medium tabular-nums";
    if (sideways) {
      const all = words.join(" ");
      const half = measure(all) / 2;
      return (
        <text data-8gn1-chart-value-label="" x={Math.max(half, Math.min(box.width - half, where.x))} y={line * 0.75} textAnchor="middle" className={strong}>
          {all}
        </text>
      );
    }
    const x = rtl ? area.x - GAP : area.x + area.width + GAP;
    const first = Math.max(line / 2, where.y - ((words.length - 1) * line) / 2);
    return (
      <text data-8gn1-chart-value-label="" x={x} y={first} textAnchor={rtl ? "end" : "start"} className={small}>
        {words.map((part, i) => (
          <tspan key={i} x={x} dy={i === 0 ? "0.35em" : line} className={i === words.length - 1 ? strong : undefined}>
            {part}
          </tspan>
        ))}
      </text>
    );
  };

  const isNow = (row: number, one: Drawn) => now?.index === row && current === one;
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
        className={cn(fills[one.colour], isNow(row, one) && "stroke-foreground stroke-4")}
      />
    );
  };
  const dot = (one: Drawn) => (at: { cx?: number; cy?: number; payload?: { row: number } }) => {
    const { row } = at.payload!;
    const { numbers: all } = one;
    if (all[row] == null || at.cx == null || at.cy == null) return <g key={row} />;
    const alone = all[row - 1] == null && all[row + 1] == null;
    const strong = isNow(row, one);
    const seen = band >= 24 || alone || strong;
    return <circle key={row} data-row={row} data-series={one.colour} cx={at.cx} cy={at.cy} r={!seen ? 0 : strong ? 5 : 3} className={cn(fills[one.colour], strong && "stroke-foreground stroke-2")} />;
  };

  return (
    <div
      ref={place}
      role="application"
      aria-label={label}
      tabIndex={0}
      onKeyDown={key}
      onFocus={(event) => {
        if (shown.length && event.currentTarget.matches(":focus-visible")) setActive((old) => ({ index: old?.index ?? 0, series: shown[0]!.colour }));
      }}
      onBlur={() => setActive(null)}
      onPointerDown={point}
      onPointerMove={point}
      onPointerLeave={(event) => {
        // A finger that is lifted leaves too, and the numbers must stay to be read.
        if (event.pointerType !== "touch" && now?.series === null) setActive(null);
      }}
      onClick={press}
      className={cn("size-full corner-sm focus-ring touch-pan-y", onSelect && "cursor-pointer")}
    >
      <div aria-hidden dir="ltr" className="size-full">
        <ComposedChart
          width={box.width}
          height={box.height}
          data={rows}
          layout={sideways ? "vertical" : "horizontal"}
          stackOffset="sign"
          margin={{ top, right: rtl ? 0 : endRoom, bottom: 0, left: rtl ? endRoom : 0 }}
          barCategoryGap="20%"
          barGap={BETWEEN_BARS}
          maxBarSize={THICKEST}
          accessibilityLayer={false}
        >
          <CartesianGrid horizontal={!sideways} vertical={sideways} stroke="var(--border)" />
          {now ? <rect x={sideways ? area.x : at(now.index)} y={sideways ? at(now.index) : area.y} width={sideways ? area.width : band} height={sideways ? band : area.height} className="fill-hover" /> : null}
          <XAxis {...(sideways ? numbers : naming)} height={bottom} reversed={rtl} tick={sideways ? numberTick : nameTick} />
          <YAxis {...(sideways ? naming : numbers)} width={sideRoom} orientation={rtl ? "right" : "left"} tick={sideways ? nameTick : numberTick} />
          {bars.map((one) => (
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
              label={{ content: ({ viewBox }: { viewBox?: unknown }) => referenceLabel(i, viewBox as { x: number; y: number }) }}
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
                shape={(curve: CurveProps) => <Curve {...curve} data-8gn1-chart-mark="" stroke={undefined} strokeWidth={undefined} fill="none" className={cn("stroke-2 [stroke-linejoin:round] [stroke-linecap:round]", strokes[one.colour])} />}
              />
            ))}
        </ComposedChart>
      </div>
      {now ? (
        <div aria-hidden>
          <ChartTooltip
            title={names[now.index]!}
            rows={shown.map((one) => ({ label: one.label, colour: one.colour, line: one.line, number: one.numbers[now.index] == null ? null : write(one.numbers[now.index]!), current: shown.length > 1 && current === one }))}
            beside={sideways ? { x: area.x, y: at(now.index), width: area.width, height: band, upright: false } : { x: at(now.index), y: area.y, width: band, height: area.height, upright: true }}
            box={box}
          />
        </div>
      ) : null}
      <span role="status" className="sr-only">
        {now && current ? `${names[now.index]}. ${current.label}: ${current.numbers[now.index] == null ? MISSING : write(current.numbers[now.index]!)}` : ""}
      </span>
    </div>
  );
}
