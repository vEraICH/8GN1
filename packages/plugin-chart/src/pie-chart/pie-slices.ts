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

/** The rows as slices, in their order. More than six: the five largest, and the others together. */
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
  const kept = new Set(ranked.slice(0, MOST - 1));
  const members = ranked.slice(MOST - 1);
  const parts = members.map((one) => one.value);
  // What is under zero is no part of it. With nothing to add, "Other" is zero, or missing when all in it are.
  const sum = totalOf(parts.filter(drawn)) ?? (parts.some((part) => part !== null) ? 0 : null);
  return { rows, slices: [...rows.filter((one) => kept.has(one)), { key: "other", name: other, value: sum, index: null, members }] };
}

/** Each number's share of them all, as it is written, so that the written shares make 100. Where a part would be
    written as nothing, all of them get one more decimal, up to two; a part under that says so. Numbers that are not
    parts have no share, and neither has anything when there is no whole. */
export function writeShares(values: (number | null)[]): (string | undefined)[] {
  const parts = values.map((value) => (value !== null && value > 0 ? value : 0));
  const most = Math.max(0, ...parts);
  if (most === 0) return values.map(() => undefined);
  // Against the largest first: numbers near the largest a computer has would add up to none.
  const scaled = parts.map((part) => part / most);
  const all = scaled.reduce((sum, part) => sum + part, 0);
  let places = 0;
  while (places < 2 && scaled.some((part) => part > 0 && (part / all) * 100 * 10 ** places < 1)) places++;
  const units = 100 * 10 ** places;
  const exact = scaled.map((part) => (part / all) * units);
  const given = exact.map(Math.floor);
  const byRest = exact.map((_, i) => i).sort((a, b) => exact[b]! - given[b]! - (exact[a]! - given[a]!) || a - b);
  const left = units - given.reduce((sum, one) => sum + one, 0);
  for (let i = 0; i < left; i++) given[byRest[i]!]! += 1;
  // A part that is too small even so takes one unit from the largest, which then does not read as the whole.
  for (const [i, part] of scaled.entries()) {
    if (part === 0 || given[i]! > 0) continue;
    given[given.indexOf(Math.max(...given))]! -= 1;
    given[i] = 1;
  }
  const percent = new Intl.NumberFormat("en", { style: "percent", minimumFractionDigits: places, maximumFractionDigits: places });
  return values.map((value, i) => {
    if (value === null || value < 0) return undefined;
    if (value > 0 && exact[i]! < 1) return `<${percent.format(1 / units)}`;
    return percent.format(given[i]! / units);
  });
}
