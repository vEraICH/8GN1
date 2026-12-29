// The three example screens: what each is, the words to ask an agent for one like it, and its own code.
// The page and its plain-text copy are both made from this.
import bookings from "../examples/bookings.tsx?raw";
import newBooking from "../examples/new-booking.tsx?raw";
import today from "../examples/today.tsx?raw";
import { SITE } from "./agent-files";
import { entries } from "./shared";

export const examplesLede = "Whole screens, made only from the components. Use them here, then take the code or ask your agent for one of your own.";

const FIRST = "Read node_modules/@8gn1/ui/dist/components/index.md first.";

export interface Example {
  id: "bookings" | "new-booking" | "today";
  title: string;
  says: string;
  ask: string;
  /** Rules that can be seen at work in it. */
  look: string[];
  /** Folder names of the components in it. */
  parts: string[];
  code: string;
}

export const EXAMPLES: Example[] = [
  {
    id: "bookings",
    title: "A list to work in",
    says: "Find a booking, narrow the list, and act on a row.",
    ask: `${FIRST} Then build a screen that lists our bookings: the boat, its berth, its state, who handles it, when it leaves and the fee. People can search the list and narrow it by state. From a row they can send the bill or cancel the booking.`,
    look: ["Search for a name that is not there. The empty list says so, and offers the way back.", "Cancel a booking. It asks first, and names the boat.", "Overdue has a colour and a word. The colour never stands alone."],
    parts: ["table", "segmented", "input", "dropdown-menu", "avatar-stack", "confirm-dialog", "empty-state", "toaster", "button"],
    code: bookings,
  },
  {
    id: "new-booking",
    title: "A form",
    says: "A few fields, and errors that help.",
    ask: `${FIRST} Then build a form for a new booking: the boat, its length, the day it arrives, the berth and a note. The boat and its length are required. Confirm when the booking is made.`,
    look: ["Press the main button while the form is empty. Each error says what to type.", "Every field has a label that stays in view.", "One main button. The other one is quieter."],
    parts: ["card", "input", "button", "toaster"],
    code: newBooking,
  },
  {
    id: "today",
    title: "A day at a glance",
    says: "What is done, what is coming, and who is on duty.",
    ask: `${FIRST} Then build a page for the day in the harbour: the jobs with a tick box and how many are done, the boats that arrive and leave today, who is on duty, and a switch for storm warnings.`,
    look: ["Tick a job. The bar and the words above it move together.", "The switch says what it is, on or off.", "An agent on duty has a mark of its own among the people."],
    parts: ["card", "progress", "input", "tabs", "avatar-stack", "switch"],
    code: today,
  },
];

/** What the code expects of the app around it. */
export const needsOf = (example: Example) => (example.parts.includes("toaster") ? "The app has one ToasterProvider near its top. That is where the message at the end shows." : undefined);

export const partsOf = (example: Example) => example.parts.map((slug) => entries.find((e) => e.slug === slug)).filter((e) => e !== undefined);

export const examplesText = EXAMPLES.flatMap((example) => [
  `## ${example.title}`,
  "",
  example.says,
  "",
  "### Ask for one like it",
  "",
  "```text",
  example.ask,
  "```",
  "",
  "### What to look at",
  "",
  ...example.look.map((line) => `- ${line}`),
  "",
  `### Made from`,
  "",
  ...partsOf(example).map((e) => `- [${e.title}](${SITE}components/${e.slug}/${e.slug}.md)`),
  "",
  "### The code",
  "",
  ...(needsOf(example) ? [needsOf(example)!, ""] : []),
  "```tsx",
  example.code.trim(),
  "```",
  "",
]).join("\n");
