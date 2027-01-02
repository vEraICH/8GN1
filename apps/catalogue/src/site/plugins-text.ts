// The words of the page Plug-ins and its plain-text copy. What a plug-in is called, how it is installed and what each
// of its components is for are its own package's words; nothing here names a plug-in's component.
import { plugins } from "../plugins";
import { SITE } from "./agent-files";
import words from "./words/plugins.md?raw";

export const pluginsLede = "A plug-in is a package of its own, installed beside 8GN1, for work that stands on someone else's engine.";

export const pluginsWords = words.trim();

/** Where the copy of one component's instructions stands, from the site's root. */
const at = (plugin: string, part: string) => `plugins/${plugin}/${part}.md`;

/** The page as Markdown. */
export const pluginsText = [
  ...plugins.flatMap((plugin) => [`## ${plugin.name}`, "", plugin.install, "", ...plugin.parts.map((part) => `- [${part.title}](${SITE}${at(plugin.slug, part.slug)}): ${part.purpose}`), ""]),
  pluginsWords,
].join("\n");

/** Every component's instruction file, with the code of its samples after it. */
export const pluginFiles: Record<string, string> = Object.fromEntries(
  plugins.flatMap((plugin) => plugin.parts.map((part) => [at(plugin.slug, part.slug), `${part.instructions.trimEnd()}\n\n## Code of the samples\n\n\`\`\`tsx\n${part.sampleFile}\n\`\`\`\n`])),
);
