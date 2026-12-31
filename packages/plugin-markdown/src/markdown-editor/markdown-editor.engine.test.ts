import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isNotInstalled, noneIsThere } from "./markdown-editor.engine";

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

describe("loadKit", () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => {
    vi.doUnmock("@milkdown/kit/plugin/history");
    vi.resetModules();
  });

  it("tries again after a load that failed, and then keeps what it got", async () => {
    const { loadKit } = await import("./markdown-editor.engine");
    vi.doMock("@milkdown/kit/plugin/history", () => {
      throw new Error("the file did not arrive");
    });
    await expect(loadKit()).rejects.toThrow("could not be loaded");
    vi.doUnmock("@milkdown/kit/plugin/history");
    const kit = await loadKit();
    expect(kit.history).toBeDefined();
    expect(loadKit()).toBe(loadKit());
  });

  it("says that an engine which lacks a name does not fit, and not that it is missing", async () => {
    vi.doMock("@milkdown/kit/plugin/history", () => ({ history: undefined }));
    const { loadKit } = await import("./markdown-editor.engine");
    await expect(loadKit()).rejects.toMatchObject({ name: "Error", message: expect.stringContaining('it has no "history"') });
  });
});

describe("noneIsThere", () => {
  const missing = { status: "rejected", reason: new Error("Cannot find module '@milkdown/kit/plugin/history'") } as const;
  const there = { status: "fulfilled", value: {} } as const;

  it("is true only when every part is missing: an engine with one part missing is installed and does not fit", () => {
    expect(noneIsThere([missing, missing])).toBe(true);
    expect(noneIsThere([there, missing])).toBe(false);
    expect(noneIsThere([missing, { status: "rejected", reason: new Error("the file did not arrive") }])).toBe(false);
  });
});

describe("the imports of the engine", () => {
  // Without these a client that has not installed the engine cannot build. Only a real build shows it, so the text is held to it here.
  it("each stand in the `try` and have a `catch` of their own, and no other file has one", () => {
    const source = readFileSync(join(__dirname, "markdown-editor.engine.ts"), "utf8");
    const body = source.slice(source.indexOf("  try {"), source.indexOf("  } catch (error) {"));
    const imports = source.match(/^ +import\("@milkdown\/kit\/.*$/gm) ?? [];
    expect(imports).toHaveLength(9);
    for (const line of imports) {
      expect(line).toMatch(/"\)\.catch\(pass\),$/);
      expect(body).toContain(line);
    }
    expect(source).not.toMatch(/^import (?!type ).*@milkdown/m);
    for (const file of ["markdown-editor.rich.tsx", "markdown-editor.tsx"]) {
      expect(readFileSync(join(__dirname, file), "utf8"), file).not.toMatch(/^import (?!type ).*@milkdown|import\("@milkdown/m);
    }
  });
});
