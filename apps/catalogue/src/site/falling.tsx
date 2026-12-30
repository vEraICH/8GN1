// The icon's five parts travel down the first page with the reader. At each section they regroup into a
// figure of what the section is about, and at the end they land as the icon in the footer.
// They never share a place with words. A figure stands in a place kept for it, and scrolls with the page. Between two
// figures the parts travel in the page's margin, and change sides only in the empty stretch where two sections meet.
// Where the page has no margin to travel in, as on a phone, a figure goes and comes in its own place.
// Decoration only: hidden from screen readers. The figures stand still for a visitor who asked for less motion.
import * as React from "react";
import { still } from "./motion";

/** One part of the icon: its centre, width, height, corner and turn, in the icon's own 96 units, from its middle. */
type Part = readonly [x: number, y: number, width: number, height: number, corner: number, turn?: number];
/** The head, the body, the brush, the arm and the dot, in this order. */
type Figure = readonly [Part, Part, Part, Part, Part];

/** The icon itself. The same shapes as assets/brand/mark.svg: change both together. */
const ICON: Figure = [[-6, -16.5, 23, 22, 10], [-6, 17, 40, 32, 15], [24, 1, 6, 32, 3], [19.5, 12, 19, 10, 5], [24, -26, 15, 15, 7.5]];

const FIGURES = {
  hero: ICON,
  /** A page of rules. */
  agents: [[-30, -28, 11, 11, 5.5], [9, -28, 52, 14, 7], [0, -4, 9, 74, 4.5, 90], [-9, 16, 56, 9, 4.5], [30, 16, 12, 12, 6]],
  /** A tick in a circle. */
  checker: [[0, 0, 78, 78, 39], [0, 56, 40, 7, 3.5], [11.5, -1.5, 9, 46, 4.5, 45], [-12.5, 5.5, 28, 9, 4.5, 45], [40, -40, 16, 16, 8]],
  /** Tiles. */
  samples: [[-24, -24, 33, 33, 10], [24, -24, 40, 40, 12], [24, 24, 40, 40, 12], [-24, 24, 40, 40, 12], [0, 0, 15, 15, 7.5]],
  /** The five brand colours to try, in their order, the dot first. */
  theme: [[-28, 0, 15, 15, 7.5], [0, 0, 22, 22, 11], [28, 0, 22, 22, 11], [56, 0, 22, 22, 11], [-56, 0, 22, 22, 11]],
  /** Three steps up. */
  start: [[-30, 2, 11, 11, 5.5], [-30, 26, 22, 18, 6], [30, 8, 22, 54, 6], [0, 17, 22, 36, 6], [30, -34, 16, 16, 8]],
  /** Parts of one set, around a centre. */
  components: [[0, -36, 15, 15, 6], [34, -11, 22, 22, 7, 72], [21, 29, 22, 22, 7, 144], [-21, 29, 22, 22, 7, 216], [-34, -11, 22, 22, 11, 288]],
} satisfies Record<string, Figure>;

/** A string of beads, as the parts travel. */
const BEADS: Figure = [[0, -34, 7, 7, 3.5], [3, -15, 12, 12, 6], [-3, 2, 10, 10, 5], [2, 17, 8, 8, 4], [0, 35, 14, 14, 7]];
/** How much of the page's margin the beads need, in pixels. */
const MARGIN = 44;

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The box a figure fills, turned parts and the head's thick line included. */
function boxOf(figure: Figure): Box {
  const sides = figure.map(([x, y, width, height, , turn = 0], i) => {
    const line = i === 0 ? 7 : 0;
    const angle = (turn * Math.PI) / 180;
    const across = (Math.abs(Math.cos(angle)) * (width + line) + Math.abs(Math.sin(angle)) * (height + line)) / 2;
    const down = (Math.abs(Math.sin(angle)) * (width + line) + Math.abs(Math.cos(angle)) * (height + line)) / 2;
    return [x - across, y - down, x + across, y + down] as const;
  });
  const [left, top] = [Math.min(...sides.map((s) => s[0])), Math.min(...sides.map((s) => s[1]))];
  return { x: left, y: top, width: Math.max(...sides.map((s) => s[2])) - left, height: Math.max(...sides.map((s) => s[3])) - top };
}

type Name = keyof typeof FIGURES;

const at = (n: number) => +n.toFixed(2);

function Shapes({ figure }: { figure?: Figure }) {
  const shape = (i: number) => {
    const p = figure?.[i];
    return p ? { transform: `translate(${p[0]} ${p[1]}) rotate(${p[5] ?? 0})`, x: -p[2] / 2, y: -p[3] / 2, width: p[2], height: p[3], rx: p[4] } : {};
  };
  return (
    <>
      <g className="parts">
        <rect className="head" {...shape(0)} />
        <rect {...shape(1)} />
        <rect {...shape(2)} />
        <rect {...shape(3)} />
      </g>
      <rect className="dot" {...shape(4)} />
    </>
  );
}

/** The place of a section's figure, with the figure in it. It is what shows on paper, without the script and for a
    visitor who asked for less motion. While the parts travel, they stand in for it. Where it stands is in site.css. */
export function FallsHere({ name }: { name: Name }) {
  const box = boxOf(FIGURES[name]);
  return (
    <svg className={`x-falls x-falls-${name}`} data-falls={name} viewBox={`${at(box.x)} ${at(box.y)} ${at(box.width)} ${at(box.height)}`} aria-hidden="true">
      <Shapes figure={FIGURES[name]} />
    </svg>
  );
}

const between = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
const soft = (t: number) => t * t * (3 - 2 * t);

/** A figure's place, measured on the page. */
export interface Stop {
  figure: Figure;
  /** The middle of the figure's own 96 units on the page, and its size there. */
  x: number;
  y: number;
  size: number;
  /** Where the page's middle is when the reader has this figure before them. */
  seen: number;
  /** The margin it comes from and goes to: -1 left, 1 right. */
  side: -1 | 1;
  /** Where its section begins. */
  top: number;
}

export interface Pose {
  parts: number[][];
  x: number;
  /** On the page, not on the screen. */
  y: number;
  size: number;
  /** 0 on the page, 1 landed in the footer. */
  land: number;
}

/** The pose for a reader whose screen, `high` pixels high, has its middle at `middle` on the page. */
export function poseAt(stops: Stop[], middle: number, high: number, wide: number, margin: number): Pose {
  // The two stops around the reader, and how far into the way between them the reader is.
  let i = 0;
  while (i < stops.length - 2 && middle >= stops[i + 1]!.seen) i++;
  const [a, b] = [stops[i]!, stops[i + 1]!];
  const way = Math.max(1, b.seen - a.seen);
  const gone = Math.min(0.44 * high, way / 2);
  // 0 in its place, 1 in the margin.
  const [left, right] = [a, b].map((s) => soft(clamp((Math.abs(middle - s.seen) / gone - 0.62) / 0.38, 0, 1)));
  const nearB = middle - a.seen > way / 2;
  const [stop, out] = nearB ? [b, right!] : [a, left!];
  const land = i + 1 === stops.length - 1 && nearB ? 1 - out : 0;
  const travels = margin >= MARGIN;
  const parts = stop.figure.map((p, j) => {
    const q = BEADS[j]!;
    if (!travels) return [p[0] * (1 - 0.4 * out), p[1] * (1 - 0.4 * out), p[2], p[3], p[4], (p[5] ?? 0) + out * (j % 2 ? 40 : -40)];
    return [between(p[0], q[0], out), between(p[1], q[1], out), between(p[2], q[2], out), between(p[3], q[3], out), between(p[4], q[4], out), between(p[5] ?? 0, 0, out)];
  });
  if (!travels) return { parts, x: stop.x, y: stop.y, size: stop.size * (1 - out), land };

  // In the margin the beads fall from the top of the screen to its foot, from the height at which the one figure left
  // to the height at which the next will be.
  const inWay = clamp((middle - a.seen - gone) / Math.max(1, way - 2 * gone), 0, 1);
  const y = out < 1 ? stop.y : between(a.y, b.y, inWay);
  const edge = (side: number) => (side < 0 ? margin / 2 : wide - margin / 2);
  // The sides change where the next section begins: the stretch around it is empty from edge to edge.
  const cross = a.side === b.side ? 0 : soft(clamp((y - (b.top - 100)) / 130, 0, 1));
  const lane = between(edge(a.side), edge(b.side), cross);
  return { parts, x: between(stop.x, out < 1 ? edge(stop.side) : lane, out), y, size: between(stop.size, Math.min(1, margin / 60), out), land };
}

export function Falling() {
  const [on, setOn] = React.useState(false);
  const svg = React.useRef<SVGSVGElement>(null);
  React.useEffect(() => setOn(!still()), []);
  React.useEffect(() => {
    const el = svg.current;
    const slot = document.querySelector<SVGElement>(".x-foot .x-mark-icon");
    const main = el?.closest("main");
    if (!on || !el || !slot || !main) return;
    const places = [...main.querySelectorAll<SVGElement>("[data-falls]")];
    if (!places.length) return;
    const group = el.firstElementChild as SVGGElement;
    const shapes = [...group.querySelectorAll("rect")];
    let stops: Stop[] = [];
    let [wide, high, margin] = [0, 0, 0];
    const measure = () => {
      wide = document.documentElement.clientWidth;
      high = innerHeight;
      const words = main.querySelector(".x-band > .x-wrap");
      const room = words ? words.getBoundingClientRect().left + parseFloat(getComputedStyle(words).paddingLeft) : 0;
      margin = Math.max(0, room);
      const [first, last] = [high / 2, document.documentElement.scrollHeight - high / 2];
      stops = [...places, slot].map((place) => {
        const box = place.getBoundingClientRect();
        const figure = place === slot ? ICON : FIGURES[place.dataset.falls as Name];
        // The footer's icon is drawn in the whole of its 96 units, a figure in the box it fills.
        const own = place === slot ? { x: -48, y: -48, width: 96, height: 96 } : boxOf(figure);
        const size = box.height / own.height;
        const y = box.top + scrollY;
        return {
          figure,
          size,
          x: box.left - own.x * size,
          y: y - own.y * size,
          seen: clamp(y + box.height / 2, first, Math.max(first, last)),
          side: box.left + box.width / 2 < wide / 2 && place !== places[0] ? -1 : 1,
          top: (place.closest("section, footer")?.getBoundingClientRect().top ?? 0) + scrollY,
        };
      });
    };
    let middle: number | undefined;
    let frame = 0;
    const draw = () => {
      const goal = scrollY + high / 2;
      // It follows the reader with a short delay, so it glides also when the wheel moves in jumps.
      middle = middle === undefined || Math.abs(goal - middle) < 0.4 ? goal : between(middle, goal, 0.16);
      const now = poseAt(stops, middle, high, wide, margin);
      group.setAttribute("transform", `translate(${now.x.toFixed(1)} ${(now.y - scrollY).toFixed(1)}) scale(${now.size.toFixed(4)})`);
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
      const landed = now.land > 0.985;
      slot.style.opacity = landed ? "1" : "0";
      el.style.opacity = landed ? "0" : "1";
      frame = middle === goal ? 0 : requestAnimationFrame(draw);
    };
    const wake = () => {
      frame ||= requestAnimationFrame(draw);
    };
    const again = () => (measure(), wake());
    again();
    main.dataset.falling = "";
    addEventListener("scroll", wake, { passive: true });
    addEventListener("resize", again);
    // The page grows when its samples are drawn, which moves every section.
    const grown = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(again);
    grown?.observe(document.body);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", wake);
      removeEventListener("resize", again);
      grown?.disconnect();
      delete main.dataset.falling;
      slot.style.opacity = "";
    };
  }, [on]);
  if (!on) return null;
  return (
    <svg className="x-fall" ref={svg} aria-hidden="true">
      <g>
        <Shapes />
      </g>
    </svg>
  );
}
