// The icon's five parts travel down the first page with the reader. At each section they regroup into a
// figure of what the section is about, and at the end they land as the icon in the footer.
// Decoration only: hidden from screen readers, and not drawn for a visitor who asked for less motion.
import * as React from "react";
import { still } from "./motion";

/** One part of the icon: its centre, width, height, corner and turn, in the icon's own 96 units, from its middle. */
type Part = readonly [x: number, y: number, width: number, height: number, corner: number, turn?: number];
/** The head, the body, the brush, the arm and the dot, in this order. */
type Figure = readonly [Part, Part, Part, Part, Part];

/** The icon itself. The same shapes as assets/brand/mark.svg: change both together. */
const ICON: Figure = [[-6, -16.5, 23, 22, 10], [-6, 17, 40, 32, 15], [24, 1, 6, 32, 3], [19.5, 12, 19, 10, 5], [24, -26, 15, 15, 7.5]];
/** A page of rules. */
const RULES: Figure = [[-30, -28, 11, 11, 5.5], [9, -28, 52, 14, 7], [0, -4, 9, 74, 4.5, 90], [-9, 16, 56, 9, 4.5], [30, 16, 12, 12, 6]];
/** A tick in a circle. */
const TICK: Figure = [[0, 0, 78, 78, 39], [0, 56, 40, 7, 3.5], [11.5, -1.5, 9, 46, 4.5, 45], [-12.5, 5.5, 28, 9, 4.5, 45], [40, -40, 16, 16, 8]];
/** Tiles. */
const TILES: Figure = [[-24, -24, 33, 33, 10], [24, -24, 40, 40, 12], [24, 24, 40, 40, 12], [-24, 24, 40, 40, 12], [0, 0, 15, 15, 7.5]];
/** The five brand colours to try, in their order, the dot first. */
const COLOURS: Figure = [[-28, 0, 15, 15, 7.5], [0, 0, 22, 22, 11], [28, 0, 22, 22, 11], [56, 0, 22, 22, 11], [-56, 0, 22, 22, 11]];
/** Three steps up. */
const STEPS: Figure = [[-30, 2, 11, 11, 5.5], [-30, 26, 22, 18, 6], [30, 8, 22, 54, 6], [0, 17, 22, 36, 6], [30, -34, 16, 16, 8]];
/** Parts of one set, around a centre. */
const SET: Figure = [[0, -36, 15, 15, 6], [34, -11, 22, 22, 7, 72], [21, 29, 22, 22, 7, 144], [-21, 29, 22, 22, 7, 216], [-34, -11, 22, 22, 11, 288]];

/** Where each figure stands: the section, the figure, its place as a share of the screen, and its size. */
const STOPS: { at: string; figure: Figure; x: number; y: number; size: number }[] = [
  { at: "hero", figure: ICON, x: 0.87, y: 0.32, size: 3.3 },
  { at: "agents", figure: RULES, x: 0.2, y: 0.8, size: 2.8 },
  { at: "checker", figure: TICK, x: 0.82, y: 0.8, size: 2.5 },
  { at: "samples", figure: TILES, x: 0.86, y: 0.26, size: 2.9 },
  { at: "theme", figure: COLOURS, x: 0.22, y: 0.84, size: 2.8 },
  { at: "start", figure: STEPS, x: 0.84, y: 0.26, size: 2.9 },
  { at: "components", figure: SET, x: 0.86, y: 0.4, size: 2.9 },
];

const between = (a: number, b: number, t: number) => a + (b - a) * t;

interface Pose {
  parts: number[][];
  x: number;
  y: number;
  size: number;
  /** 0 on the page, 1 landed in the footer. */
  land: number;
}

/** The figure for the place the page is scrolled to. */
function poseAt(sections: HTMLElement[], slot: Element): Pose {
  const wide = innerWidth;
  const high = innerHeight;
  const middle = scrollY + high / 2;
  const end = document.documentElement.scrollHeight - high / 2 - 2;
  // A stop is a section's middle. The first is the top of the page, and the last is its end, where the footer is.
  const stops = [...sections.map((s, i) => (i === 0 ? high / 2 : s.getBoundingClientRect().top + scrollY + s.offsetHeight / 2)), end];
  let i = 0;
  while (i < stops.length - 2 && middle >= stops[i + 1]!) i++;
  // It rests around each stop and moves in the stretch between two of them.
  const raw = (middle - stops[i]!) / (stops[i + 1]! - stops[i]! || 1);
  const part = Math.min(1, Math.max(0, (raw - 0.2) / 0.6));
  const t = part * part * (3 - 2 * part);
  const shrink = Math.max(0.55, Math.min(1, wide / 1100));
  const place = (n: number) => {
    const stop = STOPS[n];
    if (stop) return wide < 760 ? { x: stop.x < 0.5 ? 0.06 * wide : 0.94 * wide, y: stop.y * high, size: stop.size * 0.42 } : { x: stop.x * wide, y: stop.y * high, size: stop.size * shrink };
    const box = slot.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2, size: box.width / 96 };
  };
  const from = place(i);
  const to = place(i + 1);
  const a = STOPS[i]!.figure;
  const b = STOPS[i + 1]?.figure ?? ICON;
  // On the way the parts come apart a little, and close up again as they arrive.
  const apart = Math.sin(t * Math.PI);
  const parts = a.map((p, j) => {
    const q = b[j]!;
    const x = between(p[0], q[0], t);
    const y = between(p[1], q[1], t);
    const far = Math.hypot(x, y) || 1;
    const push = apart * (18 + (j % 3) * 9);
    return [x + (x / far) * push, y + (y / far) * push, between(p[2], q[2], t), between(p[3], q[3], t), between(p[4], q[4], t), between(p[5] ?? 0, q[5] ?? 0, t) + apart * (j % 2 ? 50 : -50)];
  });
  return { parts, x: between(from.x, to.x, t), y: between(from.y, to.y, t), size: between(from.size, to.size, t), land: i + 1 === STOPS.length ? t : 0 };
}

export function Falling() {
  const [on, setOn] = React.useState(false);
  const svg = React.useRef<SVGSVGElement>(null);
  React.useEffect(() => setOn(!still()), []);
  React.useEffect(() => {
    const el = svg.current;
    const slot = document.querySelector<SVGElement>(".x-foot .x-mark-icon");
    const sections = STOPS.map((s) => document.querySelector<HTMLElement>(`[data-fall="${s.at}"]`)).filter((s) => s !== null);
    if (!on || !el || !slot || sections.length !== STOPS.length) return;
    const group = el.firstElementChild as SVGGElement;
    const shapes = [...group.querySelectorAll("rect")];
    let now: Pose | undefined;
    let frame = 0;
    const draw = () => {
      const goal = poseAt(sections, slot);
      // It follows the page with a short delay, so it glides also when the wheel moves in jumps.
      const k = now ? 0.14 : 1;
      const was = now ?? goal;
      now = {
        parts: was.parts.map((p, j) => p.map((v, n) => between(v, goal.parts[j]![n]!, k))),
        x: between(was.x, goal.x, k),
        y: between(was.y, goal.y, k),
        size: between(was.size, goal.size, k),
        land: between(was.land, goal.land, k),
      };
      group.setAttribute("transform", `translate(${now.x.toFixed(1)} ${now.y.toFixed(1)}) scale(${now.size.toFixed(4)})`);
      now.parts.forEach(([x, y, width, height, corner, turn], j) => {
        const shape = shapes[j]!;
        shape.setAttribute("transform", `translate(${x!.toFixed(2)} ${y!.toFixed(2)}) rotate(${turn!.toFixed(1)})`);
        shape.setAttribute("x", (-width! / 2).toFixed(2));
        shape.setAttribute("y", (-height! / 2).toFixed(2));
        shape.setAttribute("width", width!.toFixed(2));
        shape.setAttribute("height", height!.toFixed(2));
        shape.setAttribute("rx", corner!.toFixed(2));
      });
      el.style.setProperty("--x-land", now.land.toFixed(3));
      const landed = now.land > 0.985 && goal.land === 1;
      slot.style.opacity = landed ? "1" : "0";
      el.style.opacity = landed ? "0" : "1";
      const left = Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) + Math.abs(goal.size - now.size) * 50 + goal.parts.reduce((sum, p, j) => sum + p.reduce((s, v, n) => s + Math.abs(v - now!.parts[j]![n]!), 0), 0);
      frame = left > 0.4 ? requestAnimationFrame(draw) : 0;
    };
    const wake = () => {
      frame ||= requestAnimationFrame(draw);
    };
    wake();
    addEventListener("scroll", wake, { passive: true });
    addEventListener("resize", wake);
    // The page grows when its samples are drawn, which moves every section.
    const grown = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(wake);
    grown?.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", wake);
      removeEventListener("resize", wake);
      grown?.disconnect();
      slot.style.opacity = "";
    };
  }, [on]);
  if (!on) return null;
  return (
    <svg className="x-fall" ref={svg} aria-hidden="true">
      <g>
        <g className="parts">
          <rect className="head" />
          <rect />
          <rect />
          <rect />
        </g>
        <rect className="dot" />
      </g>
    </svg>
  );
}
