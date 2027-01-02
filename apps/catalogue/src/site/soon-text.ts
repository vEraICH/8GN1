// The pages about what is not out yet. When one ships, it gets a page of its own in Site.tsx and leaves this list.
import mcp from "./words/mcp.md?raw";

export const SOON = {
  mcp: { title: "MCP Server", lede: "8GN1's design harness as tools your agent can call.", words: mcp.trim() },
};

export type Soon = keyof typeof SOON;

/** The words of one of them as plain text. */
export const soonText = (page: Soon) => `**Coming soon.** This is not out yet.\n\n${SOON[page].words}`;
