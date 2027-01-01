// The words of the Get Started page and of the page about moving, kept apart from the layout so that
// the same words are published twice: as a page, and as a plain-text copy an agent can fetch without
// the site around it.
import { SITE } from "./agent-files";
import { checkYourWork } from "./groups";
import move from "./words/move.md?raw";
import start from "./words/start.md?raw";

export const startLede = "Give your agent this address. It finds its situation, follows the route and reports back.";
export const moveLede = "For a project that has its own copy of these components and wants the package instead.";

/** Get Started as Markdown. The part about the checker is the package's own text, so the site cannot
    say something the package does not. */
export const startText = start.replace("{{check}}", checkYourWork);

/** Every difference listed on this page was found by comparing the package with the copy it was made
    from, not written from memory. */
export const moveText = move;

/** In a plain text, a link to a page of this site goes to that page's own plain text. */
const toPage = new RegExp(`\\]\\(${SITE.replaceAll(".", "\\.")}([a-z-]+)/\\)`, "g");
const toText = (text: string) => text.replace(toPage, (_, page: string) => `](${SITE}${page === "components" ? "components/index" : page === "rules" ? "components/rules" : page}.md)`);

export const plain = (title: string, lede: string, address: string, text: string) => `# ${title}\n\n${lede}\n\nThe page with its layout: ${address}\n\n${toText(text.trim())}\n`;
