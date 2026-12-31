// A changeset that names both a published and a private package stops the release: `changeset status` and
// `changeset version` refuse it as "mixed". Neither runs on a pull request, so this looks at the files itself (#666).
// They are read by the tool's own reader, so that what the tool sees is seen here, however the file is written.
// Run: node --test scripts/changesets.test.mjs
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const json = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));
const tool = createRequire(createRequire(import.meta.url).resolve("@changesets/cli/package.json"));
const { readChangesets } = await import(pathToFileURL(tool.resolve("@changesets/read")).href);

/** Every package, and whether the release leaves it out: private, without a version, or named in the config's `ignore`. */
function packages() {
  const { ignore = [], privatePackages } = json(".changeset/config.json");
  const versioned = typeof privatePackages === "object" ? privatePackages.version : privatePackages;
  return new Map(
    ["packages", "apps"]
      .flatMap((folder) => readdirSync(join(root, folder), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => `${folder}/${entry.name}`))
      .map((folder) => json(`${folder}/package.json`))
      .map((one) => [one.name, ignore.includes(one.name) || !one.version || Boolean(one.private && !versioned)]),
  );
}

/** What would stop the release, a line for each changeset. A file that the tool cannot read stops it too, by its own words. */
async function faults(folder, all) {
  return (await readChangesets(folder)).flatMap(({ id, releases }) => {
    const names = releases.map((one) => one.name);
    const unknown = names.filter((name) => !all.has(name));
    if (unknown.length) return [`.changeset/${id}.md names what is no package here: ${unknown.join(", ")}`];
    const out = names.filter((name) => all.get(name));
    return out.length && out.length < names.length ? [`.changeset/${id}.md is mixed. Make two files: one for ${out.join(", ")}, one for the rest`] : [];
  });
}

/** The same for one made-up changeset. */
async function fault(text) {
  const folder = mkdtempSync(join(tmpdir(), "8gn1-changesets-"));
  try {
    mkdirSync(join(folder, ".changeset"));
    writeFileSync(join(folder, ".changeset/one.md"), text);
    return (await faults(folder, new Map([["@a/out", false], ["@a/held", true]])))[0];
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

test("a mixed changeset is seen, and one of either kind is not", async () => {
  const file = (...names) => `---\n${names.map((name) => `"${name}": patch`).join("\n")}\n---\n\nWords: "@a/held": minor\n`;
  assert.match(await fault(file("@a/out", "@a/held")), /mixed/);
  assert.equal(await fault(file("@a/out")), undefined);
  assert.equal(await fault(file("@a/held")), undefined);
  assert.equal(await fault("---\n---\n"), undefined);
  assert.match(await fault(file("@a/gone")), /no package/);
});

test("a mixed changeset is seen however it is written", async () => {
  const mixed = `---\n"@a/out": patch\n"@a/held": patch\n---\n\nWords\n`;
  const ways = {
    "lines of Windows": mixed.replaceAll("\n", "\r\n"),
    "single quotes": mixed.replaceAll('"', "'"),
    "a space after the first line": mixed.replace("---", "--- "),
    "a space before the last line": mixed.replace("\n---\n\n", "\n ---\n\n"),
    "in braces": '---\n{ "@a/out": patch, "@a/held": patch }\n---\n\nWords\n',
  };
  for (const [way, text] of Object.entries(ways)) assert.match((await fault(text)) ?? "", /mixed/, way);
});

test("no changeset of this repository would stop the release", async () => {
  assert.deepEqual(await faults(root, packages()), []);
});
