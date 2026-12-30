import { numberIn, totalOf } from "../chart-frame";

/* What a pie has: its slices, which of them are folded into "Other", and the share of each. Nothing is drawn here. */

/** A pie has six slices at most: there are six chart colours. */
const MOST = 6;

/** One row, or the rows that are folded into one. */
export interface Slice {
  /** What it is, so that what a person hid stays hidden when the rows change. */
  key: string;
  name: string;
  value: number | null;
  /** The row's place in `data`. "Other" has none. */
  index: number | null;
  /** The rows in "Other", the largest first. */
  members?: Slice[];
}

/** Only a number over zero is a part of a whole. */
export const drawn = (value: number | null): value is number => value !== null && value > 0;

/** The larger number first, a number that is missing last. Two that are alike stay in their order. */
const larger = (a: Slice, b: Slice) => {
  const [x, y] = [a.value ?? -Infinity, b.value ?? -Infinity];
  return x === y ? 0 : y - x;
};

/** Whether two names read as one: "other" and "Other " do. */
const same = (a: string, b: string) => a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();

/** The rows as slices, in their order. More than six: the five largest, and the others together. A row that is itself
    called what the others are called goes in with them, or two entries would have one name. */
export function slicesOf(data: readonly object[], name: string, value: string, other: string): { rows: Slice[]; slices: Slice[] } {
  const seen = new Map<string, number>();
  const rows = data.map((row, index): Slice => {
    const words = String((row as Record<string, unknown>)[name] ?? "");
    // Two rows of one name are two slices: the second is the second of that name, wherever it stands.
    const nth = seen.get(words) ?? 0;
    seen.set(words, nth + 1);
    return { key: JSON.stringify([words, nth]), name: words, value: numberIn(row, value), index };
  });
  if (rows.length <= MOST) return { rows, slices: rows };
  const ranked = [...rows].sort(larger);
  const kept = new Set(ranked.filter((one) => !same(one.name, other)).slice(0, MOST - 1));
  const members = ranked.filter((one) => !kept.has(one));
  const parts = members.map((one) => one.value);
  // What is under zero is no part of it. With nothing to add, "Other" is zero, or missing when all in it are.
  const sum = totalOf(parts.filter(drawn)) ?? (parts.some((part) => part !== null) ? 0 : null);
  return { rows, slices: [...rows.filter((one) => kept.has(one)), { key: "other", name: other, value: sum, index: null, members }] };
}

/** What a computer may be off by after a few steps, in units of the last place that is written. */
const DUST = 1e-7;

/** Each number's share of them all, as it is written, so that the written shares make 100. Where a part would be
    written as nothing, all of them get one more decimal, up to two; a part under that says so, and is beside the 100.
    Numbers that are not parts have no share, and neither has anything when there is no whole. */
export function writeShares(values: (number | null)[], formatShare?: (share: number, places: number) => string): (string | undefined)[] {
  const parts = values.map((value) => (value !== null && value > 0 ? value : 0));
  const most = Math.max(0, ...parts);
  if (most === 0) return values.map(() => undefined);
  // Against the largest first: numbers near the largest a computer has would add up to none.
  const scaled = parts.map((part) => part / most);
  const all = scaled.reduce((sum, part) => sum + part, 0);
  let places = 0;
  while (places < 2 && scaled.some((part) => part > 0 && (part / all) * 100 * 10 ** places < 1 - DUST)) places++;
  const units = 100 * 10 ** places;
  const exact = scaled.map((part) => (part / all) * units);
  const given = exact.map(Math.floor);
  const byRest = exact.map((_, i) => i).sort((a, b) => exact[b]! - given[b]! - (exact[a]! - given[a]!) || a - b);
  const left = units - given.reduce((sum, one) => sum + one, 0);
  for (let i = 0; i < left; i++) given[byRest[i]!]! += 1;
  // Beside a part that is too small even so, the largest does not read as the whole.
  const whole = given.indexOf(units);
  if (whole >= 0 && scaled.some((part, i) => part > 0 && i !== whole)) given[whole] = units - 1;
  const english = new Intl.NumberFormat("en", { style: "percent", minimumFractionDigits: places, maximumFractionDigits: places });
  const percent = (share: number) => (formatShare ? formatShare(share, places) : english.format(share));
  return values.map((value, i) => {
    if (value === null || value < 0) return undefined;
    if (value > 0 && exact[i]! < 1 - DUST) return `<${percent(1 / units)}`;
    return percent(given[i]! / units);
  });
}

/** A number of a path, short enough that every machine writes the same one. */
const short = (value: number) => Math.round(value * 1000) / 1000 + 0;

/** The outline of a slice, between two angles in degrees, counted from the right and against the clock.
    In curves, and not in the arcs of a path: a browser works those out with the mathematics of its machine, whose last
    digit differs from one system to the next, and then a pixel on the edge does too. */
export function outline({ cx, cy, inner, outer, start, end }: { cx: number; cy: number; inner: number; outer: number; start: number; end: number }) {
  const around = Math.PI / 180;
  const steps = Math.max(1, Math.ceil(Math.abs(end - start) / 90 - DUST));
  /** The point at an angle, or one that far along the line that touches the circle there. */
  const point = (far: number, angle: number, along = 0) => {
    const [cos, sin] = [Math.cos(angle * around), Math.sin(angle * around)];
    return `${short(cx + far * (cos - along * sin))},${short(cy - far * (sin + along * cos))}`;
  };
  const curve = (far: number, from: number, to: number) => {
    const step = (to - from) / steps;
    const pull = (4 / 3) * Math.tan((step * around) / 4);
    return Array.from({ length: steps }, (_, i) => `C${point(far, from + step * i, pull)} ${point(far, from + step * (i + 1), -pull)} ${point(far, from + step * (i + 1))}`).join("");
  };
  const round = `M${point(outer, start)}${curve(outer, start, end)}`;
  const back = inner > 0 ? `${point(inner, end)}${curve(inner, end, start)}` : point(0, 0);
  // All of the circle has no line from its middle to its edge.
  if (Math.abs(end - start) > 360 - DUST) return `${round}Z${inner > 0 ? `M${back}Z` : ""}`;
  return `${round}L${back}Z`;
}
