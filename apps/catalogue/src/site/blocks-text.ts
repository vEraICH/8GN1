// The words of the page Blocks for an agent: the package's own index of the blocks, with its links written in full.
import index from "../../../../packages/ui/src/blocks/index.md?raw";
import { SITE } from "./agent-files";

export const blocksLede = "Recipes for the pieces of a screen that many apps need, for your agent to build from.";

export const blocksText = index.replace(/^# .+\n+/, "").replace(/\]\((?!https?:)([^)]+)\)/g, `](${SITE}blocks/$1)`);
