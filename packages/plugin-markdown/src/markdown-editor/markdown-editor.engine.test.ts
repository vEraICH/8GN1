import { describe, expect, it } from "vitest";
import { isNotInstalled } from "./markdown-editor.engine";

describe("isNotInstalled", () => {
  // What each tool says when `@milkdown/kit` is missing.
  it.each([
    ["Vite, built", 'Could not resolve "@milkdown/kit/core" imported by "@8gn1/plugin-markdown".'],
    ["Vite, while developing", 'Could not resolve "@milkdown/kit/core" imported by "@8gn1/plugin-markdown". Is it installed?'],
    ["webpack", "Cannot find module '@milkdown/kit/core'"],
    ["Node", "Cannot find package '@milkdown/kit' imported from /app/node_modules/@8gn1/plugin-markdown/dist/markdown-editor/markdown-editor.engine.js"],
    ["Chrome", "Failed to resolve module specifier '@milkdown/kit/core'"],
  ])("knows a missing engine: %s", (_tool, message) => expect(isNotInstalled(new Error(message))).toBe(true));

  it.each([
    ["Chrome", "Failed to fetch dynamically imported module: https://example.com/assets/core-B1a2.js"],
    ["Chrome, a server for development", "Failed to fetch dynamically imported module: http://localhost:5173/node_modules/@milkdown/kit/lib/core.js"],
    ["Safari", "Importing a module script failed."],
    ["webpack", "Loading chunk 417 failed.\n(error: https://example.com/417.js)"],
  ])("does not mistake a file that did not arrive for it: %s", (_tool, message) => expect(isNotInstalled(new Error(message))).toBe(false));
});
