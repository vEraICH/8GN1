import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The component index is what an agent reads first, and what the catalogue takes its groups from.
const here = __dirname;
const index = readFileSync(join(here, "index.md"), "utf8");
const folders = readdirSync(here).filter((name) => statSync(join(here, name)).isDirectory() && existsSync(join(here, name, `${name}.md`)));

/** The groups, in the order written: each "## Name" before "## Blocks", with the folders its table links to. */
const groups = index
  .split(/^## (?:Blocks|Check your work)$/m)[0]!
  .split(/^## /m)
  .slice(1)
  .map((block) => ({
    name: block.split("\n")[0]!.trim(),
    rows: [...block.matchAll(/^\| (.+?) \| (.+?) \| \[.+?\]\(([a-z-]+)\/\3\.md\) \|$/gm)].map((m) => ({ title: m[1]!, purpose: m[2]!, folder: m[3]! })),
  }));

describe("the component index", () => {
  it("has the six groups, in order", () => {
    expect(groups.map((g) => g.name)).toEqual(["Actions", "Forms", "Layout and content", "Overlays", "Feedback", "Status and people"]);
    // The page says how many there are.
    expect(index).toContain("The components are in six groups.");
  });

  it("puts every component in exactly one group", () => {
    const listed = groups.flatMap((g) => g.rows.map((r) => r.folder));
    expect([...listed].sort()).toEqual([...folders].sort());
  });

  it("names no folder that does not exist, and leaves no group empty", () => {
    for (const group of groups) {
      expect(group.rows.length, group.name).toBeGreaterThan(0);
      for (const row of group.rows) expect(folders, `${group.name}: ${row.folder}`).toContain(row.folder);
    }
  });

  it("gives each component the purpose its own file gives", () => {
    for (const row of groups.flatMap((g) => g.rows)) {
      const file = readFileSync(join(here, row.folder, `${row.folder}.md`), "utf8");
      expect(row.purpose, row.folder).toBe(/## Purpose\s+([^\n]+)/.exec(file)?.[1]);
    }
  });
});

describe("the plug-ins in the index", () => {
  const packages = join(here, "../../..");
  const plugins = readdirSync(packages)
    .filter((folder) => folder.startsWith("plugin-") && existsSync(join(packages, folder, "package.json")))
    .map((folder) => {
      const from = join(packages, folder);
      const pkg = JSON.parse(readFileSync(join(from, "package.json"), "utf8")) as { name: string; files: string[]; exports: Record<string, unknown> };
      const components = readdirSync(join(from, "src")).filter((name) => existsSync(join(from, "src", name, `${name}.md`)));
      return { ...pkg, readme: readFileSync(join(from, "README.md"), "utf8"), components };
    });
  const section = index.split(/^## Plug-ins$/m)[1]!.split(/^## /m)[0]!;
  const rows = [...section.matchAll(/^\| `(@8gn1\/plugin-[a-z-]+)` \| [^|]+ \| `(npm install [^`]+)` \| `([^`]+)` \|$/gm)].map((m) => ({ name: m[1]!, install: m[2]!, path: m[3]! }));

  it("names every package in packages/plugin-*, once, and no other", () => {
    expect(rows.map((r) => r.name).sort()).toEqual(plugins.map((p) => p.name).sort());
  });

  it("sends an agent from each to its instruction files, in the installed package", () => {
    for (const plugin of plugins) {
      const row = rows.find((r) => r.name === plugin.name)!;
      expect(row.path, plugin.name).toBe(`node_modules/${plugin.name}/README.md`);
      expect(plugin.files, plugin.name).toEqual(expect.arrayContaining(["README.md", "dist"]));
      expect(plugin.readme, plugin.name).toContain(row.install);
      expect(plugin.exports["./styles.css"], plugin.name).toBeDefined();
      expect(section, plugin.name).toContain(`@import "${plugin.name}/styles.css";`);
      expect(plugin.components.length, plugin.name).toBeGreaterThan(0);
      for (const component of plugin.components) expect(plugin.readme, `${plugin.name}: ${component}`).toContain(`\`dist/${component}/${component}.md\``);
    }
  });
});

describe("what ships beside the index", () => {
  const pkg = JSON.parse(readFileSync(join(here, "../../package.json"), "utf8")) as { exports: Record<string, unknown>; dependencies: Record<string, string>; peerDependencies: Record<string, string> };

  it("points at the rules that hold for every component, and they exist", () => {
    expect(index).toContain("[rules.md](rules.md)");
    const rules = readFileSync(join(here, "rules.md"), "utf8");
    for (const heading of ["## Sizes count from 15 pixels", "## Colour says what something is", "## Type"]) expect(rules).toContain(heading);
  });

  it("shows the one-line theme import, not two", () => {
    expect(index).toContain('@import "@8gn1/ui/styles/theme.css";');
    expect(index).not.toMatch(/@import "tailwindcss";\s*\n\s*@import "@8gn1\/ui\/styles\/theme\.css";/);
  });

  it("exports the rules", () => {
    expect(pkg.exports["./docs/rules.md"]).toBe("./dist/components/rules.md");
  });

  it("stands on none of the Markdown plug-in's engines", () => {
    expect(Object.keys({ ...pkg.dependencies, ...pkg.peerDependencies }).filter((name) => /markdown|milkdown|remark/.test(name))).toEqual([]);
  });
});
