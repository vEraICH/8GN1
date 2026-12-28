// A player for a drawn story, made to work the way people know from video: press the picture or the space
// bar to play and pause, drag along the bar, jump by chapter, change the speed, fill the screen.
// The story is a function of time, so any moment of it can be shown at once.
import * as React from "react";
import { Button, Hint, TooltipProvider } from "../ui";
import { still, useSeen } from "./motion";

export interface Chapter {
  /** Who or what the chapter is about: a word or two. */
  title: string;
  /** What is told, in one sentence. It stands under the picture while the chapter plays. */
  says: string;
  /** In seconds. */
  from: number;
  to: number;
}

const SPEEDS = [1, 1.5, 2, 0.5];
const share = (t: number, a: number, b: number) => Math.round(Math.min(1, Math.max(0, (t - a) / (b - a))) * 1000) / 1000;
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

const SHAPES = {
  play: "M7 4.6v14.8c0 .8.9 1.3 1.6.8l11-7.4c.6-.4.6-1.2 0-1.6l-11-7.4C7.9 3.3 7 3.8 7 4.6Z",
  pause: "M7.5 4h2A1.5 1.5 0 0 1 11 5.5v13A1.5 1.5 0 0 1 9.5 20h-2A1.5 1.5 0 0 1 6 18.5v-13A1.5 1.5 0 0 1 7.5 4ZM14.5 4h2A1.5 1.5 0 0 1 18 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-2a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 14.5 4Z",
  start: "M6 5a1 1 0 0 1 1 1v12a1 1 0 0 1-2 0V6a1 1 0 0 1 1-1ZM19 6.4v11.2c0 .8-.9 1.3-1.6.8L9.6 12.8a1 1 0 0 1 0-1.6l7.8-5.6C18.1 5.1 19 5.6 19 6.4Z",
  end: "M18 5a1 1 0 0 0-1 1v12a1 1 0 0 0 2 0V6a1 1 0 0 0-1-1ZM5 6.4v11.2c0 .8.9 1.3 1.6.8l7.8-5.6a1 1 0 0 0 0-1.6L6.6 5.6C5.9 5.1 5 5.6 5 6.4Z",
};
const LINES = {
  again: "M4 12a8 8 0 1 0 2.6-5.9L4 8.5 M4 3.5v5h5",
  back: "M15 5.5L8.5 12l6.5 6.5",
  next: "M9 5.5l6.5 6.5L9 18.5",
  fill: "M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5",
  unfill: "M9 4v5H4 M20 9h-5V4 M15 20v-5h5 M4 15h5v5",
};
type Picture = keyof typeof SHAPES | keyof typeof LINES;
function Icon({ name }: { name: Picture }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {name in SHAPES ? <path d={SHAPES[name as keyof typeof SHAPES]} fill="currentColor" /> : <path d={LINES[name as keyof typeof LINES]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

function Press({ label, keys, icon, onClick }: { label: string; keys?: string; icon: Picture; onClick: () => void }) {
  return (
    <Hint label={keys ? `${label} (${keys})` : label}>
      <Button variant="ghost" size="md" iconOnly aria-label={label} onClick={onClick}>
        <Icon name={icon} />
      </Button>
    </Hint>
  );
}

export interface PlayerProps {
  /** What the story is, for a screen reader. */
  label: string;
  chapters: Chapter[];
  /** What stands under the picture when the story has ended. */
  after: string;
  /** Draws one moment. */
  children: (at: number) => React.ReactNode;
}

export function Player({ label, chapters, after, children }: PlayerProps) {
  const end = chapters.at(-1)!.to;
  const player = React.useRef<HTMLDivElement>(null);
  const scene = React.useRef<HTMLDivElement>(null);
  const motion = useSeen(scene, 0.7);
  const [at, setAt] = React.useState(end);
  // Where it plays to. Not set: it is paused.
  const [until, setUntil] = React.useState<number>();
  const [speed, setSpeed] = React.useState(1);
  const [full, setFull] = React.useState<boolean>();
  const [over, setOver] = React.useState<number>();
  const [flash, setFlash] = React.useState<{ icon: Picture; n: number }>();
  const time = React.useRef(end);
  /** It was playing when the bar was taken hold of. */
  const held = React.useRef(false);
  const show = (t: number) => {
    time.current = Math.min(end, Math.max(0, t));
    setAt(time.current);
  };

  React.useEffect(() => {
    if (motion === "armed") show(0);
    if (motion === "run") setUntil(end);
  }, [motion]);

  React.useEffect(() => {
    if (until === undefined) return;
    let frame = 0;
    let last: number | undefined;
    const step = (ms: number) => {
      // A tab that was away does not jump ahead.
      const t = Math.min(until, time.current + (last === undefined ? 0 : Math.min(0.05, (ms - last) / 1000) * speed));
      last = ms;
      show(t);
      if (t < until) frame = requestAnimationFrame(step);
      else setUntil(undefined);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [until, speed]);

  React.useEffect(() => {
    if (!document.fullscreenEnabled) return;
    const answer = () => setFull(document.fullscreenElement === player.current);
    answer();
    document.addEventListener("fullscreenchange", answer);
    return () => document.removeEventListener("fullscreenchange", answer);
  }, []);

  const playing = until !== undefined;
  const ended = at >= end;
  // Paused at the end of a chapter, it is still that chapter that has been told.
  const here = ended ? chapters.length - 1 : Math.max(0, chapters.findLastIndex((c) => at >= c.from + (playing ? -0.001 : 0.001)));
  const chapter = chapters[here]!;
  const pointed = over === undefined ? undefined : chapters.find((c) => over * end <= c.to) ?? chapters.at(-1)!;

  const stop = (t: number) => {
    setUntil(undefined);
    show(t);
  };
  const press = () => {
    if (playing) return setUntil(undefined);
    if (ended) show(0);
    setUntil(end);
  };
  /** Play or pause from the picture or a key, away from the button: the picture answers. */
  const pressPicture = () => {
    setFlash((f) => ({ icon: playing ? "pause" : "play", n: (f?.n ?? 0) + 1 }));
    press();
  };
  /** Goes to a chapter. While playing it plays on from there. Paused, it plays that chapter alone. */
  const go = (to: number) => {
    const next = chapters[to];
    if (!next) return stop(to < 0 ? 0 : end);
    if (still() && !playing) return stop(next.to);
    show(next.from);
    setUntil(playing ? end : next.to);
  };
  const forward = () => {
    // Paused inside a chapter, it first plays what is left of it.
    if (!playing && at < chapter.to - 0.01 && !still()) setUntil(chapter.to);
    else go(here + 1);
  };
  /** An arrow key moves by a whole chapter and does not wait for it. */
  const jump = (by: number) => {
    if (playing) return go(here + by);
    const to = by > 0 && at < chapter.to - 0.01 ? here : here + by;
    stop(to < 0 ? 0 : chapters[Math.min(to, chapters.length - 1)]!.to);
  };
  const fill = () => void (full ? document.exitFullscreen() : player.current?.requestFullscreen())?.catch(() => {});

  const keys = (e: React.KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const onButton = (e.target as HTMLElement).tagName === "BUTTON";
    const act = {
      " ": onButton ? undefined : pressPicture,
      k: pressPicture,
      ArrowRight: () => jump(1),
      ArrowUp: () => jump(1),
      ArrowLeft: () => jump(-1),
      ArrowDown: () => jump(-1),
      Home: () => (playing ? show(0) : stop(0)),
      End: () => stop(end),
      f: full === undefined ? undefined : fill,
    }[e.key];
    if (!act) return;
    e.preventDefault();
    act();
  };

  return (
    <TooltipProvider>
      <div className="x-player" ref={player} role="group" aria-label={label} onKeyDown={keys}>
        <div className="x-player-scene" ref={scene} onClick={pressPicture}>
          {children(at)}
          {flash ? (
            <span className="x-player-flash" key={flash.n} aria-hidden>
              <Icon name={flash.icon} />
            </span>
          ) : null}
        </div>
        <p className="x-player-says">{ended ? after : chapter.says}</p>
        <div
          className="x-bar"
          onPointerMove={(e) => {
            const { left, width } = e.currentTarget.getBoundingClientRect();
            if (e.pointerType === "mouse") setOver(Math.min(1, Math.max(0, (e.clientX - left) / width)));
          }}
          onPointerLeave={() => setOver(undefined)}
        >
          {pointed ? (
            <span className="x-bar-tip" style={{ "--x-at": over! } as React.CSSProperties} aria-hidden>
              {pointed.says}
              <small>
                Step {chapters.indexOf(pointed) + 1} · {clock(over! * end)}
              </small>
            </span>
          ) : null}
          <div className="x-bar-chapters" aria-hidden>
            {chapters.map((c) => (
              <i key={c.from} className={c === pointed ? "on" : undefined} style={{ "--x-long": c.to - c.from } as React.CSSProperties}>
                <b style={{ "--x-told": share(at, c.from, c.to) } as React.CSSProperties} />
              </i>
            ))}
          </div>
          <input
            type="range"
            min={0}
            max={end}
            step="any"
            value={at}
            aria-label="Position"
            aria-valuetext={`${clock(at)} of ${clock(end)}. Step ${here + 1} of ${chapters.length}. ${chapter.title}: ${chapter.says}`}
            onPointerDown={() => {
              held.current = playing;
              setUntil(undefined);
            }}
            onPointerUp={() => {
              if (held.current && time.current < end) setUntil(end);
              held.current = false;
            }}
            onChange={(e) => show(Number(e.target.value))}
          />
          <span className="x-bar-knob" style={{ "--x-at": share(at, 0, end) } as React.CSSProperties} aria-hidden />
        </div>
        <div className="x-player-row">
          <Press label={playing ? "Pause" : ended ? "Play again" : "Play"} keys="k" icon={playing ? "pause" : ended ? "again" : "play"} onClick={press} />
          <Press label="Start" keys="Home" icon="start" onClick={() => (playing ? show(0) : stop(0))} />
          <Press label="Previous step" keys="←" icon="back" onClick={() => go(here - 1)} />
          <Press label="Next step" keys="→" icon="next" onClick={forward} />
          <Press label="End" keys="End" icon="end" onClick={() => stop(end)} />
          <span className="x-player-time">
            {clock(at)} <i>/ {clock(end)}</i>
          </span>
          <span className="x-player-chapter">
            {chapter.title} <i>Step {here + 1} of {chapters.length}</i>
          </span>
          <span className="x-player-speed">
            <Hint label="Speed">
              <Button variant="ghost" size="md" aria-label={`Speed: ${speed} times`} onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!)}>
                {speed}×
              </Button>
            </Hint>
          </span>
          {full === undefined ? null : <Press label={full ? "Leave full screen" : "Full screen"} keys="f" icon={full ? "unfill" : "fill"} onClick={fill} />}
        </div>
      </div>
    </TooltipProvider>
  );
}
