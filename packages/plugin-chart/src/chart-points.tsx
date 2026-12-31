"use client";

import * as React from "react";
import { cn } from "@8gn1/ui";
import type { Box } from "./chart-text";
import { ChartTooltip } from "./chart-tooltip";
import { useClientLayoutEffect } from "@8gn1/ui/plugin";

/* Where the pointer or the keyboard is in a drawing with a line of names, and what is said there. The
   drawing itself is handed in and is not drawn again while a person moves over it. */

/** One series as it is drawn. */
export interface Drawn {
  field: string;
  label: string;
  /** Its place among the series, which stays its place when another is hidden. */
  colour: number;
  /** Which colour it is drawn in: a place in `fills` and `strokes`. */
  paint: number;
  line: boolean;
  numbers: (number | null)[];
}

interface Active {
  index: number;
  /** The series the keyboard is on. The pointer is on all of them. */
  series: number | null;
}

/** While something is pointed at: a press beside the drawing and Escape close it. */
export function useClosing(open: boolean, close: () => void, place: React.RefObject<HTMLElement | null>) {
  React.useEffect(() => {
    if (!open) return;
    const pressed = (event: Event) => {
      if (!place.current?.contains(event.target as Node)) close();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // One press closes one thing: a dialog the chart is in stays open.
      event.preventDefault();
      event.stopPropagation();
      close();
    };
    document.addEventListener("pointerdown", pressed);
    // On the window, which hears a key first. A dialog may listen on the document, before this chart did.
    window.addEventListener("keydown", escape, true);
    return () => {
      document.removeEventListener("pointerdown", pressed);
      window.removeEventListener("keydown", escape, true);
    };
    // `close` only ever sets the same thing, so a new one each time is no reason to listen anew.
  }, [open, place]);
}

/** Outlines the marks a selector means, on the drawing that is there, so that it need not be drawn again. */
export function useMarked(place: React.RefObject<HTMLElement | null>, selector: string) {
  useClientLayoutEffect(() => {
    if (!selector) return;
    const all = place.current!;
    const clear = () => {
      for (const mark of all.querySelectorAll<SVGElement>("[data-now]")) delete mark.dataset.now;
    };
    const put = () => {
      clear();
      for (const mark of all.querySelectorAll<SVGElement>(selector)) mark.dataset.now = "";
    };
    put();
    // The engine puts new marks in the place of the old ones, some time after the numbers changed.
    const watcher = new MutationObserver(put);
    watcher.observe(all, { subtree: true, childList: true, attributeFilter: ["data-row", "data-series", "data-slice"] });
    return () => {
      watcher.disconnect();
      clear();
    };
  }, [place, selector]);
}

interface ChartPointsProps {
  box: Box;
  label: string;
  names: string[];
  /** The word for a number that is not there. */
  missing: string;
  /** The series that are shown. */
  series: Drawn[];
  /** Where the marks stand. */
  area: { x: number; y: number; width: number; height: number };
  sideways: boolean;
  write: (value: number) => string;
  /** The whole of each row, for a stack. */
  total?: { label: string; numbers: (number | null)[] };
  onSelect?: (index: number, series: Drawn) => void;
  drawing: React.ReactNode;
}

export function ChartPoints({ box, missing, label, names, series, area, sideways, write, total, onSelect, drawing }: ChartPointsProps) {
  const { rtl } = box;
  const marks = names.length;
  const band = (sideways ? area.height : area.width) / marks;
  /** Where a row starts, along the line of names. */
  const at = (index: number) => (sideways ? area.y + band * index : area.x + band * (rtl ? marks - 1 - index : index));
  const [active, setActive] = React.useState<Active | null>(null);
  const place = React.useRef<HTMLDivElement>(null);
  const now = active && active.index < marks && series.length ? active : null;
  const current = now?.series == null ? null : (series.find((one) => one.colour === now.series) ?? series[0]!);
  useClosing(active !== null, () => setActive(null), place);

  /** The number of the row that is pointed at. */
  const written = (numbers: (number | null)[]) => (now && numbers[now.index] != null ? write(numbers[now.index]!) : null);

  const rowAt = (event: React.MouseEvent) => {
    const edge = place.current!.getBoundingClientRect();
    const along = sideways ? event.clientY - edge.top - area.y : event.clientX - edge.left - area.x;
    const index = Math.max(0, Math.min(marks - 1, Math.floor(along / band)));
    return !sideways && rtl ? marks - 1 - index : index;
  };
  const point = (event: React.PointerEvent) => {
    const index = rowAt(event);
    if (now?.index !== index || now.series !== null) setActive({ index, series: null });
  };
  /** A press means the mark it is on, or the nearest one of the same row: a thin bar is hard to hit. */
  const press = (event: React.MouseEvent) => {
    const index = rowAt(event);
    let nearest = Number.POSITIVE_INFINITY;
    let found: Drawn | undefined;
    for (const mark of place.current!.querySelectorAll<SVGElement>(`[data-row="${index}"]`)) {
      const edge = mark.getBoundingClientRect();
      const far = Math.hypot(Math.max(edge.left - event.clientX, 0, event.clientX - edge.right), Math.max(edge.top - event.clientY, 0, event.clientY - edge.bottom));
      if (far < nearest) [nearest, found] = [far, series.find((one) => one.colour === Number(mark.dataset.series))];
    }
    if (found) onSelect?.(index, found);
  };
  const key = (event: React.KeyboardEvent) => {
    if (!series.length || event.altKey || event.ctrlKey || event.metaKey) return;
    const from = now ?? { index: -1, series: null };
    const beside = series.indexOf(current ?? series[0]!);
    const [back, on] = sideways ? ["ArrowUp", "ArrowDown"] : rtl ? ["ArrowRight", "ArrowLeft"] : ["ArrowLeft", "ArrowRight"];
    const [less, more] = !sideways ? ["ArrowUp", "ArrowDown"] : rtl ? ["ArrowRight", "ArrowLeft"] : ["ArrowLeft", "ArrowRight"];
    let { index } = from;
    let next = beside;
    if (event.key === back) index -= 1;
    else if (event.key === on) index += 1;
    else if (event.key === "Home") index = 0;
    else if (event.key === "End") index = marks - 1;
    else if (event.key === less && series.length > 1) next -= 1;
    else if (event.key === more && series.length > 1) next += 1;
    else if ((event.key === "Enter" || event.key === " ") && onSelect && now) {
      const chosen = current ?? series[0]!;
      if (chosen.numbers[now.index] !== null) onSelect(now.index, chosen);
    } else return;
    event.preventDefault();
    const clamp = (value: number, most: number) => Math.max(0, Math.min(most, value));
    setActive({ index: clamp(index, marks - 1), series: series[clamp(next, series.length - 1)]!.colour });
  };

  // The mark the keyboard is on is outlined on the drawing that is there, so that it need not be drawn again.
  const [markedRow, markedSeries] = current ? [now!.index, current.colour] : [];
  useMarked(place, markedRow === undefined ? "" : `[data-row="${markedRow}"][data-series="${markedSeries}"]`);

  return (
    <div
      ref={place}
      role="application"
      aria-label={label}
      tabIndex={0}
      onKeyDown={key}
      onFocus={(event) => {
        if (series.length && event.currentTarget.matches(":focus-visible")) setActive((old) => ({ index: old?.index ?? 0, series: series[0]!.colour }));
      }}
      onBlur={() => setActive(null)}
      onPointerDown={point}
      onPointerMove={point}
      // A finger that moves the page takes its press back.
      onPointerCancel={() => setActive(null)}
      onPointerLeave={(event) => {
        // A finger that is lifted leaves too, and the numbers must stay to be read.
        if (event.pointerType !== "touch" && now?.series === null) setActive(null);
      }}
      onClick={press}
      className={cn("size-full corner-sm focus-ring touch-pan-y", onSelect && "cursor-pointer")}
    >
      {now ? (
        <div aria-hidden className="absolute bg-hover" style={sideways ? { left: area.x, top: at(now.index), width: area.width, height: band } : { left: at(now.index), top: area.y, width: band, height: area.height }} />
      ) : null}
      <div aria-hidden dir="ltr" className="relative size-full">
        {drawing}
      </div>
      {now ? (
        <div aria-hidden>
          <ChartTooltip
            title={names[now.index]!}
            rows={[
              ...series.map((one) => ({ label: one.label, colour: one.paint, line: one.line, number: written(one.numbers), current: series.length > 1 && current === one })),
              ...(total ? [{ label: total.label, number: written(total.numbers) }] : []),
            ]}
            beside={sideways ? { x: area.x, y: at(now.index), width: area.width, height: band, upright: false } : { x: at(now.index), y: area.y, width: band, height: area.height, upright: true }}
            box={box}
          />
        </div>
      ) : null}
      <span role="status" className="sr-only">
        {now && current ? `${names[now.index]}. ${current.label}: ${written(current.numbers) ?? missing}` : ""}
      </span>
    </div>
  );
}
