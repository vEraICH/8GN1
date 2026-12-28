import { existsSync, readFileSync } from "node:fs";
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
});
