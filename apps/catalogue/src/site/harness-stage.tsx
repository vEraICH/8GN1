// The first figure of the design harness page: the equation, acted out on a dark stage the width of the page.
// It plays once when it is scrolled to. At rest, and for a visitor who asked for less motion, it is the
// finished figure: a screen inside the four parts of the harness.
import * as React from "react";
import { Button } from "../ui";
import { CLOSES, END, HIGH, LIGHTS, RING, SCREEN, WIDE, moment } from "./harness-scene";
import { useSeen } from "./motion";

/** Where the names of the four parts stand, by the quarter of the ring each one closes. */
const NAMES = [
  { name: "Guides", line: "Tell the agent what each part is for", angle: 225 },
  { name: "Checks", line: "Catch a mistake the moment it is made", angle: 315 },
  { name: "Proofs", line: "Show that a fresh agent succeeds", angle: 45 },
  { name: "Living examples", line: "Show the result in a working app", angle: 135 },
];
/** The stage is dark in both themes, so its colours are its own. The dark ground itself is in site.css. */
const PAINT = { stage: "#0b0c0e", white: "#ffffff", dust: "#f1f1f3", dots: "#8a8c93", track: "#2a2c33", violet: "#8e73ea", wave: "#a590f0", wrong: "#ff6b61" };
const SPOKEN =
  "The parts of a design system burst out of a model and drift. The model guesses a screen from them: it is crooked, parts of it are wrong, and it falls apart. Then the design harness closes around the parts in four steps: guides, checks, proofs and living examples. The same parts come together as a finished screen, right the first time, and it gets a tick.";

/** Shows `part` of a round line `r` from its middle, from where it starts. */
const some = (part: number, r: number) => `${round(part * Math.PI * 2 * r)} ${round(Math.PI * 2 * r + 9)}`;
const round = (v: number) => Math.round(v * 100) / 100;

/** One moment of the story, drawn. */
export function HarnessScene({ at }: { at: number }) {
  const id = React.useId();
  const m = moment(at);
  return (
    <svg className="x-scene-svg" viewBox={`0 0 ${WIDE} ${HIGH}`} role="img" aria-label="A design system plus a design harness makes a screen that is right the first time" aria-describedby={id}>
      <desc id={id}>{SPOKEN}</desc>
      <g transform={`translate(${WIDE / 2} ${HIGH / 2}) scale(${round(m.near)}) translate(${-WIDE / 2} ${-HIGH / 2})`}>
        {m.dust.map((d, i) => (
          <circle key={i} cx={round(d.x)} cy={round(d.y)} r={round(d.size)} fill={PAINT.dust} opacity={round(d.light)} />
        ))}
        {m.waves.map((w, i) => (w.light > 0 ? <circle key={i} cx={WIDE / 2} cy={HIGH / 2} r={round(w.r)} fill="none" stroke={PAINT.wave} strokeWidth={round(1 + w.light * 5)} opacity={round(w.light)} transform={i === 3 ? `translate(${SCREEN.width / 2 - 34} ${SCREEN.height / 2})` : undefined} /> : null))}

        <g transform={`translate(${WIDE / 2} ${HIGH / 2})`} fill="none">
          <circle r={round(m.ring.r)} stroke={PAINT.track} strokeWidth="12" opacity={round(m.ring.track)} />
          <circle r={round(m.ring.r + 24)} stroke={PAINT.dots} strokeWidth="1.5" strokeDasharray="1.5 13" strokeLinecap="round" opacity={round(m.ring.track * 0.8)} transform={`rotate(${round(m.ring.spin)})`} />
          {m.lanes.map((k, i) => (k > 0 ? <circle key={i} r={118 + i * 52} stroke={PAINT.violet} strokeWidth="1.5" strokeDasharray={some(k, 118 + i * 52)} opacity="0.55" transform={`rotate(${-90 + i * 40})`} /> : null))}
          {m.beam.light > 0 ? <path d={`M0 0 L0 ${-RING + 8} A${RING - 8} ${RING - 8} 0 0 0 ${round(-Math.sin(0.5) * (RING - 8))} ${round(-Math.cos(0.5) * (RING - 8))} Z`} fill={PAINT.violet} opacity={round(m.beam.light * 0.28)} transform={`rotate(${round(m.beam.angle)})`} /> : null}
          {m.ring.closed.map((k, i) =>
            k > 0 ? <circle key={i} r={round(m.ring.r)} stroke={PAINT.violet} strokeWidth="12" strokeLinecap="round" strokeDasharray={some((k * 80) / 360, m.ring.r)} transform={`rotate(${NAMES[i]!.angle - 40})`} /> : null,
          )}
        </g>

        {m.screen.light > 0 ? <rect x={-SCREEN.width / 2} y={-SCREEN.height / 2} width={SCREEN.width} height={SCREEN.height} rx="16" fill={PAINT.white} opacity={round(m.screen.light)} transform={`translate(${WIDE / 2} ${HIGH / 2}) scale(${round(m.screen.size)})`} /> : null}
        {m.guess.light > 0 ? <rect x={-SCREEN.width / 2} y={-SCREEN.height / 2} width={SCREEN.width} height={SCREEN.height} rx="16" fill="none" stroke={PAINT.wrong} strokeWidth="2" strokeDasharray="7 9" strokeLinecap="round" opacity={round(m.guess.light)} transform={`translate(${WIDE / 2} ${HIGH / 2}) rotate(${round(m.guess.turn)}) scale(${round(m.guess.size)})`} /> : null}
        {m.model.haloLight > 0 ? <circle cx={WIDE / 2} cy={HIGH / 2} r={round(m.model.halo)} fill={PAINT.violet} opacity={round(m.model.haloLight)} /> : null}
        {m.pieces.map((p, i) => (
          <rect key={i} x={round(-p.width / 2)} y={round(-p.height / 2)} width={round(p.width)} height={round(p.height)} rx={round(p.corner)} fill={p.colour} opacity={round(p.light)} transform={`translate(${round(p.x)} ${round(p.y)}) rotate(${round(p.turn)}) scale(${round(p.size)})`} />
        ))}

        <circle cx={round(m.model.x)} cy={round(m.model.y)} r={round(m.model.r)} fill={PAINT.violet} />
        {m.tick > 0 ? <path d="M-10 1 L-3 8 L11 -7" fill="none" stroke={PAINT.white} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${round(m.tick * 31)} 40`} transform={`translate(${round(m.model.x)} ${round(m.model.y)})`} /> : null}

        {NAMES.map((n, i) => {
          const k = m.ring.names[i]!;
          const a = (n.angle * Math.PI) / 180;
          const left = Math.cos(a) < 0;
          const x = WIDE / 2 + Math.cos(a) * m.ring.r;
          const y = HIGH / 2 + Math.sin(a) * m.ring.r;
          return (
            <g key={n.name} opacity={round(k)}>
              <circle cx={round(x)} cy={round(y)} r={round(19 * k)} fill={PAINT.stage} stroke={PAINT.violet} strokeWidth="4" />
              <text x={round(x)} y={round(y + 6)} textAnchor="middle" className="x-scene-n">
                {i + 1}
              </text>
              <g className="x-scene-names" transform={`translate(${round(x + (left ? -40 - (1 - k) * 30 : 40 + (1 - k) * 30))} ${round(y)})`} textAnchor={left ? "end" : "start"}>
                <text className="x-scene-name">{n.name}</text>
                <text className="x-scene-line" y="24">
                  {n.line}
                </text>
              </g>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

const ROWS = [
  [
    { name: "Model", note: "It reasons", from: 0.2 },
    { name: "Harness", note: "Tells it what to do, checks what it did", from: LIGHTS.harness },
    { name: "Agent", note: "It gets work done", from: LIGHTS.result },
  ],
  [
    { name: "Design system", note: "The parts", from: LIGHTS.system },
    { name: "Design harness", note: "How to use them, and proof that it works", from: LIGHTS.harness },
    { name: "Right the first time", note: "A screen a person only has to approve", from: LIGHTS.result },
  ],
];

export function HarnessStage() {
  const box = React.useRef<HTMLDivElement>(null);
  const motion = useSeen(box, 0.7);
  const [at, setAt] = React.useState(END);
  const [playing, setPlaying] = React.useState(false);

  React.useEffect(() => {
    if (motion === "armed") setAt(0);
    if (motion === "run") setPlaying(true);
  }, [motion]);

  React.useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last: number | undefined;
    let t = 0;
    const step = (now: number) => {
      // A tab that was away does not jump ahead.
      t += last === undefined ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      setAt(Math.min(t, END));
      if (t < END) frame = requestAnimationFrame(step);
      else setPlaying(false);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const press = () => {
    if (playing) setAt(END);
    setPlaying(!playing);
  };
  return (
    <div className="x-grand" data-theme="dark">
      <div className="x-grand-scene" ref={box}>
        <HarnessScene at={at} />
      </div>
      <div className="x-wrap x-grand-words">
        <ol className="x-grand-names">
          {NAMES.map((n, i) => (
            <li key={n.name} className={at >= CLOSES[i]! + 0.45 ? "on" : undefined}>
              {n.name}
            </li>
          ))}
        </ol>
        {ROWS.map((row, r) => (
          <p key={r} className={r ? "x-sum x-sum-ours" : "x-sum"}>
            {row.map((term, i) => (
              <React.Fragment key={term.name}>
                {i ? <i>{i === 1 ? "+" : "="}</i> : null}
                <span className={at >= term.from ? "on" : undefined}>
                  <b>{term.name}</b>
                  <small>{term.note}</small>
                </span>
              </React.Fragment>
            ))}
          </p>
        ))}
        {motion ? (
          <div className="x-grand-end">
            <Button variant="ghost" size="sm" onClick={press}>
              {playing ? "Skip" : "Play again"}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
