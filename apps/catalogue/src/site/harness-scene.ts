// The figure of the design harness page, as numbers: an agent harness, which many readers know, beside a
// design harness, which is new to them. Both are the same loop, so the new one is read off the old one.
// Nothing here touches the page. harness-stage.tsx draws it.
//
//  1 to 4. The agent harness runs its loop alone.
//  5.      That whole agent shrinks, and becomes one box of the design harness.
//  6 to 9. The design harness runs its loop, and the agent harness repeats its own in step with it.
//  10.     The two parts of a design harness that are about proof light up.

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** How far `t` is from `a` to `b`, 0 to 1. */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const out = (k: number) => 1 - (1 - k) ** 4;
export const inOut = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
export const round = (v: number) => Math.round(v * 100) / 100;

const STEPS = [
  { long: 3, who: "Agent harness", says: "It gives the model its task and its instructions." },
  { long: 2, who: "Agent harness", says: "The model asks for a tool, and the harness runs it." },
  { long: 2, who: "Agent harness", says: "The harness sends the result back to the model." },
  { long: 2.4, who: "Agent harness", says: "The model goes again, until the work is done." },
  { long: 2.6, who: "Design harness", says: "Now that whole agent becomes one part of a design harness." },
  { long: 2.2, who: "Design harness", says: "The guides tell the agent what each part is for." },
  { long: 2.8, who: "Design harness", says: "The agent builds a screen from the parts of the design system." },
  { long: 2.8, who: "Design harness", says: "The checks catch a mistake the moment it is made." },
  { long: 2.6, who: "Design harness", says: "The agent corrects it, and a person only has to approve." },
  { long: 3.4, who: "Design harness", says: "Proofs show that a fresh agent succeeds, and living examples show the result." },
];
/** The steps, with when each starts and ends, in seconds. */
export const TELLS = STEPS.map((s, i) => {
  const from = STEPS.slice(0, i).reduce((sum, x) => sum + x.long, 0);
  return { ...s, from, to: from + s.long };
});
export const END = TELLS.at(-1)!.to;
/** The step that is told at `t`. */
export const stepAt = (t: number) => Math.max(0, TELLS.findLastIndex((s) => t >= s.from - 0.001));

const JOIN = TELLS[4]!;
const PROOF = TELLS[9]!;

/** The four boxes of a harness, in the order they stand in: who thinks, the harness, what it works with, what comes out. */
export type Box = 0 | 1 | 2 | 3;
export type Lane = 0 | 1;

interface Leg {
  from: Box;
  to: Box;
  says: string;
  a: number;
  b: number;
}
/** What travels between the boxes in each of the four beats of the loop. `a` and `b` are parts of the beat. */
const LEGS: Record<Lane, Leg[][]> = {
  0: [
    [{ from: 1, to: 0, says: "the task", a: 0.42, b: 1 }],
    [{ from: 0, to: 1, says: "run tests", a: 0, b: 0.5 }, { from: 1, to: 2, says: "run tests", a: 0.5, b: 1 }],
    [{ from: 2, to: 1, says: "2 fail", a: 0, b: 0.5 }, { from: 1, to: 0, says: "2 fail", a: 0.5, b: 1 }],
    [{ from: 0, to: 1, says: "fix it", a: 0, b: 0.36 }, { from: 1, to: 2, says: "fix it", a: 0.36, b: 0.68 }, { from: 2, to: 3, says: "all pass", a: 0.62, b: 0.94 }],
  ],
  1: [
    [{ from: 1, to: 0, says: "guides", a: 0.1, b: 0.9 }],
    [{ from: 0, to: 1, says: "a table", a: 0, b: 0.36 }, { from: 1, to: 2, says: "a table", a: 0.36, b: 0.68 }],
    [{ from: 1, to: 0, says: "wrong colour", a: 0.5, b: 1 }],
    [{ from: 0, to: 1, says: "corrected", a: 0, b: 0.36 }, { from: 1, to: 2, says: "corrected", a: 0.36, b: 0.68 }, { from: 2, to: 3, says: "passes", a: 0.62, b: 0.94 }],
  ],
};

export interface LaneNow {
  /** How far the loop has come, 0 to 4 beats. */
  beat: number;
  travels: { from: Box; to: Box; says: string; k: number }[];
  /** How bright each box and each of the four words in the harness are, 0 to 1. */
  boxes: number[];
  words: number[];
  /** How far each box has appeared. */
  shown: number[];
}

/** The word in the harness that each beat is about. */
const WORD: Record<Lane, number[]> = { 0: [0, 1, 2, 3], 1: [0, -1, 1, 1] };

function lane(which: Lane, t: number): LaneNow {
  const first = which ? 5 : t >= TELLS[5]!.from ? 5 : 0;
  const now = [0, 1, 2, 3].map((i) => seg(t, TELLS[first + i]!.from, TELLS[first + i]!.to));
  const beat = now.reduce((sum, k) => sum + k, 0);
  const travels = LEGS[which].flatMap((legs, i) => legs.map((l) => ({ from: l.from, to: l.to, says: l.says, k: seg(now[i]!, l.a, l.b) })).filter((l) => l.k > 0 && l.k < 1));
  const ended = seg(t, END - 1.4, END - 0.4);
  const boxes = [0, 1, 2, 3].map((box) => {
    const near = travels.reduce((most, l) => Math.max(most, l.from === box ? 1 - l.k : l.to === box ? l.k : 0), 0);
    return Math.max(near, box === 3 ? seg(now[3]!, 0.85, 1) : 0, ended * 0.75);
  });
  const words = [0, 1, 2, 3].map((word) => {
    const lit = WORD[which].reduce((most, w, i) => (w === word ? Math.max(most, seg(now[i]!, i ? 0 : 0.2, i ? 0.12 : 0.4) * (now[i]! < 1 ? 1 : 0.6)) : most), 0);
    const proof = which && word > 1 ? seg(t, PROOF.from + (word - 2) * 0.9, PROOF.from + 0.4 + (word - 2) * 0.9) : 0;
    return Math.max(lit, proof);
  });
  const shown = which ? [0.5, 0.42, 0.58, 0.7].map((d) => out(seg(t, JOIN.from + JOIN.long * d, JOIN.from + JOIN.long * d + 0.8))) : [0, 0.75, 1.1, 1.4].map((d) => out(seg(t, d, d + 0.8)));
  return { beat, travels, boxes, words, shown };
}

export interface Now {
  lanes: [LaneNow, LaneNow];
  /** 0: the agent harness stands alone in the middle. 1: it has made room. */
  room: number;
  /** The agent, on its way into the design harness: 0 at full size, 1 in its box. */
  joins: number;
  joinLight: number;
  /** How near the first box is looked at, 1 to 0. */
  near: number;
  /** 1 while the view is close, and which box it looks at: 1.5 is between the second and the third. */
  close: number;
  look: number;
  /** The lines that pair the boxes of the two harnesses. */
  pairs: number[];
}

export function now(t: number): Now {
  const alone = seg(t, JOIN.from, JOIN.from + 1.5);
  return {
    lanes: [lane(0, t), lane(1, t)],
    room: inOut(alone),
    joins: inOut(seg(t, JOIN.from + 0.1, JOIN.from + 1.75)),
    joinLight: seg(t, JOIN.from, JOIN.from + 0.25),
    near: 1 - inOut(seg(t, 0.25, 1.9)),
    close: 1 - inOut(seg(t, TELLS[3]!.to - 0.25, JOIN.from + 0.9)),
    look: [[0.25, 1.9, 0.5], [TELLS[1]!.from + 0.6, TELLS[1]!.to, 1], [TELLS[2]!.from + 0.7, TELLS[2]!.to, -1], [TELLS[3]!.from + 0.4, TELLS[3]!.to - 0.5, 2]].reduce((sum, [a, b, by]) => sum + by! * inOut(seg(t, a!, b!)), 0),
    pairs: [0, 1, 2, 3].map((i) => inOut(seg(t, JOIN.from + 1.75 + i * 0.12, JOIN.from + 2.35 + i * 0.12))),
  };
}
