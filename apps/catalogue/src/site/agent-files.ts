// What an agent can be given and what it can read. The page For Agents, its plain-text copy and llms.txt
// are all made from this, so they agree.
import words from "./words/agents.md?raw";

export const SITE = "https://8gn1.dev/";
const PACKAGE = "node_modules/@8gn1/ui/dist/";

export const agentsLede = "Everything an agent can read and run to build with 8GN1, and what to say to it first.";

/** What the box on the first page asks for until a reader writes their own, and a few more to choose from. */
export const IDEAS = ["a bookings list with a filter", "a sign-up form for a sailing course", "a settings page for notifications", "a team directory with search"];

/** Everything an agent needs to build one screen from nothing: in a new project, from the package alone, because many
    of them can reach npm and not this site. Tried word for word in an empty folder: change it only with a new try. */
export const firstWords = (ask: string) => `Build this screen in React: ${ask.trim() || IDEAS[0]}

Use 8GN1 for it, the design system in the npm package @8gn1/ui. If you cannot run commands here, go straight to "Without commands" at the end.

1. Make a new project in a folder of its own, and leave any other code here as it is. If this tool has already made one with React and Tailwind CSS 4, use that. Otherwise run: npm create vite@latest 8gn1-first-screen -- --template react-ts. Keep its TypeScript and its linter, oxlint. Add tailwindcss and @tailwindcss/vite, with the plugin in vite.config.ts. Remove the template's sample page, its CSS and its pictures.
2. Install @8gn1/ui, and make this line the whole of src/index.css: @import "@8gn1/ui/styles/theme.css";
3. Read ${PACKAGE}components/index.md and rules.md beside it. Choose your components there, then read the file of each one you choose. Do not go by memory.
4. Build the screen from them, with sample data I can try it with. If no component fits, use plain text or layout.
5. Set up the checker as index.md says: in a new Vite project that is its oxlint route. Run npm run lint until it reports nothing, then run the build.
6. Show me the screen running, or give me the command and the address. Say in a few lines what you built, what you guessed, and which component was missing.

Without commands: read ${SITE}components/index.md and ${SITE}components/rules.md, then the file of each component you choose. If you cannot open them, stop and tell me. Do not write the code from memory. Import the components from "@8gn1/ui". Give me the screen in one file, and the commands from steps 1, 2 and 5 for me to run. Say that the code is not checked yet, and ask me to paste what the checker prints.`;

export interface App {
  name: string;
  /** What the reader gets there, in a few words. */
  gives: string;
  /** Its own address with the words filled in, or, without `filled`, the page to paste them on. */
  href: (words: string) => string;
  filled: boolean;
}

const filledIn = (start: string) => (words: string) => start + encodeURIComponent(words);

/** The apps a reader can open with the words in them. None sends them by itself. The first four say how in their own
    docs. ChatGPT's way is known from other sites only, and Gemini has none, so there the words are copied. */
export const APPS: App[] = [
  { name: "Claude Code", gives: "Builds it in the browser", href: filledIn("https://claude.ai/code?prompt="), filled: true },
  { name: "Codex", gives: "Builds it, in its app", href: filledIn("codex://new?prompt="), filled: true },
  { name: "Grok Build", gives: "Builds it, in its app", href: filledIn("https://cursor.com/link/prompt?text="), filled: true },
  { name: "Lovable", gives: "Builds it in the browser", href: filledIn("https://lovable.dev/#prompt="), filled: true },
  { name: "ChatGPT", gives: "Writes you the code", href: filledIn("https://chatgpt.com/?q="), filled: true },
  { name: "Gemini", gives: "Writes you the code", href: () => "https://gemini.google.com/app", filled: false },
];

/** Words to hand to an agent, each with what it is for. */
export const ASKS = [
  {
    title: "To build a first screen",
    says: "Paste this where you have nothing yet. It makes a new project, builds the screen and checks it. Put your own wish in the first line.",
    what: "the words that build a first screen",
    text: firstWords(IDEAS[0]!),
  },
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
  { title: "One component", says: "Before using it: when to, when not to, its options and its rules. This is Button's, and every component has one at an address made the same way. The copy here also has the code of its samples.", path: "components/button/button.md", packed: true },
  { title: "Blocks", says: "Before a piece of a screen that is a block already, such as a choice that must be confirmed. Recipes to build from.", path: "blocks.md" },
  { title: "Plug-ins", says: "For charts and for Markdown. What each package gives, and how to install it.", path: "plugins.md" },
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
