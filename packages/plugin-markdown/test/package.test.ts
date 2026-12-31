import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "..");
const read = (file: string) => readFileSync(join(root, file), "utf8");
const pkg = JSON.parse(read("package.json")) as {
  exports: Record<string, unknown>;
  dependencies?: Record<string, string>;
  peerDependencies: Record<string, string>;
  peerDependenciesMeta: Record<string, { optional?: boolean }>;
};

describe("what a client gets", () => {
  it("the rich editor's helpers have an import path of their own", () => {
    expect(pkg.exports["./rich"]).toEqual({
      types: "./dist/markdown-editor/markdown-editor.rich.d.ts",
      import: "./dist/markdown-editor/markdown-editor.rich.js",
    });
    expect(existsSync(join(root, "src/markdown-editor/markdown-editor.rich.tsx"))).toBe(true);
  });

  it("the engines stand beside the package, and only the rich one may be left out", () => {
    expect(pkg.dependencies).toBeUndefined();
    expect(Object.keys(pkg.peerDependencies)).toEqual(expect.arrayContaining(["react-markdown", "remark-gfm", "@milkdown/kit"]));
    expect(pkg.peerDependenciesMeta).toEqual({ "@milkdown/kit": { optional: true } });
  });

  it("the stylesheet tells Tailwind where the class names are, and is offered", () => {
    expect(pkg.exports["./styles.css"]).toBe("./dist/styles.css");
    expect(read("src/styles.css")).toMatch(/^@source "\.\/";$/m);
  });

  it("the stylesheet draws the mark under a menu by the name that the editor gives it", () => {
    const name = /const ASIDE = "([^"]+)"/.exec(read("src/markdown-editor/markdown-editor.rich.tsx"))![1]!;
    expect(read("src/styles.css")).toContain(`::highlight(${name}) {`);
  });

  it("the version table begins 8GN1 at the first version with the door for plug-ins", () => {
    const proven = (JSON.parse(read("manifest.json")) as { proven: Record<string, unknown> }).proven;
    // 0.1.1 is published without `@8gn1/ui/plugin`, so the editor cannot run on it.
    expect(proven["@8gn1/ui"]).toEqual({ from: "0.2.0", below: "0.3.0" });
  });

  it("the version table names the history part that the tests ran with", () => {
    // The engine asks for any `^1.5.0` of it, and the editor uses a form of it that it does not promise. When the
    // installed one moves past the table, run the tests on it and widen the table.
    // pnpm keeps each package's own dependencies beside it: from the engine's kit to its prose, and on to the history.
    const beside = (of: string, name: string) => realpathSync(join(of.slice(0, of.lastIndexOf("node_modules") + "node_modules".length), name));
    const prose = beside(realpathSync(join(root, "node_modules/@milkdown/kit")), "@milkdown/prose");
    const installed = (JSON.parse(readFileSync(join(beside(prose, "prosemirror-history"), "package.json"), "utf8")) as { version: string }).version;
    const proven = (JSON.parse(read("manifest.json")) as { proven: Record<string, { from: string; below: string }> }).proven["prosemirror-history"]!;
    const number = (version: string) => version.split(".").reduce((sum, part) => sum * 1000 + Number(part), 0);
    expect(number(installed)).toBeGreaterThanOrEqual(number(proven.from));
    expect(number(installed)).toBeLessThan(number(proven.below));
  });
});
