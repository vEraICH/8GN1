// The screenshot match: does our code draw every sample exactly as the source package's code does?
//
//   1. Render every sample with the SOURCE package's components, into screenshots/.match (never committed).
//   2. Render every sample with OUR components and compare against those pictures, pixel by pixel.
//   3. Print how many matched and which did not.
//
// Both renders happen on this machine, one after the other, so differences between machines cannot show up.
// Needs a copy of the source package's `src` folder at packages/ui/.source/src (git-ignored), or wherever
// SOURCE_UI_SRC points.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const source = resolve(process.env.SOURCE_UI_SRC ?? join(root, ".source/src"));
const matchDir = join(root, "screenshots/.match");
const report = join(matchDir, "report.json");

if (!existsSync(join(source, "styles/theme.css")) || !existsSync(join(source, "components"))) {
  console.error(`screenshots:match: no copy of the source package's src folder at ${source}.`);
  console.error("Put one there (it is git-ignored), or set SOURCE_UI_SRC to where it is.");
  process.exit(2);
}

const run = (args, env) =>
  spawnSync("pnpm", ["exec", "playwright", "test", ...args], { cwd: root, stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, MATCH_DIR: matchDir, ...env } });

rmSync(matchDir, { recursive: true, force: true });

console.log("1 of 2: rendering every sample with the source package's code…");
const first = run(["--update-snapshots", "--reporter=dot"], { SOURCE_UI_SRC: source });
if (first.status !== 0) {
  console.error("screenshots:match: the source render failed. Nothing was compared.");
  process.exit(2);
}

console.log("2 of 2: rendering every sample with our code and comparing…");
const env = { PLAYWRIGHT_JSON_OUTPUT_NAME: report };
delete process.env.SOURCE_UI_SRC;
run(["--reporter=json"], env);

const tests = [];
const walk = (suite) => {
  for (const spec of suite.specs ?? []) for (const t of spec.tests) tests.push({ name: `${t.projectName}: ${spec.title}`, ok: spec.ok });
  for (const child of suite.suites ?? []) walk(child);
};
for (const suite of JSON.parse(readFileSync(report, "utf8")).suites) walk(suite);

const differ = tests.filter((t) => !t.ok).map((t) => t.name).sort();
console.log(`\nscreenshots:match: ${tests.length - differ.length} of ${tests.length} pictures match.`);
if (differ.length > 0) {
  console.log(`${differ.length} differ:`);
  for (const name of differ) console.log(`  ${name}`);
  console.log("\nThe differing pictures are under test-results/ (expected = source, actual = ours).");
}
process.exit(differ.length > 0 ? 1 : 0);
