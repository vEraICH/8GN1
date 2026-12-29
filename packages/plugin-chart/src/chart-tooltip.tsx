"use client";

import * as React from "react";
import { cn } from "@8gn1/ui";
import { type Entry, Key, MISSING } from "./chart-frame";
import type { Box } from "./chart-text";
import { useClientLayoutEffect } from "./use-client-layout-effect";

export interface TooltipRow extends Omit<Entry, "colour"> {
  /** The colour of its series. A total has none. */
  colour?: number;
  /** The number as it is written, or null where there is none. */
  number: string | null;
  /** The one the keyboard is on. */
  current?: boolean;
}

/** How far it stands from what it is about. */
const GAP = 8;

/** The numbers at one place of a chart. It stands beside that place, on the side with room, and takes no press. */
export function ChartTooltip({ title, rows, beside, box }: { title: string; rows: TooltipRow[]; beside: { x: number; y: number; width: number; height: number; upright: boolean }; box: Box }) {
  const ref = React.useRef<HTMLDivElement>(null);
  useClientLayoutEffect(() => {
    const panel = ref.current;
    if (!panel) return;
    const { offsetWidth: width, offsetHeight: height } = panel;
    const { x, y, upright } = beside;
    const [before, after, long, room] = upright ? [x - GAP - width, x + beside.width + GAP, width, box.width] : [y - GAP - height, y + beside.height + GAP, height, box.height];
    // After what it is about, in the direction people read; before it when there is no room after it.
    const sides = upright && box.rtl ? [before, after] : [after, before];
    const side = sides.find((at) => at >= 0 && at + long <= room) ?? Math.max(0, Math.min(sides[0]!, room - long));
    const across = Math.max(0, Math.min(x, box.width - width));
    panel.style.transform = upright ? `translate(${side}px, ${y}px)` : `translate(${across}px, ${side}px)`;
  });
  return (
    <div ref={ref} dir={box.rtl ? "rtl" : "ltr"} className="pointer-events-none absolute left-0 top-0 z-10 grid w-max max-w-full gap-1 corner-md border border-border bg-surface px-3 py-2 text-small shadow-overlay wrap-anywhere">
      <span className="role-strong">{title}</span>
      {rows.map((row, i) => (
        <span key={i} className={cn("flex items-center gap-1.5", row.colour === undefined && "border-t border-border pt-1")}>
          {row.colour === undefined ? <span className="size-4 shrink-0" /> : <Key colour={row.colour} line={row.line} />}
          <span className={cn("min-w-0 flex-1 pe-3", row.current ? "role-strong" : "role-subtle")}>{row.label}</span>
          <span className="role-strong tabular-nums">{row.number ?? MISSING}</span>
        </span>
      ))}
    </div>
  );
}
