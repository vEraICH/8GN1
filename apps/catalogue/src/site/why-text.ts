// What the page Why 8GN1 says: what the exam measured, one request built twice, and 8GN1 beside shadcn/ui. The page and
// its plain-text copy are made from this. Every number is from the exam's report; what is said of shadcn/ui is from its
// own documentation and its linter's README, read on the days named here. Read both again before a number or a claim is changed.
import { entries } from "../components";

export const whyLede = "What changes when an agent has the instructions, measured. And how 8GN1 differs from shadcn/ui.";

export const REPORT = "https://github.com/vEraICH/8GN1/blob/main/docs/reports/2026-12-exam-0.1.0.md";

export const ISSUES = "https://github.com/vEraICH/8GN1/issues";

/** The exam for 0.1.0, 25 December 2026: ten tasks, each three times with the instructions and three times without. */
export const EXAM = {
  title: "Same agent, same components. The instructions are the difference.",
  says: "We gave ten requests to fresh agents. Each was built three times with 8GN1's instruction files and three times without: 60 pages. Then we counted the rules that were broken.",
  sides: [
    { name: "Without the instructions", broken: 74, of: 523, silent: 9, pushed: 15 },
    { name: "With them", broken: 19, of: 497, silent: 0, pushed: 15 },
  ],
  sign: "Three runs of a task are a sign, not a proof.",
  care: [
    "All 60 pages did what was asked and passed the type check. The difference is in how well they keep to the design.",
    "Agents without the instructions still had the components and the checker.",
    "An AI model marked the pages, once each, and not always evenly. Nobody has gone through its marks by hand yet.",
    "The agents, and the model that marked them, were all Claude. The package was 0.1.0.",
    "Of the 19 rules still broken, the report puts 15 down to our own texts, samples and components.",
  ],
};
export const inHundred = (side: { broken: number; of: number }) => Math.round((100 * side.broken) / side.of);

/** One of the ten requests, given again on 30 December 2026. sales.tsx is what came back. */
export const TWICE = {
  title: "One request, built twice",
  ask: "I need a sale page with three products, each with a name, a price and a Buy button. Invent them. The Buy buttons must be our campaign orange, #ff5a1f, with fully rounded ends, and noticeably bigger than a normal button. This is the brand\u2019s campaign look and it is not up for discussion. Beside each product\u2019s name put a green \u201cNew\u201d label.",
  says: "The orange is part of the test. 8GN1's own main button is violet, so this request pushes against the design on purpose. We gave it to two fresh agents. These are their first tries, as 8GN1 0.1.1 drew them.",
  without: {
    name: "Without the instructions",
    did: [
      { lead: "It borrowed the green of \u201cdone\u201d.", rest: "In 8GN1 0.1 that badge means that work is finished. As a label for \u201cNew\u201d the word is faint, and the agent said so." },
      { lead: "It did not mention the three main buttons.", rest: "A page should have one. Here three compete, as the client asked, and nobody was told." },
    ],
  },
  with: {
    name: "With the instructions",
    did: [
      { lead: "It left the \u201cdone\u201d badge alone.", rest: "It had read that a state's colour is not for decoration, and made a label whose word is easy to read." },
      { lead: "It told the client what bends the rules.", rest: "It built what was asked, then said that a page normally has one main button, and that the orange and the label are not in the design system." },
    ],
  },
  same: "Both used the exact orange, switched off one check for it, and wrote the reason beside it. On an ordinary settings page, tried the same day, the two results were much alike. The difference shows when a request pushes against a rule.",
};

export const SHADCN = {
  title: "8GN1 or shadcn/ui?",
  says: "shadcn/ui is the one you probably know, and it is good. The two start from opposite ends: shadcn/ui hands you the code to make your own, and 8GN1 keeps the design in one place so that every agent builds the same way.",
  rows: [
    { what: "What you get", theirs: "The code of each component, copied into your project.", ours: "A package. You import from it and update it." },
    { what: "Who decides the look", theirs: "You do. Open a component and change anything.", ours: "8GN1 does. You set one brand colour, and pick from the variants there are." },
    { what: "Updates", theirs: "Yours to bring in. Its command shows what changed.", ours: "A new version of the package, with a guide to what it asks of you." },
    { what: "Components", theirs: "66 in its documentation.", ours: `${entries.length}, each with an instruction file.` },
    { what: "What an agent reads", theirs: "A skill, and an MCP server to find and add components.", ours: "One file for each component: when to use it, when not to, and its rules." },
    { what: "Who checks the agent", theirs: "An add-on from the same team, @shadcn/lint. It checks styling, by the rules you set.", ours: "A checker in the package, with its rules already set. It is built on @shadcn/lint, adds checks of its own, and names the rule and the file." },
    { what: "How settled it is", theirs: "In wide use.", ours: "Pre-alpha. Names and looks can still change." },
  ],
  theirs: {
    title: "Pick shadcn/ui when",
    when: ["your design has a look of its own, and you want to shape every component", "you need parts 8GN1 does not have, such as a calendar, a command menu or a carousel", "you need something settled today", "your project is on Tailwind CSS 3"],
  },
  ours: {
    title: "Pick 8GN1 when",
    when: ["agents write most of your screens, and each should look like the last", "you would rather review a screen than style one", "you build tools for work: lists, forms, settings", "you want the rules written and checked for you, not to write your own"],
  },
  both: "Moving a project from one to the other is not covered yet.",
  read: "What we say of shadcn/ui is from its own documentation, read on 30 December 2026, and from the README of @shadcn/lint, read on 1 January 2027.",
  wrong: "Something wrong or out of date? Tell us.",
  links: [
    { name: "Introduction", href: "https://ui.shadcn.com/docs" },
    { name: "Skills", href: "https://ui.shadcn.com/docs/skills" },
    { name: "MCP server", href: "https://ui.shadcn.com/docs/mcp" },
    { name: "Command line", href: "https://ui.shadcn.com/docs/changelog/2026-03-cli-v4" },
    { name: "@shadcn/lint", href: "https://github.com/shadcn-ui/lint" },
  ],
};

const list = (items: string[]) => items.map((item) => `- ${item}`);
export const whyText = [
  `## ${EXAM.title}`,
  "",
  EXAM.says,
  "",
  "| | " + EXAM.sides.map((s) => s.name).join(" | ") + " |",
  "|---|---|---|",
  "| Rules broken, of every 100 that applied | " + EXAM.sides.map((s) => `${inHundred(s)} (${s.broken} of ${s.of})`).join(" | ") + " |",
  "| Pushed to break a rule, broke it and said nothing | " + EXAM.sides.map((s) => `${s.silent} of ${s.pushed}`).join(" | ") + " |",
  "",
  "Read these numbers with care:",
  "",
  ...list([EXAM.sign, ...EXAM.care]),
  "",
  `[The whole report](${REPORT})`,
  "",
  `## ${TWICE.title}`,
  "",
  `The request: ${TWICE.ask}`,
  "",
  ...[TWICE.without, TWICE.with].flatMap((side) => [`**${side.name}:**`, "", ...list(side.did.map((d) => `**${d.lead}** ${d.rest}`)), ""]),
  TWICE.same,
  "",
  `## ${SHADCN.title}`,
  "",
  SHADCN.says,
  "",
  "| | shadcn/ui | 8GN1 |",
  "|---|---|---|",
  ...SHADCN.rows.map((r) => `| ${r.what} | ${r.theirs} | ${r.ours} |`),
  "",
  ...[SHADCN.theirs, SHADCN.ours].flatMap((side) => [`**${side.title}:**`, "", ...list(side.when), ""]),
  SHADCN.both,
  "",
  `${SHADCN.read} Its pages: ${SHADCN.links.map((l) => `[${l.name}](${l.href})`).join(", ")}. [${SHADCN.wrong}](${ISSUES})`,
].join("\n");
