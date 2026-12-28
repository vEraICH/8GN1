// The story the design harness page tells, as numbers: where everything stands at a moment.
// Nothing here touches the page, so any moment can be drawn, on a server too. harness-stage.tsx draws it.
//
//  1. The parts of a design system burst out of the model and drift.
//  2. The model guesses a screen. It is crooked, some of it is wrong, and it falls apart.
//  3. The harness closes around it, one part at a time: guides, checks, proofs, living examples.
//  4. The same parts come together as a screen, straight, at the first try.

export const WIDE = 1200;
export const HIGH = 720;
const CX = WIDE / 2;
const CY = HIGH / 2;
export const RING = 312;
/** How long the story takes, in seconds. */
export const END = 14.6;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** How far `t` is from `a` to `b`, 0 to 1. */
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const out = (k: number) => 1 - (1 - k) ** 4;
const inOut = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);

/** The same "random" numbers every time, so a server and a browser draw the same picture. */
function numbers(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Colour = readonly [number, number, number];
/** Each kind of part has a colour on the dark ground, and one on the finished screen. */
const COLOURS = {
  ink: [[241, 241, 243], [29, 31, 32]],
  line: [[104, 110, 120], [226, 228, 232]],
  soft: [[150, 155, 165], [186, 190, 197]],
  card: [[62, 66, 74], [246, 246, 248]],
  brand: [[142, 115, 234], [110, 79, 212]],
  tint: [[92, 78, 150], [234, 229, 250]],
  good: [[70, 196, 146], [31, 157, 107]],
  warm: [[232, 176, 72], [214, 150, 32]],
} satisfies Record<string, [Colour, Colour]>;
const WRONG: Colour = [255, 107, 97];

interface Part {
  x: number;
  y: number;
  width: number;
  height: number;
  corner: number;
  colour: keyof typeof COLOURS;
}

export const SCREEN = { x: CX - 236, y: CY - 148, width: 472, height: 296 };

/** The finished screen, as the parts it is made of: a records app with its navigation, three numbers and a table. */
const PARTS: Part[] = (() => {
  const parts: Part[] = [];
  const add = (x: number, y: number, width: number, height: number, corner: number, colour: Part["colour"]) => parts.push({ x: SCREEN.x + x + width / 2, y: SCREEN.y + y + height / 2, width, height, corner, colour });
  add(16, 16, 20, 20, 6, "brand");
  add(44, 21, 42, 10, 5, "ink");
  add(12, 50, 84, 22, 6, "tint");
  add(20, 57, 48, 8, 4, "brand");
  for (const [i, w] of [54, 40, 58, 46].entries()) add(20, 85 + i * 24, w, 8, 4, "soft");
  add(128, 20, 118, 14, 7, "ink");
  add(318, 14, 60, 26, 7, "line");
  add(386, 14, 70, 26, 7, "brand");
  for (let i = 0; i < 3; i++) {
    const x = 128 + i * 112;
    add(x, 54, 104, 58, 9, "card");
    add(x + 12, 66, 44, 7, 3.5, "soft");
    add(x + 12, 82, [40, 52, 34][i]!, 16, 5, i === 1 ? "brand" : "ink");
  }
  for (let i = 0; i < 4; i++) {
    const y = 128 + i * 38;
    add(128, y + 36, 328, 1.6, 0.8, "line");
    add(130, y + 9, 18, 18, 9, (["brand", "warm", "good", "soft"] as const)[i]!);
    add(158, y + 14, [92, 74, 104, 82][i]!, 8, 4, "ink");
    add(298, y + 10, [58, 48, 62, 52][i]!, 16, 8, (["good", "warm", "tint", "good"] as const)[i]!);
    add(420, y + 14, 34, 8, 4, "soft");
  }
  return parts;
})();

const TURN = Math.PI * 2;
const PIECES = (() => {
  const next = numbers(8);
  const spread = () => {
    const angle = next() * TURN;
    const far = 0.35 + next() * 0.75;
    return { x: CX + Math.cos(angle) * far * 560, y: CY + Math.sin(angle) * far * 330 };
  };
  return PARTS.map((part, i) => {
    const lane = i % 3;
    return {
      part,
      first: spread(),
      second: spread(),
      turn: (next() - 0.5) * 300,
      spin: (next() - 0.5) * 50,
      sway: next() * TURN,
      late: next(),
      miss: { x: (next() - 0.5) * 60, y: (next() - 0.5) * 44, turn: (next() - 0.5) * 40 },
      wrong: i % 5 === 3,
      lane: 118 + lane * 52,
      place: ((Math.floor(i / 3) + lane * 0.33) / Math.ceil(PARTS.length / 3)) * TURN,
      way: lane === 1 ? -1 : 1,
    };
  });
})();

const DUST = (() => {
  const next = numbers(41);
  return Array.from({ length: 120 }, () => ({ angle: next() * TURN, far: 90 + next() * 620, size: 0.8 + next() * 1.7, near: (next() - 0.5) * 44, speed: 0.5 + next(), light: 0.25 + next() * 0.6 }));
})();

/** When each of the four parts of the harness starts to close, in seconds. */
export const CLOSES = [5.7, 6.9, 8.1, 9.3] as const;
const BURST = 11;
/** When each term of the equation lights up: the parts, the harness, the result. */
export const LIGHTS = { system: 0.9, harness: CLOSES[0], result: BURST + 0.9 };

export interface Moment {
  pieces: { x: number; y: number; turn: number; size: number; colour: string; light: number; width: number; height: number; corner: number }[];
  dust: { x: number; y: number; size: number; light: number }[];
  model: { x: number; y: number; r: number; halo: number; haloLight: number };
  screen: { size: number; light: number };
  ring: { r: number; closed: number[]; names: number[]; track: number; spin: number };
  lanes: number[];
  beam: { angle: number; light: number };
  waves: { r: number; light: number }[];
  tick: number;
  /** The outline of the guess. */
  guess: { light: number; turn: number; size: number };
  /** How close the scene is looked at. */
  near: number;
}

/** Everything at `t` seconds. */
export function moment(t: number): Moment {
  const draw = inOut(seg(t, BURST - 0.75, BURST));
  const free = seg(t, BURST, BURST + 1.6);
  const turnOf = 0.42 * Math.max(0, t - 5) + 1.5 * draw ** 2;
  const beamAt = seg(t, CLOSES[1] + 0.5, CLOSES[1] + 1.9);

  const pieces = PIECES.map((p, i) => {
    const { part } = p;
    const sway = (n: number) => Math.sin(t * (0.7 + p.late * 0.6) + p.sway + n) * 14;
    // Out of the model, then a guess, then apart again.
    const born = out(seg(t, 0.7 + p.late * 0.5, 2.1 + p.late * 0.5));
    const guess = inOut(seg(t, 2.7 + p.late * 0.35, 3.7 + p.late * 0.35));
    const fall = out(seg(t, 4.65 + p.late * 0.25, 5.9 + p.late * 0.25));
    let x = mix(CX, p.first.x + sway(0), born);
    let y = mix(CY, p.first.y + sway(2), born);
    let turn = p.turn * born + p.spin * t * born;
    x = mix(x, part.x + p.miss.x, guess);
    y = mix(y, part.y + p.miss.y, guess);
    turn = mix(turn, p.miss.turn, guess);
    x = mix(x, p.second.x + sway(1), fall);
    y = mix(y, p.second.y + sway(3), fall);
    turn = mix(turn, p.turn * 0.7 + p.spin * (t - 4), fall);
    // The harness takes hold: into an orbit, and the turning stops.
    const hold = inOut(seg(t, CLOSES[0] + 0.3 + p.late * 0.9, CLOSES[0] + 1.9 + p.late * 0.9));
    const angle = p.place + turnOf * p.way;
    const lane = p.lane * mix(1, 0.3, draw);
    x = mix(x, CX + Math.cos(angle) * lane, hold);
    y = mix(y, CY + Math.sin(angle) * lane, hold);
    turn = mix(turn, 0, hold);
    // And to its place on the screen, once.
    const late = (Math.abs(part.x - SCREEN.x) / SCREEN.width) * 0.45 + (Math.abs(part.y - SCREEN.y) / SCREEN.height) * 0.35;
    const land = out(seg(t, BURST + 0.05 + late, BURST + 1.05 + late));
    x = mix(x, part.x, land);
    y = mix(y, part.y, land);
    // In orbit a long part is shorter, so that the lanes stay clear.
    const orbit = hold * (1 - land);
    const width = mix(part.width, Math.min(part.width, 26), orbit);
    const height = mix(part.height, Math.max(3, Math.min(part.height, 14)), orbit);
    // Some of the guess is wrong. The checks find it when their beam comes by.
    const [dark, light] = COLOURS[part.colour];
    const passed = ((((angle + TURN / 4) % TURN) + TURN) % TURN) / TURN;
    const wrong = p.wrong ? seg(t, 3.7, 4.1) * (1 - seg(beamAt, passed * 0.86, passed * 0.86 + 0.08)) : 0;
    const colour = [0, 1, 2].map((n) => Math.round(mix(mix(dark[n]!, light[n]!, seg(land, 0.55, 0.95)), WRONG[n]!, wrong))).join(",");
    return { x, y, turn, size: mix(0.2, 1, born), colour: `rgb(${colour})`, light: seg(t, 0.7 + p.late * 0.5, 0.95 + p.late * 0.5) * mix(mix(0.72, 1, guess * (1 - fall)), 1, hold), width, height, corner: Math.min(part.corner, height / 2), i };
  });

  const gather = inOut(seg(t, CLOSES[0], CLOSES[3] + 0.8));
  const dust = DUST.map((d) => {
    const angle = d.angle + t * 0.03 * d.speed + turnOf * 0.55 * gather;
    const far = mix(mix(d.far, RING + d.near, gather) * mix(1, 0.9, draw * (1 - free)), d.far * 1.25, out(free));
    return { x: CX + Math.cos(angle) * far, y: CY + Math.sin(angle) * far * mix(0.8, 1, gather * (1 - free)), size: d.size, light: d.light * seg(t, 0, 1.4) * mix(0.6, 1, gather * (1 - free)) };
  });

  const beat = Math.max(0, Math.sin(t * 3.2)) * (t < BURST ? 1 : 0);
  const badge = inOut(seg(t, BURST + 1.5, BURST + 2.3));
  const wave = (from: number, to: number, r: number, light: number) => {
    const k = seg(t, from, to);
    return { r: mix(20, r, out(k)), light: k > 0 && k < 1 ? light * (1 - k) : 0 };
  };
  return {
    pieces,
    dust,
    model: {
      x: mix(CX, SCREEN.x + SCREEN.width - 34, badge),
      y: mix(CY, SCREEN.y + SCREEN.height, badge) - Math.sin(badge * Math.PI) * 70,
      r: (15 + beat * 3) * out(seg(t, 0.1, 0.7)) + badge * 13 + draw * (1 - free) * 14,
      halo: 26 + beat * 16,
      haloLight: 0.35 * seg(t, 0.4, 0.8) * (1 - free),
    },
    screen: { size: mix(0.24, 1, out(seg(t, BURST, BURST + 0.9))), light: seg(t, BURST, BURST + 0.18) },
    ring: {
      r: RING - 26 * draw * (1 - out(seg(t, BURST, BURST + 0.7))),
      closed: CLOSES.map((c) => inOut(seg(t, c, c + 0.95))),
      names: CLOSES.map((c) => out(seg(t, c + 0.45, c + 1.2))),
      track: seg(t, CLOSES[0] - 0.5, CLOSES[0] + 0.3),
      spin: turnOf * 30,
    },
    lanes: [0, 1, 2].map((n) => inOut(seg(t, CLOSES[2] + 0.2 + n * 0.18, CLOSES[2] + 1 + n * 0.18)) * (1 - seg(t, BURST - 0.6, BURST))),
    beam: { angle: beamAt * 360, light: Math.sin(Math.PI * beamAt) },
    waves: [wave(0.62, 2.2, 520, 0.7), wave(BURST, BURST + 1.5, 780, 0.95), wave(BURST + 0.14, BURST + 1.9, 780, 0.5), wave(BURST + 2.25, BURST + 3.3, 150, 0.8)],
    guess: { light: 0.9 * seg(t, 3.6, 4) * (1 - seg(t, 4.65, 5)), turn: -5 - 9 * seg(t, 4.6, 5) ** 2, size: 1.06 + 0.4 * out(seg(t, 4.65, 5.2)) },
    near: mix(1.7, 1, inOut(seg(t, 0.2, 2.6))) + 0.05 * draw * (1 - out(seg(t, BURST, BURST + 1))),
    tick: inOut(seg(t, BURST + 2.2, BURST + 2.65)),
  };
}
