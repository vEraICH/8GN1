"use client";

import * as React from "react";
import { cn } from "@8gn1/ui";
import { type Entry, Key, MISSING, Written } from "./chart-frame";
import type { Box } from "./chart-text";
import { useClientLayoutEffect } from "./use-client-layout-effect";

export interface TooltipRow extends Pick<Entry, "label" | "line"> {
  /** The colour of its series. A total has none. */
  colour?: number;
  /** The number as it is written, or null where there is none. */
  number: string | null;
  /** The one the keyboard is on. */
  current?: boolean;
  /** A part of the row above it, such as what a pie has in "Other": no colour of its own. */
  inner?: boolean;
}

/** How far it stands from what it is about. */
const GAP = 8;

/** The numbers at one place of a chart. It stands beside that place, on the side with room, and takes no press. */
export function ChartTooltip({ title, rows, beside, box }: { title: string; rows: TooltipRow[]; beside: { x: number; y: number; width: number; height: number; upright: boolean; side?: "left" | "right" }; box: Box }) {
  const ref = React.useRef<HTMLDivElement>(null);
  useClientLayoutEffect(() => {
    const panel = ref.current;
    if (!panel) return;
    const { offsetWidth: width, offsetHeight: height } = panel;
    const { x, y, upright } = beside;
    const [before, after, long, room] = upright ? [x - GAP - width, x + beside.width + GAP, width, box.width] : [y - GAP - height, y + beside.height + GAP, height, box.height];
    // After what it is about, in the direction people read, or on the side it is asked for; else on the other one.
    const sides = beside.side === "left" || (!beside.side && upright && box.rtl) ? [before, after] : [after, before];
    // With no room on either, it covers a part. A side that was asked for is the part to keep in sight.
    const side = sides.find((at) => at >= 0 && at + long <= room) ?? Math.max(0, Math.min(sides[beside.side ? 1 : 0]!, room - long));
    const across = Math.max(0, Math.min(x, box.width - width));
    // Beside a pie it stays inside: a panel that stands low is moved up, and one taller than the chart starts at its top.
    const down = beside.side ? Math.max(0, Math.min(y, box.height - height)) : y;
    panel.style.transform = upright ? `translate(${side}px, ${down}px)` : `translate(${across}px, ${side}px)`;
  });
  return (
    <div ref={ref} dir={box.rtl ? "rtl" : "ltr"} className="pointer-events-none absolute left-0 top-0 z-10 grid w-max max-w-full gap-1 corner-md border border-border bg-surface px-3 py-2 text-small shadow-overlay grid-cols-[minmax(0,1fr)] wrap-break-word">
      <span className="role-strong">{title}</span>
      {rows.map((row, i) => (
        <span key={i} className={cn("flex items-center gap-1.5", row.colour === undefined && !row.inner && "border-t border-border pt-1")}>
          {row.colour === undefined ? <span className="size-4 shrink-0" /> : <Key colour={row.colour} line={row.line} />}
          {/* A name is broken only where it is longer than the whole line, and a number never: where there is no room
              beside the name for both, the number goes on the next line. */}
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4.5">
            {/* Each keeps its own direction: a pie's row has its share for a name, and "-4" stays "-4" (`bdi`). */}
            <span className={cn("max-w-full flex-1", row.current ? "role-strong" : "role-subtle")}>
              <bdi>{row.label}</bdi>
            </span>
            <span className="ms-auto whitespace-nowrap role-strong tabular-nums">
              <Written>{row.number ?? MISSING}</Written>
            </span>
          </span>
        </span>
      ))}
    </div>
  );
}
