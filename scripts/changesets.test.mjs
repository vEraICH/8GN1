// A changeset that names both a published and a private package stops the release: `changeset status` and
// `changeset version` refuse it as "mixed". Neither runs on a pull request, so this reads the files itself (#666).
// Run: node --test scripts/changesets.test.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const at = (path) => new URL(`../${path}`, import.meta.url);
const json = (path) => JSON.parse(readFileSync(at(path), "utf8"));

/** Every package, and whether the release leaves it out: private, or named in the config's `ignore`. */
function packages() {
  const { ignore = [], privatePackages } = json(".changeset/config.json");
  return new Map(
    readdirSync(at("packages"), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => json(`packages/${entry.name}/package.json`))
      .map((one) => [one.name, ignore.includes(one.name) || Boolean(one.private && !privatePackages?.version)]),
  );
}

/** The packages a changeset names, between its two `---` lines. */
const named = (text) => [...(/^---\r?\n([\s\S]*?)^---/m.exec(text)?.[1] ?? "").matchAll(/^\s*["']?([^"':\s]+)["']?\s*:/gm)].map((match) => match[1]);

/** What is wrong with one changeset, or nothing. */
export function fault(text, all = packages()) {
  const names = named(text);
  const unknown = names.filter((name) => !all.has(name));
  if (unknown.length) return `names what is no package here: ${unknown.join(", ")}`;
  const out = names.filter((name) => all.get(name));
  if (out.length && out.length < names.length) return `is mixed. Make two files: one for ${out.join(", ")}, one for the rest`;
}

test("a mixed changeset is seen, and one of either kind is not", () => {
  const all = new Map([["@a/out", false], ["@a/held", true]]);
  const file = (...names) => `---\n${names.map((name) => `"${name}": patch`).join("\n")}\n---\n\nWords: "@a/held": minor\n`;
  assert.match(fault(file("@a/out", "@a/held"), all), /mixed/);
  assert.equal(fault(file("@a/out"), all), undefined);
  assert.equal(fault(file("@a/held"), all), undefined);
  assert.match(fault(file("@a/gone"), all), /no package/);
});

test("no changeset of this repository would stop the release", () => {
  const files = readdirSync(at(".changeset")).filter((name) => name.endsWith(".md") && name !== "README.md");
  const faults = files.flatMap((name) => {
    const found = fault(readFileSync(at(`.changeset/${name}`), "utf8"));
    return found ? [`.changeset/${name} ${found}`] : [];
  });
  assert.deepEqual(faults, []);
});
