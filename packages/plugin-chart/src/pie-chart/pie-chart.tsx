"use client";

import * as React from "react";
import { cn } from "@8gn1/ui";
import { Pie, PieChart as Engine, type PieSectorShapeProps } from "recharts";
import { ChartFrame, type ChartOptions, type ChartPoint, fills, signed, totalOf, useHidden, writePlain } from "../chart-frame";
import { useClosing, useMarked } from "../chart-points";
import type { Box } from "../chart-text";
import { ChartTooltip, type TooltipRow } from "../chart-tooltip";
import { WORDS } from "../chart-words";
import { drawn, outline, type Slice, slicesOf, writeShares } from "./pie-slices";

/** What `onSelect` gives for a pie: one row, or for "Other" the rows that are in it. */
export type PiePoint<Row extends object = Record<string, unknown>> =
  | (ChartPoint<Row> & { other?: undefined })
  | {
      row: null;
      index: null;
      field: string;
      /** What the rows add up to. */
      value: number;
      /** The rows in "Other", the largest first. Only those with a number over zero. */
      other: ChartPoint<Row>[];
    };

export interface PieChartProps<Row extends object> extends Omit<ChartOptions<Row>, "onSelect"> {
  /** The name of the value in each row that says what the row is: the place, the kind. It is written as it is. */
  name: keyof Row & string;
  /** The name of the number in each row. */
  value: keyof Row & string;
  /** A ring instead of a full circle. */
  donut?: boolean;
  /** How a share is written. `share` is a part of 1, as `Intl.NumberFormat` takes it (a half is 0.5), and `places` is how
      many decimals the chart wants. Without it shares are written the English way. */
  formatShare?: (share: number, places: number) => string;
  /** The word for the slice that holds the smallest ones, past six. Without it: "Other". */
  otherLabel?: string;
  /** The word for the whole, in the tooltip and the table. Without it: "Total". */
  totalLabel?: string;
  /** Called with the slice a person presses, or chooses with the keyboard. */
  onSelect?: (point: PiePoint<Row>) => void;
}

/** A number too small for six decimals is written with its first three signs, and never as 0. */
const small = new Intl.NumberFormat("en", { maximumSignificantDigits: 3 });
const writeSlice = (value: number) => (value !== 0 && Math.abs(value) < 0.001 ? small.format(value) : writePlain(value));

/** The engine leaves five pixels around a chart, and would move the middle by them. */
const NONE = { top: 0, right: 0, bottom: 0, left: 0 };
/** How much of the circle a ring leaves open. */
const HOLE = 0.6;
/** A slice thinner than this, in degrees, has no edge of the page's colour, which would cover it. */
const EDGED = 4;
/** How many of the rows in "Other" the tooltip names. */
const NAMED = 5;

const told = new Set<string>();

/** Says once, in development, what a pie cannot draw. */
function check(label: string, data: readonly object[], name: string, value: string, rows: Slice[]) {
  if (process.env.NODE_ENV === "production" || data.length === 0) return;
  const say = (message: string) => {
    if (told.has(message)) return;
    told.add(message);
    console.warn(message);
  };
  for (const field of [name, value]) if (!data.some((row) => field in row)) say(`<PieChart label="${label}"> asks for "${field}", and no row of its data has it.`);
  if (rows.some((one) => one.value !== null && one.value < 0)) say(`<PieChart label="${label}"> has a number below zero. It is no part of a whole, so it is listed and not drawn: a BarChart shows it.`);
}

/** Parts of one whole. */
export function PieChart<Row extends object>({ name, value, donut = false, otherLabel: other, totalLabel: sumWord, format, formatShare, onSelect, ...frame }: PieChartProps<Row>) {
  const { data, loading } = frame;
  const missing = frame.missingLabel ?? WORDS.missing;
  const [otherLabel, totalLabel] = [other ?? WORDS.other, sumWord ?? WORDS.total];
  const { rows, slices } = slicesOf(data, name, value, otherLabel);
  if (!loading) check(frame.label, data, name, value, rows);
  const [hidden, toggle] = useHidden(slices.map((one) => one.key));
  const write = format ? signed(format) : writeSlice;
  const number = (of: number | null) => (of === null ? missing : write(of));
  // The legend and the drawing are about what is shown, the table about all of it.
  const shown = slices.filter((_, i) => !hidden.has(i));
  const shares = writeShares(shown.map((one) => one.value), formatShare);
  const share = new Map(shown.map((one, i) => [one.key, shares[i]]));
  const whole = (some: Slice[]) => totalOf(some.map((one) => (one.value !== null && one.value >= 0 ? one.value : null)));
  const total = whole(shown);
  const every = whole(slices);
  const everyShare = writeShares(slices.map((one) => one.value), formatShare);
  const folded = slices.find((one) => one.members);

  const point = (one: Slice): ChartPoint<Row> => ({ row: data[one.index!]!, index: one.index!, field: value, value: one.value! });
  const select = onSelect && ((one: Slice) => onSelect(one.members ? { row: null, index: null, field: value, value: one.value!, other: one.members.filter((member) => drawn(member.value)).map(point) } : point(one)));

  return (
    <ChartFrame
      {...frame}
      kind="pie"
      donut={donut}
      write={write}
      listed
      legend={slices.map((one, colour) => ({ label: one.name, colour, value: number(one.value), share: share.get(one.key) }))}
      off={hidden}
      onSwitch={toggle}
      table={{
        columns: [],
        rows: slices.map((one, i) => ({ name: one.name, numbers: [one.value, everyShare[i] ?? ""] })),
        group: folded && { name: folded.name, rows: folded.members!.map((one) => ({ name: one.name, numbers: [one.value] })) },
        foot: every === null ? [] : [{ name: totalLabel, number: every }],
      }}
    >
      {(box) => (
        <Round
          box={box}
          label={frame.label}
          donut={donut}
          slices={slices.flatMap((one, colour) => (!hidden.has(colour) && drawn(one.value) ? [{ ...one, value: one.value, colour, share: share.get(one.key)! }] : []))}
          total={total === null ? undefined : { label: totalLabel, number: write(total) }}
          write={number}
          onSelect={select}
        />
      )}
    </ChartFrame>
  );
}

/** A slice that is drawn: it is shown and its number is over zero. */
type Part = Slice & { value: number; colour: number; share: string };

interface RoundProps {
  box: Box;
  label: string;
  donut: boolean;
  slices: Part[];
  total?: { label: string; number: string };
  write: (value: number | null) => string;
  onSelect?: (slice: Slice) => void;
}

/** The circle, and what is said about the slice the pointer or the keyboard is on. */
function Round({ box, label, donut, slices, total, write, onSelect }: RoundProps) {
  const { width, height, rtl } = box;
  const [active, setActive] = React.useState<{ key: string; keys: boolean } | null>(null);
  const place = React.useRef<HTMLDivElement>(null);
  const at = active ? slices.findIndex((one) => one.key === active.key) : -1;
  const now = at < 0 ? null : slices[at]!;
  useClosing(active !== null, () => setActive(null), place);
  useMarked(place, now ? `[data-slice="${now.colour}"]` : "");

  const [cx, cy] = [width / 2, height / 2];
  // Room for the outline of the slice that is pointed at.
  const outer = Math.max(1, Math.min(width, height) / 2 - 3);
  const inner = donut ? outer * HOLE : 0;
  const all = slices.reduce((sum, one) => sum + one.value / slices.length, 0);
  // Where each begins and ends, in parts of the circle, from the top, in the direction people read.
  let to = 0;
  const ends = slices.map((one) => (to += one.value / slices.length / all));

  // Drawn again only when what is drawn changes: a slice that is new under a finger would take the press with it.
  const engine = React.useMemo(
    () => (
      <Engine width={width} height={height} margin={NONE} accessibilityLayer={false}>
        <Pie
          data={slices}
          // In parts of what it may add up to: numbers near the largest a computer has would add up to none.
          dataKey={(one: Part) => one.value / slices.length}
          nameKey="name"
          cx={cx}
          cy={cy}
          innerRadius={inner}
          outerRadius={outer}
          startAngle={90}
          endAngle={rtl ? 450 : -270}
          isAnimationActive={false}
          rootTabIndex={-1}
          shape={(sector: PieSectorShapeProps) => {
            const { colour } = sector.payload as Part;
            const edged = slices.length > 1 && Math.abs(sector.endAngle! - sector.startAngle!) >= EDGED;
            return <path d={outline({ cx, cy, inner, outer, start: sector.startAngle!, end: sector.endAngle! })} data-8gn1-chart-mark="" data-slice={colour} className={cn(fills[colour], edged ? "stroke-surface stroke-2 forced-colors:stroke-[Canvas]" : "stroke-none", "data-now:stroke-foreground data-now:stroke-2 forced-colors:data-now:stroke-[CanvasText]")} />;
          }}
        />
      </Engine>
    ),
    // The slices are made anew with every drawing of the chart, and not when only the pointer moves.
    [slices, width, height, cx, cy, inner, outer, rtl],
  );

  const found = (event: React.MouseEvent) => {
    const edge = place.current!.getBoundingClientRect();
    // A page that is zoomed measures the pointer in other pixels than the drawing was made in.
    const scale = edge.width ? width / edge.width : 1;
    const [dx, dy] = [(event.clientX - edge.left) * scale - cx, (event.clientY - edge.top) * scale - cy];
    const far = Math.hypot(dx, dy);
    if (far > outer || far < inner) return undefined;
    const turned = (Math.atan2(rtl ? -dx : dx, -dy) / (2 * Math.PI) + 1) % 1;
    return slices[ends.findIndex((end) => turned < end)] ?? slices.at(-1);
  };
  const point = (event: React.PointerEvent) => {
    const one = found(event);
    if (!one) setActive(null);
    else if (active?.key !== one.key || active.keys) setActive({ key: one.key, keys: false });
  };
  const key = (event: React.KeyboardEvent) => {
    if (!slices.length || event.altKey || event.ctrlKey || event.metaKey) return;
    const [back, on] = rtl ? ["ArrowRight", "ArrowLeft"] : ["ArrowLeft", "ArrowRight"];
    let next = at;
    if (event.key === back || event.key === "ArrowUp") next -= 1;
    else if (event.key === on || event.key === "ArrowDown") next += 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = slices.length - 1;
    else if ((event.key === "Enter" || event.key === " ") && onSelect && now) next = at;
    else return;
    event.preventDefault();
    if (event.key === "Enter" || event.key === " ") onSelect!(now!);
    setActive({ key: slices[Math.max(0, Math.min(slices.length - 1, next))]!.key, keys: true });
  };

  const members = now?.members?.filter((one) => one.value !== null) ?? [];
  const more = members.slice(NAMED);
  const rows: TooltipRow[] = now
    ? [
        { label: now.share, colour: now.colour, number: write(now.value) },
        ...members.slice(0, NAMED).map((one) => ({ label: one.name, number: write(one.value), inner: true })),
        // How many more there are, and what they make together.
        ...(more.length ? [{ label: `+${more.length}`, number: write(totalOf(more.map((one) => one.value).filter(drawn)) ?? 0), inner: true }] : []),
        ...(total ? [{ label: total.label, number: total.number }] : []),
      ]
    : [];
  // Which way the middle of the slice lies. What is said stands beside the circle on that side, or else on the other: it
  // may cover other slices, and not the one it is about.
  const turn = now ? (((ends[at - 1] ?? 0) + ends[at]!) / 2) * 2 * Math.PI : 0;
  const right = Math.sin(turn) >= 0 !== rtl;

  return (
    <div
      ref={place}
      role="application"
      aria-label={label}
      tabIndex={0}
      onKeyDown={key}
      onFocus={(event) => {
        if (slices.length && event.currentTarget.matches(":focus-visible")) setActive({ key: (now ?? slices[0]!).key, keys: true });
      }}
      onBlur={() => setActive(null)}
      onPointerDown={point}
      onPointerMove={point}
      // A finger that moves the page takes its press back.
      onPointerCancel={() => setActive(null)}
      onPointerLeave={(event) => {
        // A finger that is lifted leaves too, and the numbers must stay to be read.
        if (event.pointerType !== "touch" && !active?.keys) setActive(null);
      }}
      onClick={(event) => {
        const one = found(event);
        if (one) onSelect?.(one);
      }}
      className={cn("size-full corner-sm focus-ring touch-pan-y", onSelect && "cursor-pointer")}
    >
      {/* Where the pointer is, is worked out here. The engine's slices would take the focus from the circle at a press, and
          a press on another slice would close what it had just opened. */}
      <div aria-hidden dir="ltr" className="pointer-events-none relative size-full">
        {slices.length === 0 ? (
          // Nothing to make a whole of: all are hidden, or none is over zero. The list above says which.
          <svg width={width} height={height}>
            <circle cx={cx} cy={cy} r={outer} className="fill-none stroke-border-strong forced-colors:stroke-[CanvasText]" />
            {donut ? <circle cx={cx} cy={cy} r={inner} className="fill-none stroke-border-strong forced-colors:stroke-[CanvasText]" /> : null}
          </svg>
        ) : (
          engine
        )}
      </div>
      {now ? (
        <div aria-hidden>
          <ChartTooltip title={now.name} rows={rows} beside={{ x: cx - outer, y: cy - ((outer + inner) / 2) * Math.cos(turn) - 8, width: 2 * outer, height: 16, upright: true, side: right ? "right" : "left" }} box={box} />
        </div>
      ) : null}
      <span role="status" className="sr-only">
        {now && active!.keys
          ? [`${now.name}. ${write(now.value)}, ${now.share}`, ...members.slice(0, NAMED).map((one) => `${one.name}: ${write(one.value)}`), ...(more.length ? [`+${more.length}: ${write(totalOf(more.map((one) => one.value).filter(drawn)) ?? 0)}`] : [])].join(". ")
          : ""}
      </span>
    </div>
  );
}
