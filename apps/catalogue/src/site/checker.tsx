// The checker at work, on the first page: code is written, one command finds the fault, the fault is fixed.
// It plays once when it comes into view. The switch shows either end at any time and stops the play.
import * as React from "react";
import { Button, SegmentedButton, SegmentedControl } from "../ui";
import { useSeen } from "./motion";

const BEFORE = '<Field label="Display name" htmlFor="name">\n  <Input id="name" ';
const AFTER = " />\n</Field>";
const FAULT = 'className="p-4"';
const FIX = 'className="w-72"';
const COMMAND = "npx eslint .";
const MESSAGE = `"p-4" is not allowed on <Input>: a field takes a width and nothing else (input.md, rule 7).`;

/** One moment of the play. */
interface Moment {
  /** The class name as written so far. */
  value: string;
  /** How many characters of the whole code are written. */
  code: number;
  /** How many characters of the command are written. */
  command: number;
  /** The command has answered: the answer shows, and the class name is marked. */
  answered: boolean;
  /** How long this moment lasts, in milliseconds. */
  ms: number;
}

const ALL = Number.MAX_SAFE_INTEGER;
const FAULTY: Moment = { value: FAULT, code: ALL, command: ALL, answered: true, ms: 0 };
const FIXED: Moment = { ...FAULTY, value: FIX };

function play(): Moment[] {
  const out: Moment[] = [];
  const write = (from: number, to: number, step: number, ms: number, at: (n: number) => Omit<Moment, "ms">) => {
    for (let n = from; n < to; n += step) out.push({ ...at(n), ms });
  };
  const run = (value: string) => {
    write(0, COMMAND.length, 1, 45, (command) => ({ value, code: ALL, command, answered: false }));
    out.push({ value, code: ALL, command: ALL, answered: false, ms: 420 });
  };
  // The panel lands first, with a waiting caret. Then the code is typed, with a short stop at each new line.
  const code = BEFORE + FAULT + AFTER;
  for (let n = 0; n < code.length; n++) {
    if (n > 0 && code[n - 1] === " " && code[n] === " ") continue;
    out.push({ value: FAULT, code: n, command: 0, answered: false, ms: n === 0 ? 1200 : code[n - 1] === "\n" ? 260 : 34 });
  }
  out.push({ ...FAULTY, command: 0, answered: false, ms: 380 });
  // The checker names the fault, with time to read it.
  run(FAULT);
  out.push({ ...FAULTY, ms: 2600 });
  // The value is taken out and the right one is written.
  for (const value of ['className="p-', 'className="p', 'className="', 'className="w', 'className="w-', 'className="w-7']) out.push({ value: `${value}"`, code: ALL, command: 0, answered: false, ms: 130 });
  out.push({ value: FIX, code: ALL, command: 0, answered: false, ms: 380 });
  run(FIX);
  out.push(FIXED);
  return out;
}

const MOMENTS = play();

/** Text with only its first characters visible. The rest keeps its place, so nothing on the page moves. */
function Written({ text, count, caret }: { text: string; count: number; caret?: string | false }) {
  return (
    <>
      {text.slice(0, Math.max(0, count))}
      {caret && count >= 0 && count <= text.length ? <span className={caret} /> : null}
      {count < text.length ? <span className="x-unwritten">{text.slice(Math.max(0, count))}</span> : null}
    </>
  );
}

export function Checker() {
  const box = React.useRef<HTMLDivElement>(null);
  const motion = useSeen(box, 0.9);
  // The place in the play. `null`: not playing, and `fixed` says which end shows.
  const [at, setAt] = React.useState<number | null>(null);
  const [fixed, setFixed] = React.useState(false);

  React.useEffect(() => {
    if (motion) setAt(0);
  }, [motion === undefined]);

  React.useEffect(() => {
    if (at === null || motion !== "run") return;
    if (at >= MOMENTS.length - 1) {
      setFixed(true);
      setAt(null);
      return;
    }
    const timer = setTimeout(() => setAt(at + 1), MOMENTS[at]!.ms);
    return () => clearTimeout(timer);
  }, [at, motion]);

  const playing = at !== null;
  const now = playing ? MOMENTS[at]! : fixed ? FIXED : FAULTY;
  const right = now.value === FIX;
  const stop = (end: boolean) => {
    setAt(null);
    setFixed(end);
  };
  const editing = playing && now.code === ALL && now.command === 0;
  // The caret blinks while it waits and stands still while it types.
  const caret = playing && (now.ms >= 300 ? "x-caret x-waits" : "x-caret");
  const mark = now.answered ? (right ? "x-mark-good" : "x-mark-bad") : "";

  return (
    <div className="x-panel x-term" ref={box} data-motion={motion}>
      <div className="x-term-top">
        <span className="x-file">Settings.tsx</span>
        <div className="x-term-end">
          {motion ? (
            <Button variant="ghost" size="sm" onClick={() => (playing ? stop(true) : setAt(0))}>
              {playing ? "Skip" : "Play again"}
            </Button>
          ) : null}
          <SegmentedControl aria-label="Code">
            <SegmentedButton active={!right} onClick={() => stop(false)}>
              With the fault
            </SegmentedButton>
            <SegmentedButton active={right} onClick={() => stop(true)}>
              Fixed
            </SegmentedButton>
          </SegmentedControl>
        </div>
      </div>
      <pre className="x-code">
        <Written text={BEFORE} count={now.code} caret={caret} />
        <span className={`x-value ${mark}`}>
          {editing ? (
            <>
              {now.value.slice(0, -1)}
              <span className={caret || undefined} />
              {now.value.slice(-1)}
            </>
          ) : (
            <Written text={now.value} count={now.code - BEFORE.length} caret={now.code > BEFORE.length && caret} />
          )}
        </span>
        <Written text={AFTER} count={now.code - BEFORE.length - now.value.length} caret={now.code > BEFORE.length + now.value.length && caret} />
      </pre>
      {/* While it plays, a screen reader is not told each step: the switch says both ends in full. */}
      <pre className="x-out" aria-live={playing ? "off" : "polite"}>
        <span className="p">
          {"$ "}
          <Written text={COMMAND} count={now.command} caret={now.command > 0 && caret} />
        </span>
        {/* Both answers hold their place, so the panel keeps one height. Only one is shown. */}
        <span className="x-answers">
          <span className={now.answered && !right ? "x-answer on" : "x-answer"}>
            <span className="e">{MESSAGE}</span>
            <span className="p">{"\n"}8gn1/no-restyle</span>
          </span>
          <span className={now.answered && right ? "x-answer on" : "x-answer"}>
            <span className="k">No output: it found nothing.</span>
          </span>
        </span>
      </pre>
    </div>
  );
}
