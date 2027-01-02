// Every word of the design harness page's figures, kept apart from how they are drawn. The page draws from
// it and says it in words, and the plain-text copy an agent fetches is made from it, so the three agree.
import harness from "./words/harness.md?raw";

export const harnessLede = "8GN1 is an agent-first design system that ships with its design harness: the instructions, checks and proofs that let an agent build a screen right the first time.";

/** The two harnesses, box by box, in the order of the loop. */
export const HARNESSES = [
  {
    name: "Agent harness",
    means: "Turns a model into an agent that gets work done.",
    boxes: ["Model", "Agent harness", "Tools", "The work is done"],
    notes: ["It reasons", "", "Files, commands, web", ""],
    words: ["Instructions", "Tool calls", "Results", "Stop rule"],
  },
  {
    name: "Design harness",
    means: "Lets that agent build a screen right the first time.",
    boxes: ["Agent", "Design harness", "Design system", "The screen is right"],
    notes: ["A model in its harness", "", "The parts", ""],
    words: ["Guides", "Checks", "Proofs", "Living examples"],
  },
] as const;

/** What the two boxes of a pair have in common. */
export const SHARED = ["Does the thinking", "Guides and checks", "What it works with", "What comes out"] as const;

/** The story, one step at a time. `long` is how long a step moves, in seconds. */
export const STEPS = [
  { long: 3, who: "Agent harness", says: "It gives the model its task and its instructions." },
  { long: 2, who: "Agent harness", says: "The model asks for a tool, and the harness runs it." },
  { long: 2, who: "Agent harness", says: "The harness sends the result back to the model." },
  { long: 2.4, who: "Agent harness", says: "The model goes again, until the work is done." },
  { long: 4, who: "Design harness", says: "Now that whole agent becomes one part of a design harness." },
  { long: 2.2, who: "Design harness", says: "The guides tell the agent what each part is for." },
  { long: 2.8, who: "Design harness", says: "The agent builds a screen from the parts of the design system." },
  { long: 2.8, who: "Design harness", says: "The checks catch a mistake the moment it is made." },
  { long: 2.6, who: "Design harness", says: "The agent corrects it, and a person only has to approve." },
  { long: 3, who: "Design harness", says: "Proofs show that a fresh agent succeeds, and living examples show the result." },
] as const;
export const IN_SHORT = "The same loop, one level up. The agent is now the part that is guided and checked.";

export const PARTS = [
  { name: "Guides", when: "Before the agent builds", does: "Tell the agent what each part is for.", ours: "An instruction file with every component, and the rule book." },
  { name: "Checks", when: "While it builds", does: "Catch a mistake the moment it is made.", ours: "The checker, with rules named for 8GN1." },
  { name: "Proofs", when: "At every release", does: "Show that a fresh agent succeeds.", ours: "The exam, with its results published." },
  { name: "Living examples", when: "For people, at any time", does: "Show the result in a working app.", ours: "Sample apps built by agents from a stated intention. They come to this site in 0.2.x." },
];

const box = (which: 0 | 1, i: number) => {
  const h = HARNESSES[which];
  const more = i === 1 ? h.words.join(", ") : h.notes[i];
  return more ? `${h.boxes[i]}: ${more}` : h.boxes[i];
};
/** The rows of the comparison: what a pair shares, then its box in each harness. */
export const PAIRS = SHARED.map((shares, i) => ({ shares, agent: box(0, i)!, design: box(1, i)! }));

const comparison = [
  ...HARNESSES.map((h) => `- **${h.name}:** ${h.means}`),
  "",
  `| | ${HARNESSES.map((h) => h.name).join(" | ")} |`,
  "| --- | --- | --- |",
  ...PAIRS.map((p) => `| ${p.shares} | ${p.agent} | ${p.design} |`),
  "",
  "Step by step:",
  "",
  ...STEPS.map((s, i) => `${i + 1}. ${s.who}: ${s.says}`),
  "",
  IN_SHORT,
].join("\n");

const parts = ["A person states the intention.", "", ...PARTS.map((p, i) => `${i + 1}. **${p.name}** (${p.when.toLowerCase()}): ${p.does} In 8GN1: ${p.ours}`), "", "A person approves the result."].join("\n");

/** The whole page as Markdown, with its figures in words. */
export const harnessText = harness.replace("{{equation}}", comparison).replace("{{parts}}", parts);
