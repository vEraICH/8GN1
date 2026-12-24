// The screenshot match: does our code draw every sample exactly as the source package's code does?
//
//   1. Render every sample with the SOURCE package's components, into screenshots/.match/source.
//   2. Render every sample with OUR components, into screenshots/.match/ours.
//   3. Compare the two sets of picture files byte for byte, and print how many are identical.
//
// Both renders happen on this machine, one after the other, with the same browser and the same picture
// writer, so two pictures with the same pixels are the same file. The comparison is done here, not by the
// test tool: its own comparison leaves out pixels it takes for smoothed edges, so it can call two different
// pictures equal. Nothing under screenshots/.match is ever committed.
//
// Needs a copy of the source package's `src` folder at packages/ui/.source/src (git-ignored), or wherever
// SOURCE_UI_SRC points.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const source = resolve(process.env.SOURCE_UI_SRC ?? join(root, ".source/src"));
const matchDir = join(root, "screenshots/.match");
const sides = { source: join(matchDir, "source"), ours: join(matchDir, "ours") };

if (!existsSync(join(source, "styles/theme.css")) || !existsSync(join(source, "components"))) {
  console.error(`screenshots:match: no copy of the source package's src folder at ${source}.`);
  console.error("Put one there (it is git-ignored), or set SOURCE_UI_SRC to where it is.");
  process.exit(2);
}

/** Render every sample into `dir`. With nothing there to compare against, every picture is written new. */
function render(dir, extraEnv) {
  const env = { ...process.env, MATCH_DIR: dir, ...extraEnv };
  if (!extraEnv.SOURCE_UI_SRC) delete env.SOURCE_UI_SRC;
  const run = spawnSync("pnpm", ["exec", "playwright", "test", "--update-snapshots", "--reporter=dot"], { cwd: root, stdio: ["ignore", "ignore", "inherit"], env });
  return run.status === 0;
}

/** Every picture under `dir`, as "desktop/button-variants-light.png" → a hash of the file. */
function pictures(dir) {
  const found = new Map();
  for (const size of readdirSync(dir)) {
    for (const file of readdirSync(join(dir, size))) {
      if (file.endsWith(".png")) found.set(`${size}/${file}`, createHash("sha256").update(readFileSync(join(dir, size, file))).digest("hex"));
    }
  }
  return found;
}

rmSync(matchDir, { recursive: true, force: true });

console.log("1 of 2: rendering every sample with the source package's code…");
if (!render(sides.source, { SOURCE_UI_SRC: source })) {
  console.error("screenshots:match: the source render failed. Nothing was compared.");
  process.exit(2);
}

console.log("2 of 2: rendering every sample with our code…");
if (!render(sides.ours, {})) {
  console.error("screenshots:match: our render failed. Nothing was compared.");
  process.exit(2);
}

const theirs = pictures(sides.source);
const ours = pictures(sides.ours);
const names = [...new Set([...theirs.keys(), ...ours.keys()])].sort();
const differ = names.filter((name) => theirs.get(name) !== ours.get(name));
const missing = differ.filter((name) => !theirs.has(name) || !ours.has(name));

console.log(`\nscreenshots:match: ${names.length - differ.length} of ${names.length} pictures are identical.`);
if (differ.length > 0) {
  console.log(`${differ.length} differ:`);
  for (const name of differ) console.log(`  ${name}${missing.includes(name) ? "  (on one side only)" : ""}`);
  console.log("\nOpen the two files to compare: screenshots/.match/source/… and screenshots/.match/ours/…");
}
process.exit(differ.length > 0 ? 1 : 0);
