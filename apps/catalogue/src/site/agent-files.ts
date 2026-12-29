// What an agent can be given and what it can read. The page For Agents, its plain-text copy and llms.txt
// are all made from this, so they agree.
import words from "./words/agents.md?raw";

export const SITE = "https://veraich.github.io/8GN1/";
const PACKAGE = "node_modules/@8gn1/ui/dist/";

export const agentsLede = "Everything an agent can read and run to build with 8GN1, and what to say to it first.";

/** Words to hand to an agent, each with what it is for. */
export const ASKS = [
  {
    title: "To set 8GN1 up",
    says: "Paste this to your agent, in your project. It finds which route fits, follows it and reports back.",
    what: "the words that set 8GN1 up",
    text: `Set up 8GN1 in this project. Read ${SITE}start.md first, follow the route that fits this project, and finish with the report it asks for.`,
  },
  {
    title: "To keep it in mind",
    says: "Put this in the note your agent reads when it starts, such as AGENTS.md. Then every screen after the first is built the same way.",
    what: "the line for the agent's note",
    text: `Before you write interface code, read ${PACKAGE}components/index.md.`,
  },
];

export interface AgentFile {
  title: string;
  /** When an agent reads it, and what it finds. */
  says: string;
  /** Its path from the site's root. */
  path: string;
  /** Whether the package carries it too, at the same path in its `dist` folder. */
  packed?: boolean;
}

/** In the order an agent meets them. */
export const FILES: AgentFile[] = [
  { title: "The list of everything", says: "To find its way. Each text on this site, with its address.", path: "llms.txt" },
  { title: "Get Started", says: "To set 8GN1 up in a new project or an existing one.", path: "start.md" },
  { title: "Component index", says: "To choose a component. What each one is for, and how to check the work.", path: "components/index.md", packed: true },
  { title: "Rule Book", says: "Before the first screen. The rules that are true for every component.", path: "components/rules.md", packed: true },
  { title: "One component", says: "Before using it: when to, when not to, its options and its rules. This is Button's. Every component has one, at an address made the same way.", path: "components/button/button.md", packed: true },
  { title: "Example Screens", says: "To see whole screens. The code of each, and the words that ask for one like it.", path: "examples.md" },
  { title: "Upgrade Guide", says: "To move a project to a newer version. The steps, and what each version asks.", path: "upgrade.md" },
];

export const inPackage = (file: AgentFile) => (file.packed ? PACKAGE + file.path : undefined);

/** Which of the two copies to read. */
export const WHICH = "Inside a project, read the copy in the package. It belongs to the version that is installed. The copy on this site belongs to the site, and can be newer.";

export const agentsWords = words;

/** The whole page as Markdown. */
export const agentsText = [
  "## Give this to your agent",
  "",
  ...ASKS.flatMap((ask) => [`### ${ask.title}`, "", ask.says, "", "```text", ask.text, "```", ""]),
  "## What it can read",
  "",
  WHICH,
  "",
  ...FILES.map((file) => {
    const packed = inPackage(file);
    return `- **[${file.title}](${SITE}${file.path}):** ${file.says}${packed ? ` In the package: \`${packed}\`` : ""}`;
  }),
  "",
  words.trim(),
].join("\n");
