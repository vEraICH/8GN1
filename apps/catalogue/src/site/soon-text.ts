// The pages about what is not out yet. When one ships, its route in Site.tsx goes back to its own page:
// blocks.tsx, foundations.tsx and plugins.tsx are kept for that day.
import blocks from "./words/blocks.md?raw";
import foundations from "./words/foundations.md?raw";
import mcp from "./words/mcp.md?raw";
import plugins from "./words/plugins.md?raw";

export const SOON = {
  blocks: { title: "Blocks", lede: "A block is a recipe for a piece of a screen, built from the components.", words: blocks.trim() },
  plugins: { title: "Plug-ins", lede: "A plug-in is a package of its own, installed beside 8GN1, for work that stands on someone else's engine.", words: plugins.trim() },
  foundations: { title: "Foundations", lede: "The values every component is drawn from: room, height, corners, text and tones.", words: foundations.trim() },
  mcp: { title: "MCP Server", lede: "8GN1's design harness as tools your agent can call.", words: mcp.trim() },
};

export type Soon = keyof typeof SOON;

/** The words of one of them as plain text. */
export const soonText = (page: Soon) => `**Coming soon.** This is not out yet.\n\n${SOON[page].words}`;
