// The first figure of the design harness page: an agent harness and a design harness, box beside box, across
// the page. It plays when it is scrolled to, and can be paused and stepped through.
// At rest, and for a visitor who asked for less motion, it is the finished comparison.
import * as React from "react";
import { Button } from "../ui";
import { type Box, END, type Lane, type LaneNow, TELLS, mix, now, out, round, seg, stepAt } from "./harness-scene";
import { HARNESSES, IN_SHORT, PAIRS, SHARED, STEPS } from "./harness-text";
import { useSeen } from "./motion";

/** The drawing's colours, one set for each theme, in site.css. */
const PAINT = {
  box: "var(--x-h-box)", edge: "var(--x-h-edge)", word: "var(--x-h-word)", text: "var(--foreground)", quiet: "var(--foreground-2)", line: "var(--x-h-line)",
  paper: "var(--surface)", ink: "var(--foreground)", soft: "var(--border-strong)", on: "var(--x-h-on)", good: "var(--x-h-good)", wrong: "var(--x-h-wrong)",
  ours: ["var(--x-h-agent)", "var(--x-h-design)"], deep: ["var(--x-h-agent-deep)", "var(--x-h-design-deep)"], tints: ["var(--x-h-design-deep)", "var(--success-bg)", "var(--warning-bg)"],
};

const SPOKEN =
  "Two loops with the same four boxes. An agent harness stands between a model and its tools: it gives the model instructions, runs the tools the model asks for, sends the results back, and stops when the work is done. A design harness stands between an agent and a design system: its guides tell the agent what each part is for, its checks catch a mistake the moment it is made, its proofs show that a fresh agent succeeds, and its living examples show the result. What comes out is a screen that is right. The agent in the second loop is the whole of the first one, a model in its harness.";

interface Place {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** Across on a wide page, down on a phone. The loop runs along `down ? y : x`. */
interface Plan {
  down: boolean;
  width: number;
  height: number;
  place: (lane: Lane, box: Box) => Place;
  type: { name: number; note: number; word: number; says: number };
}
const WIDE: Plan = {
  down: false,
  width: 1400,
  height: 790,
  place: (lane, box) => ({ x: [128, 520, 912, 1252][box]!, y: lane ? 578 : 190, w: [206, 296, 206, 236][box]!, h: [150, 200, 150, 176][box]! }),
  type: { name: 25, note: 16, word: 15.5, says: 17 },
};
const TALL: Plan = {
  down: true,
  width: 760,
  height: 1250,
  place: (lane, box) => ({ x: lane ? 566 : 194, y: [106, 442, 764, 1052][box]!, w: 340, h: [180, 290, 170, 230][box]! }),
  type: { name: 34, note: 25, word: 25, says: 27 },
};

/** A message on its way from one box to the next. It passes behind the boxes. */
function Travels({ plan, lane, state }: { plan: Plan; lane: Lane; state: LaneNow }) {
  const colour = PAINT.ours[lane]!;
  return state.travels.map((l) => {
    const a = plan.place(lane, l.from);
    const b = plan.place(lane, l.to);
    const way = l.to > l.from ? 1 : -1;
    // It hurries out, slows down where it can be read, and hurries in.
    const k = 0.5 + 0.5 * Math.sign(l.k - 0.5) * Math.abs(2 * l.k - 1) ** 2.2;
    const wide = l.says.length * plan.type.says * 0.55 + plan.type.says * 1.5;
    const high = plan.type.says * 1.9;
    const reach = plan.down ? high / 2 : wide / 2;
    const [start, end] = plan.down ? [a.y + way * (a.h / 2 - reach), b.y - way * (b.h / 2 - reach)] : [a.x + way * (a.w / 2 - reach), b.x - way * (b.w / 2 - reach)];
    const along = mix(start, end, k);
    const wrong = l.says === "2 fail" || l.says === "wrong colour";
    const good = l.says === "all pass" || l.says === "passes";
    const fill = wrong ? PAINT.wrong : good ? PAINT.good : colour;
    return (
      <g key={`${l.from}${l.to}`} transform={plan.down ? `translate(${a.x} ${round(along)})` : `translate(${round(along)} ${a.y})`}>
        <rect x={round(-wide / 2 - 7)} y={round(-high / 2 - 7)} width={round(wide + 14)} height={round(high + 14)} rx={round(high / 2 + 7)} fill={fill} opacity="0.22" />
        <rect x={round(-wide / 2)} y={round(-high / 2)} width={round(wide)} height={round(high)} rx={round(high / 2)} fill={fill} />
        <text textAnchor="middle" y={round(plan.type.says * 0.35)} fontSize={plan.type.says} fontWeight="600" fill={PAINT.on}>
          {l.says}
        </text>
      </g>
    );
  });
}

/** The two tracks between neighbouring boxes, there and back. */
function Tracks({ plan, lane, state }: { plan: Plan; lane: Lane; state: LaneNow }) {
  return ([0, 1, 2] as const).map((i) => {
    const a = plan.place(lane, i);
    const b = plan.place(lane, (i + 1) as Box);
    const shown = Math.min(state.shown[i]!, state.shown[i + 1]!);
    const from = plan.down ? a.y + a.h / 2 : a.x + a.w / 2;
    const to = plan.down ? b.y - b.h / 2 : b.x - b.w / 2;
    return ([1, -1] as const).map((way) => {
      if (i === 2 && way < 0) return null;
      const lit = state.travels.some((l) => (way > 0 ? l.from === i && l.to === i + 1 : l.from === i + 1 && l.to === i));
      const side = i === 2 ? 0 : way * (plan.down ? 60 : 26) * (plan.down ? 1 : -1);
      const [s, e] = way > 0 ? [from + 10, to - 12] : [to - 10, from + 12];
      const head = 9;
      const path = plan.down
        ? `M${a.x + side} ${s} V${e} m${-head} ${-way * head} l${head} ${way * head} l${head} ${-way * head}`
        : `M${s} ${a.y + side} H${e} m${-way * head} ${-head} l${way * head} ${head} l${-way * head} ${head}`;
      return <path key={`${i}${way}`} d={path} fill="none" stroke={lit ? PAINT.ours[lane] : PAINT.line} strokeWidth={lit ? 3 : 2} strokeLinecap="round" strokeLinejoin="round" opacity={round(shown)} />;
    });
  });
}

/** Three boxes in a row: the agent harness, drawn small. Folded, the outer two are inside the middle one. */
function Small({ thin, solid, folds }: { thin: number; solid: number; folds: number }) {
  const aside = mix(39, 0, folds);
  return (
    <g fill="none" stroke={PAINT.ours[0]} strokeWidth={round(thin)}>
      {folds < 1 ? (
        <g opacity={round(1 - folds ** 3)}>
          {aside > 25 ? <path d={`M${round(10 - aside)} 0 H-15 M15 0 H${round(aside - 10)}`} /> : null}
          <rect x={round(-aside - 10)} y="-9" width="20" height="18" rx="4" fill={PAINT.paper} fillOpacity={round(folds)} />
          <rect x={round(aside - 10)} y="-9" width="20" height="18" rx="4" fill={PAINT.paper} fillOpacity={round(folds)} />
        </g>
      ) : null}
      <rect x="-15" y="-13" width="30" height="26" rx="5" fill={PAINT.paper} fillOpacity={round(folds)} />
      <rect x="-15" y="-13" width="30" height="26" rx="5" fill={PAINT.deep[0]} fillOpacity={round(solid)} />
    </g>
  );
}

/** What stands above the name of a box. */
function Sign({ lane, box, state }: { lane: Lane; box: Box; state: LaneNow }) {
  if (box === 0 && lane === 0) {
    const beat = 1 + 0.12 * state.boxes[0]!;
    return (
      <g>
        <circle r={round(23 * beat)} fill={PAINT.ours[0]} opacity="0.25" />
        <circle r="13" fill={PAINT.ours[0]} />
      </g>
    );
  }
  if (box !== 2) return null;
  if (lane === 0)
    return (
      <g fill="none" stroke={PAINT.ours[0]} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M-50 -14 h15 l8 8 v20 h-23 z M-35 -14 v8 h8" />
        <path d="M-12 -11 l9 9 l-9 9 M2 9 h11" />
        <circle cx="39" r="14" />
        <path d="M25 0 h28 M39 -14 c-8 9 -8 19 0 28 c8 -9 8 -19 0 -28" />
      </g>
    );
  return (
    <g>
      <rect x="-54" y="-9" width="34" height="18" rx="6" fill={PAINT.ours[1]} />
      <rect x="-12" y="-14" width="30" height="28" rx="5" fill="none" stroke={PAINT.ours[1]} strokeWidth="2.4" />
      <path d="M-12 -4 h30 M-12 5 h30" stroke={PAINT.ours[1]} strokeWidth="2.4" />
      <path d="M29 13 v-11 M39 13 v-25 M49 13 v-17" stroke={PAINT.ours[1]} strokeWidth="6" strokeLinecap="round" />
    </g>
  );
}

/** The last box: a log that ends well, or a screen that is built, checked and corrected. 236 by 176. */
function Outcome({ lane, state }: { lane: Lane; state: LaneNow }) {
  const beat = state.beat;
  if (lane === 0) {
    const lines = [
      { says: "run tests", from: 1.6, fill: PAINT.quiet },
      { says: "2 fail", from: 2.1, fill: PAINT.wrong },
      { says: "fix it", from: 3.4, fill: PAINT.quiet },
      { says: "all pass", from: 3.85, fill: PAINT.good },
    ];
    return (
      <g className="x-scene-log" fontSize="17">
        {lines.map((l, i) => (
          <text key={l.says} x="-96" y={-44 + i * 33} fill={l.fill} opacity={round(seg(beat, l.from, l.from + 0.1))}>
            {`> ${l.says}`}
          </text>
        ))}
      </g>
    );
  }
  // The parts come from the design system, one after another, and the button is in a colour that is not ours.
  const parts = [
    [-104, -74, 14, 14, 4, PAINT.ours[1]!], [-84, -71, 30, 8, 4, PAINT.ink], [-104, -46, 44, 9, 4, PAINT.soft], [-104, -28, 36, 9, 4, PAINT.soft], [-104, -10, 40, 9, 4, PAINT.soft],
    [-40, -73, 62, 12, 6, PAINT.ink], [-40, -44, 42, 34, 6, PAINT.tints[0]!], [10, -44, 42, 34, 6, PAINT.tints[1]!], [60, -44, 42, 34, 6, PAINT.tints[2]!],
    [-40, 2, 142, 9, 4, PAINT.soft], [-40, 22, 142, 9, 4, PAINT.soft], [-40, 42, 142, 9, 4, PAINT.soft], [-40, 62, 100, 9, 4, PAINT.soft],
    [56, -76, 46, 18, 6, ""],
  ] as const;
  const scan = seg(beat, 2.02, 2.5);
  const found = seg(beat, 2.38, 2.44) * (1 - seg(beat, 3.8, 3.9));
  return (
    <g>
      <rect x="-118" y="-88" width="236" height="176" rx="14" fill={PAINT.paper} stroke={PAINT.edge} strokeWidth="1.5" opacity={round(0.12 + 0.88 * seg(beat, 1.5, 1.7))} />
      {parts.map(([x, y, w, h, r, fill], i) => {
        const k = out(seg(beat, 1.58 + i * 0.018, 1.76 + i * 0.018));
        const colour = fill || (beat < 3.85 ? PAINT.wrong : PAINT.ours[1]!);
        return k > 0 ? <rect key={i} x={round(mix(-330, x, k))} y={round(mix(-6, y, k))} width={w} height={h} rx={r} fill={colour} opacity={round(Math.min(1, k * 1.5))} /> : null;
      })}
      {scan > 0 && scan < 1 ? <rect x={round(-118 + scan * 226)} y="-88" width="10" height="176" fill={PAINT.ours[1]} opacity="0.75" /> : null}
      {found > 0 ? <rect x={round(51 - 8 * (1 - found))} y={round(-81 - 8 * (1 - found))} width={round(56 + 16 * (1 - found))} height={round(28 + 16 * (1 - found))} rx="9" fill="none" stroke={PAINT.wrong} strokeWidth="3.5" opacity={round(found)} /> : null}
    </g>
  );
}

function OneBox({ plan, lane, box, state }: { plan: Plan; lane: Lane; box: Box; state: LaneNow }) {
  const { x, y, w, h } = plan.place(lane, box);
  const { type } = plan;
  const shown = state.shown[box]!;
  // A box grows out of the one before it.
  const before = box ? plan.place(lane, (box - 1) as Box) : { x, y };
  const grown = { x: mix(before.x, x, shown), y: mix(before.y, y, shown) };
  const lit = state.boxes[box]!;
  const harness = box === 1;
  const colour = PAINT.ours[lane]!;
  const across = plan.down ? 1 : 2;
  const wordW = (w - 28 - (across - 1) * 8) / across;
  const wordH = plan.down ? 44 : 56;
  const { boxes, notes, words } = HARNESSES[lane];
  const name = boxes[box];
  const done = box === 3 ? seg(state.beat, 3.88, 4) : 0;
  return (
    <g transform={`translate(${round(grown.x)} ${round(grown.y)}) scale(${round(0.4 + 0.6 * shown)})`} opacity={round(Math.min(1, shown * 1.6))}>
      {lit > 0 ? <rect x={-w / 2 - 8} y={-h / 2 - 8} width={w + 16} height={h + 16} rx="26" fill={colour} opacity={round(lit * 0.28)} /> : null}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="18" fill={PAINT.box} stroke={harness || lit > 0.5 ? colour : PAINT.edge} strokeWidth={harness ? 4 : 2.5} />
      {box === 3 ? (
        <>
          <g transform={`scale(${plan.down ? 1.24 : 0.97})`}>
            <Outcome lane={lane} state={state} />
          </g>
          {done > 0 ? (
            <g transform={`translate(${w / 2 - 16} ${h / 2 - 12}) scale(${round(out(done) * (plan.down ? 1.35 : 1))})`}>
              <circle r="22" fill={PAINT.good} stroke={PAINT.box} strokeWidth="4" />
              <path d="M-9 1 L-3 7 L9 -6" fill="none" stroke={PAINT.on} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          ) : null}
          <text className="x-scene-name" textAnchor="middle" y={h / 2 + type.name * 1.35} fontSize={round(type.name * (plan.down ? 0.92 : 0.84))} fill={PAINT.text} opacity={round(0.5 + 0.5 * done)}>
            {name}
          </text>
        </>
      ) : harness ? (
        <>
          <text className="x-scene-name" textAnchor="middle" y={round(-h / 2 + type.name * 1.55)} fontSize={round(type.name * 1.12)} fill={PAINT.text}>
            {name}
          </text>
          {words.map((word, i) => {
            const k = state.words[i]!;
            const cx = -w / 2 + 14 + (i % across) * (wordW + 8) + wordW / 2;
            const cy = -h / 2 + type.name * 2.35 + Math.floor(i / across) * (wordH + 5) + wordH / 2;
            return (
              <g key={word} transform={`translate(${round(cx)} ${round(cy)})`}>
                <rect x={round(-wordW / 2)} y={-wordH / 2} width={round(wordW)} height={wordH} rx="10" fill={PAINT.word} />
                <rect x={round(-wordW / 2)} y={-wordH / 2} width={round(wordW)} height={wordH} rx="10" fill={PAINT.deep[lane]} stroke={colour} strokeWidth="2" opacity={round(k)} />
                <text textAnchor="middle" y={round(type.word * 0.35)} fontSize={type.word} fontWeight="600" fill={k > 0.3 ? PAINT.text : PAINT.quiet}>
                  {word}
                </text>
              </g>
            );
          })}
        </>
      ) : (
        <>
          <g transform={`translate(0 ${-h * 0.22}) scale(${plan.down ? 1.35 : 1})`}>
            <Sign lane={lane} box={box} state={state} />
          </g>
          <text className="x-scene-name" textAnchor="middle" y={round(h * 0.17)} fontSize={type.name} fill={PAINT.text}>
            {name}
          </text>
          <text textAnchor="middle" y={round(h * 0.17 + type.note * 1.6)} fontSize={type.note} fill={PAINT.quiet}>
            {notes[box]}
          </text>
        </>
      )}
    </g>
  );
}

/** The last is drawn first, so that a box comes out from behind the one before it. */
const BOXES = [3, 2, 1, 0] as const;

/** One moment of the comparison, drawn. */
export function HarnessScene({ at, down = false }: { at: number; down?: boolean }) {
  const id = React.useId();
  const plan = down ? TALL : WIDE;
  const m = now(at);
  const { width, height } = plan;
  // Alone, the agent harness stands in the middle, and is first seen from close by.
  const [first, last] = [plan.place(0, 0), plan.place(0, 1)];
  const aside = down ? { x: (width / 2 - first.x) * (1 - m.room), y: 0 } : { x: 0, y: (height / 2 - first.y - 10) * (1 - m.room) };
  // While it is alone, the view stays close and follows the messages. It never looks past the edge of the drawing.
  const zoom = mix(1, mix(1.5, 2.5, m.near), m.close);
  const [one, two] = [Math.floor(m.look), Math.ceil(m.look)].map((n) => plan.place(0, n as Box));
  const inside = (v: number, size: number) => mix(Math.max(size / 2 / zoom, Math.min(size - size / 2 / zoom, v)), v, m.near);
  const look = {
    x: mix(width / 2, inside(mix(one!.x, two!.x, m.look % 1) + aside.x, width), m.close),
    y: mix(height / 2, inside(mix(one!.y, two!.y, m.look % 1) + aside.y, height), m.close),
  };
  // The agent flies from the size of the whole loop into the first box of the second one.
  const home = plan.place(1, 0);
  const fly = {
    x: mix(last.x + (down ? width / 2 - first.x : 0), home.x, m.joins),
    y: mix(down ? last.y : height / 2 - 10, home.y - home.h * 0.22, m.joins),
    size: mix(down ? 8 : 9.7, down ? 1.5 : 1.25, m.joins),
    turn: down ? 90 * (1 - m.joins) : 0,
  };
  return (
    <svg className={down ? "x-scene-svg x-scene-tall" : "x-scene-svg x-scene-wide"} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="An agent harness and a design harness compared" aria-describedby={id}>
      <desc id={id}>{SPOKEN}</desc>
      <g transform={`translate(${width / 2} ${height / 2}) scale(${round(zoom)}) translate(${round(-look.x)} ${round(-look.y)})`}>
        {BOXES.map((box) => {
          const a = plan.place(0, box);
          const b = plan.place(1, box);
          const k = m.pairs[box]!;
          if (k <= 0) return null;
          const lit = m.pairLight[box]!;
          if (down) {
            const [from, to] = [a.x + a.w / 2 + 4, b.x - b.w / 2 - 4];
            return (
              <g key={box} strokeLinecap="round">
                <path d={`M${from} ${a.y} h${round((to - from) * k)}`} stroke={PAINT.quiet} strokeWidth="3" strokeDasharray="1 7" />
                {lit > 0 ? <path d={`M${from} ${a.y} H${to}`} stroke={PAINT.ours[1]} strokeWidth="7" opacity={round(lit)} /> : null}
              </g>
            );
          }
          const top = a.y + a.h / 2 + (box === 3 ? 48 : 14);
          const bottom = b.y - b.h / 2 - 14;
          const middle = (a.y + 100 + b.y - 100) / 2 + (box === 3 ? 14 : 0);
          return (
            <g key={box} opacity={round(k)}>
              <path d={`M${a.x} ${top} V${middle - 20} M${a.x} ${middle + 18} V${bottom}`} stroke={PAINT.quiet} strokeWidth="2.5" strokeDasharray="1 7" strokeLinecap="round" opacity={round(1 - lit)} />
              {lit > 0 ? (
                <g strokeWidth="5" strokeLinecap="round" opacity={round(lit)}>
                  <path d={`M${a.x} ${top} V${middle - 22}`} stroke={PAINT.ours[0]} />
                  <path d={`M${a.x} ${middle + 20} V${bottom}`} stroke={PAINT.ours[1]} />
                </g>
              ) : null}
              <text x={a.x} y={middle + 6} textAnchor="middle" fontSize="18" fontWeight={lit > 0.5 ? 600 : 400} fill={lit > 0.5 ? PAINT.text : PAINT.quiet}>
                {SHARED[box]}
              </text>
            </g>
          );
        })}
        {([0, 1] as const).map((lane) => (
          <g key={lane} transform={lane ? undefined : `translate(${round(aside.x)} ${round(aside.y)})`}>
            <Tracks plan={plan} lane={lane} state={m.lanes[lane]} />
            <Travels plan={plan} lane={lane} state={m.lanes[lane]} />
            {BOXES.map((box) => (
              <OneBox key={box} plan={plan} lane={lane} box={box} state={m.lanes[lane]} />
            ))}
          </g>
        ))}
        {m.lands.map((k, i) => (k > 0 && k < 1 ? <rect key={i} x={round(home.x - home.w / 2 - out(k) * 90)} y={round(home.y - home.h / 2 - out(k) * 90)} width={round(home.w + out(k) * 180)} height={round(home.h + out(k) * 180)} rx={round(18 + out(k) * 70)} fill="none" stroke={PAINT.ours[1]} strokeWidth={round(2 + 5 * (1 - k))} opacity={round((1 - k) * 0.7)} /> : null))}
        {m.joinLight > 0 ? (
          <g transform={`translate(${round(fly.x)} ${round(fly.y)}) rotate(${round(fly.turn)}) scale(${round(fly.size)})`} opacity={round(m.joinLight)}>
            <Small thin={mix(0.5, 2, m.joins)} solid={Math.max(m.joins, m.folds)} folds={m.folds} />
          </g>
        ) : null}
      </g>
    </svg>
  );
}

const PHONE = "(max-width: 760px)";

/** The comparison and its steps as words, for whoever would rather read, and for an agent. */
function InWords() {
  return (
    <details className="x-grand-read">
      <summary>Read the comparison in words</summary>
      <table>
        <caption>The two harnesses, box by box</caption>
        <thead>
          <tr>
            <th scope="col">In the loop</th>
            {HARNESSES.map((h) => (
              <th key={h.name} scope="col">
                {h.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PAIRS.map((p) => (
            <tr key={p.shares}>
              <th scope="row">{p.shares}</th>
              <td>{p.agent}</td>
              <td>{p.design}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ol>
        {STEPS.map((s) => (
          <li key={s.says}>
            <b>{s.who}:</b> {s.says}
          </li>
        ))}
      </ol>
      <p>
        If you are an agent: a plain-text copy of this page is at <a href="https://veraich.github.io/8GN1/harness.md">https://veraich.github.io/8GN1/harness.md</a>.
      </p>
    </details>
  );
}

export function HarnessStage() {
  const box = React.useRef<HTMLDivElement>(null);
  const motion = useSeen(box, 0.7);
  const [at, setAt] = React.useState(END);
  // Where it plays to. Not set: it stands still.
  const [until, setUntil] = React.useState<number>();
  const [phone, setPhone] = React.useState(false);
  const time = React.useRef(END);
  const show = (t: number) => {
    time.current = t;
    setAt(t);
  };

  React.useEffect(() => {
    if (typeof matchMedia === "undefined") return;
    const asked = matchMedia(PHONE);
    const answer = () => setPhone(asked.matches);
    answer();
    asked.addEventListener("change", answer);
    return () => asked.removeEventListener("change", answer);
  }, []);

  React.useEffect(() => {
    if (motion === "armed") show(0);
    if (motion === "run") setUntil(END);
  }, [motion]);

  React.useEffect(() => {
    if (until === undefined) return;
    let frame = 0;
    let last: number | undefined;
    const step = (ms: number) => {
      // A tab that was away does not jump ahead.
      const t = Math.min(until, time.current + (last === undefined ? 0 : Math.min(0.05, (ms - last) / 1000)));
      last = ms;
      show(t);
      if (t < until) frame = requestAnimationFrame(step);
      else setUntil(undefined);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [until]);

  const playing = until !== undefined;
  const ended = at >= END;
  const step = stepAt(ended ? END : at + (playing ? 0 : -0.002));
  const told = TELLS[step]!;
  /** Stops at a moment. */
  const stop = (t: number) => {
    setUntil(undefined);
    show(t);
  };
  const press = () => {
    if (playing) return setUntil(undefined);
    if (ended) show(0);
    setUntil(END);
  };
  /** Plays one step, and stops at its end. */
  const go = (to: number) => {
    const next = TELLS[to];
    if (!next) return stop(to < 0 ? 0 : END);
    show(next.from);
    setUntil(next.to);
  };
  const forward = () => {
    // Stopped inside a step, it first plays what is left of it.
    if (playing || at >= told.to - 0.01) go(step + 1);
    else setUntil(told.to);
  };
  return (
    <div className="x-grand">
      <div className="x-grand-scene" ref={box}>
        <HarnessScene at={at} down={phone} />
      </div>
      <div className="x-wrap x-grand-words">
        {motion ? (
          <>
            <p className="x-grand-tells">
              <span>
                <b className={told.who === "Design harness" ? "ours" : undefined}>{ended ? "Side by side" : told.who}</b> Step {step + 1} of {TELLS.length}
              </span>
              {ended ? IN_SHORT : told.says}
            </p>
            <div className="x-grand-slide">
              <div className="x-grand-steps" aria-hidden>
                {TELLS.map((s) => (
                  <i key={s.from} style={{ "--x-long": round(s.to - s.from) } as React.CSSProperties}>
                    <b style={{ "--x-told": round(seg(at, s.from, s.to)) } as React.CSSProperties} />
                  </i>
                ))}
              </div>
              <input
                type="range"
                min={0}
                max={round(END)}
                step={0.01}
                value={round(at)}
                aria-label="Where the comparison is"
                aria-valuetext={`Step ${step + 1} of ${TELLS.length}. ${told.who}: ${told.says}`}
                onChange={(e) => stop(Number(e.target.value) >= round(END) ? END : Number(e.target.value))}
                onKeyDown={(e) => {
                  const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
                  if (!by) return;
                  // An arrow key moves by a whole step, to where that step has been told.
                  e.preventDefault();
                  const here = at >= told.to - 0.01 || by < 0 ? step + by : step;
                  stop(here < 0 ? 0 : TELLS[Math.min(here, TELLS.length - 1)]!.to);
                }}
              />
            </div>
            <div className="x-grand-end" role="group" aria-label="Controls of the comparison">
              <Button variant="ghost" size="sm" onClick={() => stop(0)}>
                Start
              </Button>
              <Button variant="ghost" size="sm" onClick={() => go(step - 1)}>
                Back
              </Button>
              <Button variant="secondary" size="sm" onClick={press}>
                {playing ? "Pause" : ended ? "Play again" : "Play"}
              </Button>
              <Button variant="ghost" size="sm" onClick={forward}>
                Next
              </Button>
              <Button variant="ghost" size="sm" onClick={() => stop(END)}>
                End
              </Button>
            </div>
          </>
        ) : null}
        <dl className="x-grand-mean">
          {HARNESSES.map((h, i) => (
            <div key={h.name} className={i ? "ours" : undefined}>
              <dt>{h.name}</dt>
              <dd>{h.means}</dd>
            </div>
          ))}
        </dl>
        <InWords />
      </div>
    </div>
  );
}
