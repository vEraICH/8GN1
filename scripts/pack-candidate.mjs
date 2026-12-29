#!/usr/bin/env node
// Packs a release candidate of @8gn1/ui and its two plug-ins from one named commit.
//
// Usage: node scripts/pack-candidate.mjs --commit <commit> --rc <number> --out <empty folder>
//
// It works in a copy of the commit in a temporary folder, so unsaved work is never in the files and
// nothing in this repository changes. The version, 0.2.0-rc.<number>, is written only into that copy.
// It has no way to publish: it installs, builds and packs, and nothing else.

import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const BASE_VERSION = "0.2.0";
const PACKAGES = ["ui", "plugin-chart", "plugin-markdown"];
const SIGNALS = { SIGHUP: 129, SIGINT: 130, SIGTERM: 143 };
const USAGE = "Usage: node scripts/pack-candidate.mjs --commit <commit> --rc <number> --out <empty folder>";

/** A reason to stop that is said in one sentence, without a stack. */
export class Refusal extends Error {
  constructor(message, exitCode = 1) {
    super(message);
    this.exitCode = exitCode;
  }
}

export function parseArgs(argv) {
  const given = {};
  for (let i = 0; i < argv.length; i += 2) {
    const name = argv[i].slice(2);
    if (!argv[i].startsWith("--") || !["commit", "rc", "out"].includes(name) || !argv[i + 1]) throw new Refusal(USAGE);
    given[name] = argv[i + 1];
  }
  if (!given.commit || !given.rc || !given.out) throw new Refusal(USAGE);
  if (!/^[1-9]\d*$/.test(given.rc)) throw new Refusal(`--rc is the number of the round, 1 or more, not "${given.rc}".`);
  return given;
}

/** The path with every link followed, also when its last parts do not exist yet. */
function real(path) {
  return existsSync(path) ? realpathSync(path) : join(real(dirname(path)), basename(path));
}

function checkOut(root, out) {
  const inside = relative(realpathSync(root), real(out));
  if (inside !== ".." && !inside.startsWith(`..${sep}`) && resolve(inside) !== inside) throw new Refusal(`--out must be outside the repository, or git would see the files: ${out}`);
  if (!existsSync(out)) return;
  if (!statSync(out).isDirectory()) throw new Refusal(`--out is a file, not a folder: ${out}`);
  if (readdirSync(out).length > 0) throw new Refusal(`The folder ${out} is not empty; give an empty one or a new one.`);
}

function findCommit(root, name) {
  try {
    return execFileSync("git", ["rev-parse", "--verify", "--quiet", "--end-of-options", `${name}^{commit}`], { cwd: root, encoding: "utf8" }).trim();
  } catch {
    throw new Refusal(`There is no commit "${name}" in this repository.`);
  }
}

/**
 * Packs the candidate and returns { commit, version, files }. `pnpm` is the command that installs,
 * builds and packs; the test gives one of its own.
 */
export async function packCandidate({ root, commit: name, rc, out, pnpm = ["pnpm"], temp = tmpdir(), say = () => {} }) {
  out = resolve(out);
  checkOut(root, out);
  const commit = findCommit(root, name);
  const version = `${BASE_VERSION}-rc.${rc}`;

  const work = mkdtempSync(join(temp, "8gn1-candidate-"));
  const source = join(work, "source");
  const packed = join(work, "packed");

  // Every command runs in a process group of its own, so that stopping stops all it started. A terminal's
  // Ctrl-C then reaches only this script, which passes it on, waits, and removes the copy.
  let stopped;
  let running;
  const signalGroup = (child, signal) => {
    try {
      process.kill(-child.pid, signal);
    } catch {
      child.kill(signal);
    }
  };
  const handlers = Object.keys(SIGNALS).map((signal) => {
    const handler = () => {
      if (stopped) return;
      stopped = signal;
      const child = running;
      if (!child) return;
      signalGroup(child, "SIGTERM");
      setTimeout(() => signalGroup(child, "SIGKILL"), 5000).unref();
    };
    process.on(signal, handler);
    return [signal, handler];
  });
  const stopIfAsked = () => {
    if (stopped) throw new Refusal("Stopped. Nothing was written, and the temporary copy is removed.", SIGNALS[stopped]);
  };

  const run = async (what, [command, ...args], cwd) => {
    stopIfAsked();
    say(what);
    const { code, output } = await new Promise((done) => {
      let output = "";
      // Whatever a command keeps in the temporary folder, such as Node's compile cache, goes with the copy.
      const env = { ...process.env, TMPDIR: work, TMP: work, TEMP: work };
      const child = spawn(command, args, { cwd, env, detached: process.platform !== "win32", stdio: ["ignore", "pipe", "pipe"] });
      running = child;
      for (const stream of [child.stdout, child.stderr]) stream.on("data", (chunk) => (output = (output + chunk).slice(-4000)));
      child.on("error", (error) => done({ code: 1, output: error.message }));
      child.on("close", (code) => done({ code, output }));
    });
    running = undefined;
    stopIfAsked();
    if (code !== 0) throw new Refusal(`${what} failed:\n${output.trim()}`);
  };

  try {
    mkdirSync(source);
    mkdirSync(packed);
    const archive = join(work, "source.tar");
    await run("Copying the commit", ["git", "archive", "--format=tar", `--output=${archive}`, commit], root);
    await run("Unpacking the copy", ["tar", "-xf", archive, "-C", source], work);

    for (const folder of PACKAGES) {
      const file = join(source, "packages", folder, "package.json");
      if (!existsSync(file)) throw new Refusal(`The commit ${commit.slice(0, 7)} has no packages/${folder}, so it cannot be packed.`);
      const manifest = JSON.parse(readFileSync(file, "utf8"));
      manifest.version = version;
      writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
    }

    await run("Installing", [...pnpm, "install", "--frozen-lockfile", "--prefer-offline"], source);
    // The plug-ins are built against the built library, so it goes first.
    for (const folder of PACKAGES) await run(`Building packages/${folder}`, [...pnpm, "run", "build"], join(source, "packages", folder));
    for (const folder of PACKAGES) await run(`Packing packages/${folder}`, [...pnpm, "pack", "--pack-destination", packed], join(source, "packages", folder));

    const files = PACKAGES.map((folder) => {
      const packageName = `@8gn1/${folder}`;
      const file = `8gn1-${folder}-${version}.tgz`;
      const manifest = JSON.parse(execFileSync("tar", ["-xzOf", join(packed, file), "package/package.json"], { encoding: "utf8" }));
      if (manifest.name !== packageName || manifest.version !== version) throw new Refusal(`${file} is not ${packageName} ${version}.`);
      const range = manifest.peerDependencies?.["@8gn1/ui"];
      // "^0.2.0-rc.1" is how pnpm writes "workspace:^". Anything else might leave the candidate out.
      if (folder !== "ui" && range !== `^${version}`) throw new Refusal(`${file} asks for @8gn1/ui "${range}", not "^${version}".`);
      return { name: packageName, file, sha256: createHash("sha256").update(readFileSync(join(packed, file))).digest("hex") };
    });

    // Written only now, and without a pause in between, so a stopped run leaves the folder as it was.
    stopIfAsked();
    const result = { commit, version, files };
    checkOut(root, out);
    mkdirSync(out, { recursive: true });
    for (const { file } of files) copyFileSync(join(packed, file), join(out, file));
    writeFileSync(join(out, "candidate.json"), `${JSON.stringify(result, null, 2)}\n`);
    return result;
  } finally {
    rmSync(work, { recursive: true, force: true, maxRetries: 5 });
    for (const [signal, handler] of handlers) process.off(signal, handler);
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
    const args = parseArgs(process.argv.slice(2));
    const { commit, version, files } = await packCandidate({ ...args, root, say: (line) => console.log(`${line}...`) });
    console.log(`\nCommit  ${commit}\nVersion ${version}\n`);
    for (const { file, sha256 } of files) console.log(`${sha256}  ${file}`);
    console.log(`\nWritten to ${resolve(args.out)}, with the same in candidate.json.`);
  } catch (error) {
    console.error(error instanceof Refusal ? error.message : error);
    process.exitCode = error.exitCode ?? 1;
  }
}
