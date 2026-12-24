import * as React from "react";
import { cn } from "../../lib/cn";

/**
 * Charts: a BURN-UP chart, a BAR chart (horizontal per week, vertical per cycle) and a DOT STRIP. Dependency-free SVG/HTML drawn only from the design tokens
 * (`--primary`, `--foreground`, `--foreground-2`, `--muted`, `--placeholder`, `--border`, `--surface`, `--surface-2`, `--danger`), so a brand and both themes re-skin them with nothing else to change: no colour
 * of their own, no monospace. A chart is a picture: its `label` says what it shows (role="img") and the screen states the same numbers in text, so nothing depends on colour or on seeing it.
 */

/** Round `max` up to a "nice" axis top (1, 2, 2.5, 3, 4, 5, 6, 8, 10 × a power of ten) so the grid lines land on whole numbers. Never below 1. */
export function niceMax(max: number): number {
  if (!(max > 0)) return 1;
  const pow = 10 ** Math.floor(Math.log10(max));
  const f = max / pow;
  const step = [1, 2, 2.5, 3, 4, 5, 6, 8, 10].find((c) => f <= c) ?? 10;
  return Math.max(1, step * pow);
}

export interface BurnupPoint {
  /** Horizontal position in days from any origin; only order and spacing are drawn. */
  x: number;
  y: number;
}
export interface BurnupChartProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** The stored start-of-day snapshots, oldest first. Drawn as HOLLOW points. */
  scope: readonly BurnupPoint[];
  done: readonly BurnupPoint[];
  /** The live point: the scope as its items are right now. Drawn FILLED with a halo, joined to the last snapshot by a DASHED segment, with a faint vertical line. Never a snapshot. */
  now: { x: number; scope: number; done: number };
  /** Where the scope ends (a cycle's last day, in the same x unit): the days after `now` are shaded. Omit for a rolling window. */
  end?: number | null;
  xTicks: readonly { x: number; label: string }[];
  formatY: (value: number) => string;
  /** What the chart shows, in words. */
  label: string;
  labels: {
    /** On the newest snapshot ("28 Nov, start of day · 38h"). */
    lastPoint?: string | null;
    /** On the live point ("Now · 14:32 · 44h"). */
    now: string;
    /** At the end of the scope line ("Scope 52h"). */
    scopeEnd: string;
    /** On the shaded band ("Rest of the cycle"). */
    rest?: string;
  };
  legend: { scope: string; done: string; stored: string; live: string };
  /** Drawn over the plot when there is no snapshot yet ("The line starts tomorrow"). */
  empty?: React.ReactNode;
  /** The axis counts whole things (items): the top is a multiple of four, so every grid line is a whole number. */
  integerAxis?: boolean;
}

/** The width the chart is drawn at, tracked so its text stays 11px at any card width (an SVG scaled to fit would scale its text with it). 760 until measured, and where there is no ResizeObserver. */
function useWidth(): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [w, setW] = React.useState(760);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const next = Math.round(el.getBoundingClientRect().width);
      if (next > 0) setW(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

export function BurnupChart({ scope, done, now, end, xTicks, formatY, label, labels, legend, empty, integerAxis, className, ...props }: BurnupChartProps) {
  const [box, W] = useWidth();
  const narrow = W < 520;
  const H = narrow ? 220 : 280;
  const PAD = { l: narrow ? 40 : 52, r: narrow ? 64 : 100, t: 28, b: 30 };
  const rawTop = niceMax(Math.max(0, now.scope, now.done, ...scope.map((p) => p.y), ...done.map((p) => p.y)));
  const top = integerAxis ? Math.max(4, Math.ceil(rawTop / 4) * 4) : rawTop;
  const stored = [...scope.map((p) => p.x), ...done.map((p) => p.x)];
  // with no snapshot yet there is only the live point: centre it rather than pin it to the axis
  const lone = stored.length === 0 && (end === null || end === undefined);
  const x0 = lone ? now.x - 1 : Math.min(now.x, ...stored, ...xTicks.map((t) => t.x));
  const x1raw = lone ? now.x + 1 : Math.max(now.x, end ?? now.x, ...xTicks.map((t) => t.x));
  const x1 = x1raw > x0 ? x1raw : x0 + 1;
  const innerW = W - PAD.l - PAD.r;
  const innerH = H - PAD.t - PAD.b;
  const px = (x: number) => PAD.l + ((x - x0) / (x1 - x0)) * innerW;
  const py = (y: number) => PAD.t + innerH - (Math.max(0, y) / top) * innerH;
  const base = py(0);
  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => f * top);
  const f1 = (n: number) => n.toFixed(1);

  // the scope as a step line: it holds its value until the next snapshot, then jumps
  const step = scope.map((p, i) => (i === 0 ? `M${f1(px(p.x))},${f1(py(p.y))}` : `H${f1(px(p.x))}V${f1(py(p.y))}`)).join("");
  const lastScope = scope[scope.length - 1];
  // no snapshot yet: the scope is a short dashed tick at now
  const scopeToNow = lastScope ? `H${f1(px(now.x))}V${f1(py(now.scope))}` : `M${f1(px(now.x) - 28)},${f1(py(now.scope))}H${f1(px(now.x) + 28)}`;
  const lastDone = done[done.length - 1];
  const doneLine = done.map((p, i) => `${i ? "L" : "M"}${f1(px(p.x))},${f1(py(p.y))}`).join(" ");
  const doneFill = done.length > 1 ? `${doneLine} L${f1(px(done[done.length - 1]!.x))},${f1(base)} L${f1(px(done[0]!.x))},${f1(base)} Z` : null;
  const restFrom = px(now.x);
  const showRest = end !== null && end !== undefined && end > now.x;
  const labelAnchorEnd = px(now.x) > W - PAD.r - 70;
  // A point in the left third of the plot has no room to the left of it: a label centred on it runs over the axis figures, so it starts at
  // the point and reads to the right. (The right edge is handled above, the other way round.)
  const labelAnchorStart = !labelAnchorEnd && px(now.x) < PAD.l + innerW / 3;

  return (
    <div className={cn("w-full", className)} {...props}>
      <div ref={box} className="relative w-full">
        <svg role="img" aria-label={label} width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block max-w-full overflow-visible" data-chart="burnup">
          {showRest ? (
            <g data-rest>
              <rect x={restFrom} y={PAD.t} width={px(end!) - restFrom} height={innerH} style={{ fill: "var(--surface-2)" }} />
              {labels.rest ? (
                <text x={(restFrom + px(end!)) / 2} y={base - 8} textAnchor="middle" fontSize={11} style={{ fill: "var(--muted)" }}>
                  {labels.rest}
                </text>
              ) : null}
            </g>
          ) : null}
          {grid.map((g) => (
            <g key={g}>
              <line x1={PAD.l} x2={W - PAD.r} y1={py(g)} y2={py(g)} style={{ stroke: g === 0 ? "var(--border-strong)" : "var(--border)" }} strokeWidth={1} />
              <text x={PAD.l - 8} y={py(g)} textAnchor="end" dominantBaseline="middle" fontSize={11} style={{ fill: "var(--muted)" }}>
                {formatY(g)}
              </text>
            </g>
          ))}
          {xTicks.map((t) => (
            <text key={t.x} x={px(t.x)} y={H - 8} textAnchor="middle" fontSize={11} style={{ fill: "var(--muted)" }}>
              {t.label}
            </text>
          ))}
          {/* now: a faint vertical line */}
          <line x1={px(now.x)} x2={px(now.x)} y1={PAD.t} y2={base} strokeWidth={1} style={{ stroke: "var(--primary)", opacity: 0.35 }} data-now-line />
          {/* scope: a dashed step line in the placeholder grey; past now it carries on, fainter, to the end */}
          <path d={`${step}${scopeToNow}`} fill="none" strokeWidth={2} strokeDasharray="5 4" style={{ stroke: "var(--placeholder)" }} data-line="scope" />
          {showRest ? <line x1={px(now.x)} x2={px(end!)} y1={py(now.scope)} y2={py(now.scope)} strokeWidth={2} strokeDasharray="5 4" style={{ stroke: "var(--placeholder)", opacity: 0.5 }} /> : null}
          {/* done: a solid accent line with a light accent fill below */}
          {doneFill ? <path d={doneFill} style={{ fill: "var(--primary)", opacity: 0.12 }} data-fill="done" /> : null}
          {done.length > 1 ? <path d={doneLine} fill="none" strokeWidth={2} strokeLinejoin="round" style={{ stroke: "var(--primary)" }} data-line="done" /> : null}
          {lastDone ? <line x1={px(lastDone.x)} y1={py(lastDone.y)} x2={px(now.x)} y2={py(now.done)} strokeWidth={2} strokeDasharray="4 3" style={{ stroke: "var(--primary)" }} data-segment="live" /> : null}
          {/* each snapshot: a HOLLOW accent point */}
          {done.map((p) => (
            <circle key={p.x} cx={px(p.x)} cy={py(p.y)} r={3.5} strokeWidth={2} data-point="stored" style={{ stroke: "var(--primary)", fill: "var(--surface)" }} />
          ))}
          {lastDone && labels.lastPoint ? (
            <text x={px(lastDone.x) + (labelAnchorEnd ? -6 : 6)} y={py(lastDone.y) + 22} textAnchor={labelAnchorEnd ? "end" : "start"} fontSize={11} style={{ fill: "var(--foreground-2)" }} data-label="last-point">
              {labels.lastPoint}
            </text>
          ) : null}
          {/* now: a FILLED accent point with a soft halo */}
          <circle cx={px(now.x)} cy={py(now.done)} r={10} style={{ fill: "var(--primary)", opacity: 0.2 }} data-halo />
          <circle cx={px(now.x)} cy={py(now.done)} r={5} data-point="live" style={{ fill: "var(--primary)" }} />
          <text x={px(now.x) + (labelAnchorStart ? 6 : 0)} y={Math.min(py(now.done), py(now.scope)) - 12} textAnchor={labelAnchorEnd ? "end" : labelAnchorStart ? "start" : "middle"} fontSize={11} fontWeight={600} style={{ fill: "var(--foreground)" }} data-label="now">
            {labels.now}
          </text>
          <text x={(showRest ? px(end!) : lastScope ? px(now.x) : px(now.x) + 28) + 6} y={py(now.scope)} dominantBaseline="middle" fontSize={11} style={{ fill: "var(--foreground-2)" }} data-label="scope-end">
            {labels.scopeEnd}
          </text>
        </svg>
        {empty ? <div className="pointer-events-none absolute inset-x-0 top-1/3 flex justify-center text-center text-sm text-foreground-2">{empty}</div> : null}
      </div>
      <ul className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted" aria-label="Legend">
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block w-4 border-t-2 border-dashed" style={{ borderColor: "var(--placeholder)" }} />
          {legend.scope}
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-0.5 w-4 rounded-full bg-primary" />
          {legend.done}
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full border-2 border-primary bg-surface" />
          {legend.stored}
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full bg-primary shadow-[0_0_0_3px_var(--ring)]" />
          {legend.live}
        </li>
      </ul>
    </div>
  );
}

export interface Bar {
  key: string;
  label: string;
  value: number;
  /** Text printed with the bar; defaults to nothing (the caller formats). */
  valueLabel: string;
  /** Not finished yet: drawn lighter. */
  muted?: boolean;
  title?: string;
}
export interface BarChartProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  bars: readonly Bar[];
  /** `horizontal`: a row per bar, labelled on the left (weeks). `vertical`: a column per bar (cycles). */
  orientation: "horizontal" | "vertical";
  /** What the chart shows, in words. */
  label: string;
  /** Plot height in px, vertical only. */
  height?: number;
}

export function BarChart({ bars, orientation, label, height = 120, className, ...props }: BarChartProps) {
  const top = niceMax(Math.max(0, ...bars.map((b) => b.value)));
  const share = (v: number) => Math.max(0, Math.min(1, v / top));
  if (orientation === "horizontal") {
    return (
      <div role="img" aria-label={label} data-chart="bar" data-orientation="horizontal" className={cn("flex w-full flex-col gap-1.5", className)} {...props}>
        {bars.map((b) => (
          <div key={b.key} className="grid grid-cols-[6.5rem_minmax(0,1fr)_auto] items-center gap-2" title={b.title}>
            <span className="truncate text-xs text-foreground-2">{b.label}</span>
            <div className="h-4 rounded-[3px] bg-surface-2">
              <div data-bar={b.key} data-muted={b.muted ? "true" : "false"} className="h-full rounded-[3px] bg-primary" style={{ width: `${share(b.value) * 100}%`, opacity: b.muted ? 0.4 : 1, minWidth: b.value > 0 ? 2 : 0 }} />
            </div>
            <span className="text-right text-xs tabular-nums text-foreground-2">{b.valueLabel}</span>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className={cn("w-full", className)} {...props}>
      <div role="img" aria-label={label} data-chart="bar" data-orientation="vertical" className="flex items-end gap-2 border-b border-border-strong" style={{ height }}>
        {bars.map((b) => (
          <div key={b.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end" title={b.title}>
            <span className="mb-0.5 text-xs tabular-nums text-foreground-2">{b.valueLabel}</span>
            <div
              data-bar={b.key}
              data-muted={b.muted ? "true" : "false"}
              className="w-full max-w-12 rounded-t-[3px] bg-primary"
              style={{ height: Math.round(share(b.value) * (height - 20)), minHeight: b.value > 0 ? 2 : 0, opacity: b.muted ? 0.4 : 1 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-2">
        {bars.map((b) => (
          <span key={b.key} className="min-w-0 flex-1 truncate text-center text-xs text-muted" title={b.label}>
            {b.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export interface Dot {
  key: string;
  value: number;
  /** An outlier is drawn in the danger token. */
  outlier?: boolean;
  title?: string;
}
export interface DotStripProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  dots: readonly Dot[];
  /** The axis runs 0 to `max` in the same unit as the dots; the caller picks it so two strips can share one axis. */
  max: number;
  /** The median as a dark tick; null when there is none to state. */
  median: number | null;
  ticks: readonly { value: number; label: string }[];
  label: string;
}

/** One strip of dots, one per item, on a 0 to `max` axis with the median as a dark tick. Dots that would sit on each other are staggered over three rows. */
export function DotStrip({ dots, max, median, ticks, label, className, ...props }: DotStripProps) {
  const left = (v: number) => `${Math.max(0, Math.min(1, max > 0 ? v / max : 0)) * 100}%`;
  return (
    <div className={cn("w-full", className)} {...props}>
      <div role="img" aria-label={label} data-chart="dots" className="relative h-10 border-b border-border-strong">
        {median !== null ? <span data-median className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-foreground" style={{ left: left(median) }} /> : null}
        {dots.map((d, i) => (
          <span
            key={d.key}
            data-dot={d.key}
            data-outlier={d.outlier ? "true" : "false"}
            title={d.title}
            className={cn("absolute h-2.5 w-2.5 -translate-x-1/2 rounded-full", d.outlier ? "bg-danger" : "bg-primary")}
            style={{ left: left(d.value), top: 4 + (i % 3) * 11, opacity: d.outlier ? 1 : 0.75 }}
          />
        ))}
      </div>
      <div className="relative mt-1 h-4">
        {ticks.map((t) => (
          <span key={t.value} className="absolute -translate-x-1/2 text-xs tabular-nums text-muted" style={{ left: left(t.value) }}>
            {t.label}
          </span>
        ))}
      </div>
    </div>
  );
}
