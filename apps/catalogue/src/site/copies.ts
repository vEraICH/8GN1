// The site as plain text, for an agent. Every file below is served next to the page it belongs to, and
// llms.txt at the site's root lists them all. The components' and blocks' files are the package's own, in
// the package's own folders, so a link from one to another works here too. A component's file has one thing more here:
// the code of its samples. Nothing here names a component.
import manifesto from "../../../../design-system-manifesto.md?raw";
import componentsIndex from "../../../../packages/ui/src/components/index.md?raw";
import rules from "../../../../packages/ui/src/components/rules.md?raw";
import { entries, type Entry } from "../components";
import { newIn } from "./arrived";
import { checkerLede, checkerText } from "./checker-text";
import { SITE, agentsLede, agentsText } from "./agent-files";
import { harnessLede, harnessText } from "./harness-text";
import { groups } from "./groups";
import { accessibilityLede, accessibilityText, early, newest, releasesLede, releasesText } from "./record";
import { whyLede, whyText } from "./why-text";
import { blocksLede, blocksText } from "./blocks-text";
import { foundationsLede, foundationsText } from "./foundations-text";
import { pluginFiles, pluginsLede, pluginsText } from "./plugins-text";
import { SOON, soonText, type Soon } from "./soon-text";
import { moveLede, plain, startLede } from "./start-text";
import { examplesLede, examplesText } from "./examples-text";
import { upgradeLede, upgradeText } from "./upgrade-text";
import { themingLede, themingText } from "./theming-text";

const blockFiles = import.meta.glob<string>(["../../../../packages/ui/src/blocks/index.md", "../../../../packages/ui/src/blocks/*/*.md", "../../../../packages/ui/src/blocks/*/*.example.tsx"], { eager: true, query: "?raw", import: "default" });
const after = (path: string, folder: string) => path.slice(path.indexOf(folder));

/** A component's instructions, with the code of its samples under the list of them. */
const withCode = ({ instructions, sampleFile }: Entry) => {
  if (!sampleFile) return instructions;
  const code = `## Code of the samples\n\nEach name in the list above is one of these. Take the one you need, with the helpers it uses.\n\n\`\`\`tsx\n${sampleFile}\n\`\`\`\n\n`;
  const at = instructions.search(/^## Rules$/m);
  return at < 0 ? `${instructions.trimEnd()}\n\n${code}` : instructions.slice(0, at) + code + instructions.slice(at);
};

/** The plain text at each address, by its path from the site's root. Get Started and Moving have files of their own. */
const texts: Record<string, string> = {
  "why.md": plain("Why 8GN1 ?", whyLede, `${SITE}why/`, whyText),
  "harness.md": plain("Design Harness", harnessLede, `${SITE}harness/`, harnessText),
  "manifesto.md": manifesto,
  "agents.md": plain("For Agents", agentsLede, `${SITE}agents/`, agentsText),
  "checker.md": plain("Checker", checkerLede, `${SITE}checker/`, checkerText),
  "theming.md": plain("Theming", themingLede, `${SITE}theming/`, themingText),
  ...Object.fromEntries((Object.keys(SOON) as Soon[]).map((page) => [`${page}.md`, plain(SOON[page].title, SOON[page].lede, `${SITE}${page}/`, soonText(page))])),
  "blocks.md": plain("Blocks", blocksLede, `${SITE}blocks/`, blocksText),
  "plugins.md": plain("Plug-ins", pluginsLede, `${SITE}plugins/`, pluginsText),
  "foundations.md": plain("Foundations", foundationsLede, `${SITE}foundations/`, foundationsText),
  ...pluginFiles,
  "releases.md": plain("Releases", releasesLede, `${SITE}releases/`, releasesText),
  "upgrade.md": plain("Upgrade Guide", upgradeLede, `${SITE}upgrade/`, upgradeText),
  "examples.md": plain("Example Screens", examplesLede, `${SITE}examples/`, examplesText),
  "accessibility.md": plain("Accessibility", accessibilityLede, `${SITE}accessibility/`, accessibilityText),
  "components/index.md": componentsIndex,
  "components/rules.md": rules,
  ...Object.fromEntries(entries.map((e) => [`components/${e.slug}/${e.slug}.md`, withCode(e)])),
  // The component index and the page Blocks link to these.
  ...Object.fromEntries(Object.entries(blockFiles).map(([path, text]) => [after(path, "blocks/"), text])),
};

const line = (title: string, path: string, says: string) => `- [${title}](${SITE}${path}): ${says}`;
const llms = [
  "# 8GN1",
  "",
  `> What tomorrow is built on. ${harnessLede} For React, with Tailwind. Open source, under the MIT licence.`,
  "",
  `**Who it is for:** people whose agents write most of the screens of a React app for work: lists, forms, settings, records. **Use something else** for a marketing page, for a look of your own in every component, or for a part 8GN1 does not have, such as a calendar. [Why 8GN1 ?](${SITE}why.md) compares it with shadcn/ui.`,
  "",
  `**Before you install it,** look at the project. 8GN1 needs React 18.3 or 19 and Tailwind CSS 4. Its checker runs in oxlint 1.80 or later, or in ESLint 9.30 or later with TypeScript 5 or 6.0. With React 18.2 or Tailwind CSS 3, stop and tell the project's owner: [Get Started](${SITE}start.md) says why.`,
  "",
  "**To write a screen,** read the component index and the rule book, then the file of each component you use. That file has the code of its samples. Everything is imported from `@8gn1/ui`. If you cannot run the checker, say that the code is not checked. Every link below is plain text.",
  "",
  `To try it from nothing, with no project yet, follow "To build a first screen" in [For Agents](${SITE}agents.md). To add it to a project, or to install it by hand, follow [Get Started](${SITE}start.md). To look first, open the [Component index](${SITE}components/index.md).`,
  "",
  `The newest version is ${newest}. Install it with \`npm install @8gn1/ui\`.`,
  "",
  ...(early ? [`${early.label}: ${early.says.replace("Names", "names")} ${early.more}: [Upgrade Guide](${SITE}upgrade.md).`, ""] : []),
  "## Start here",
  "",
  line("For Agents", "agents.md", agentsLede),
  line("Get Started", "start.md", startLede),
  line("Moving to the package", "move.md", moveLede),
  line("Component index", "components/index.md", "Every component and what it is for, and how to check your work."),
  line("Rule Book", "components/rules.md", "The rules that are true for every component."),
  line("Blocks", "blocks.md", blocksLede),
  line("Plug-ins", "plugins.md", pluginsLede),
  line("Checker", "checker.md", checkerLede),
  line("Theming", "theming.md", themingLede),
  line("Foundations", "foundations.md", foundationsLede),
  line("Example Screens", "examples.md", examplesLede),
  line("Upgrade Guide", "upgrade.md", upgradeLede),
  "",
  "## About",
  "",
  line("Why 8GN1 ?", "why.md", "What the instructions change, measured, and how 8GN1 differs from shadcn/ui."),
  line("Design Harness", "harness.md", "What a design harness is, compared with an agent harness, and its four parts."),
  line("Manifesto", "manifesto.md", "What 8GN1 is for, and what decides when a choice is unclear."),
  line("Releases", "releases.md", releasesLede),
  line("Accessibility", "accessibility.md", accessibilityLede),
  "",
  "## Coming soon, not out yet",
  "",
  ...(Object.keys(SOON) as Soon[]).map((page) => line(SOON[page].title, `${page}.md`, SOON[page].lede)),
  ...groups.flatMap((g) => ["", `## Components: ${g.name}`, "", ...g.entries.map((e) => line(e.title, `components/${e.slug}/${e.slug}.md`, newIn(e.slug) ? `${e.purpose} ${newIn(e.slug)}.` : e.purpose))]),
  "",
].join("\n");

export const copies: Record<string, string> = { ...texts, "llms.txt": llms };
