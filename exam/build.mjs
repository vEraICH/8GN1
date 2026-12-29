#!/usr/bin/env node
// Builds the sample apps: one long session of a fresh agent for each intention and each version of 8GN1, then
// the marks a script can give. No judge. This calls a model and costs money, and needs a signed-in Claude Code.
//
//   node exam/build.mjs --out <folder> --old <8gn1-ui-0.1.1.tgz> --candidate <folder> [--only <build or app>]
//   node exam/build.mjs --plan
//
//   --old          the released package: npm pack @8gn1/ui@0.1.1
//   --candidate    the folder scripts/pack-candidate.mjs wrote
//   --out          where the records go: a folder outside any clone. Give the same one again to carry on;
//                  --old and --candidate may then be left out
//   --only         builds or apps with commas between them, such as "records-0.1.1" or "tracker"
//   --again        a finished build to run again, and no other unless --only names it. What it had is kept in <out>/replaced/
//   --agent-model  default claude-sonnet-5-6
//   --budget       the most one build may spend, in US dollars (default 10)
//   --minutes      the longest one session may work (default 100)
//   --without-verifier   mark a candidate build without the verifier, where there is no Rust
//   --plan         print what would run, and stop
//
// One build at a time. Ctrl-C stops it; the same command carries on. A finished build is not run again. A
// session that was broken off cannot be carried on: that build starts afresh, and what it had is kept.
import { createHash, randomBytes } from "node:crypto";
import { execFileSync, spawn } from "node:child_process";
import { constants, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statfsSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { APPS, dataFile, intentionFile, prepare } from "./apps.mjs";
import { EXAM, REPO, args, fail, files, run } from "./lib.mjs";
import { above, children, dollars, gist, notFresh, real, start, stop } from "./proc.mjs";
import { agentArgs, childEnv, firstCheckerReport, isolation, noSession, readStream, spent } from "./session.mjs";

/** About five times a task's. */
const MINUTES = 100;
const BUDGET = 10;
const FREE_GB = 3;
const USAGE = "Usage: node exam/build.mjs --out <folder> --old <8gn1-ui-0.1.1.tgz> --candidate <folder> (see the top of this file)";
/** What the agent may not write to, beside node_modules: the data, and settings that would widen what it may do. */
const DENY = ["src/data.json", ".claude/**"];
/** And what the code it runs in a build may not write to either. */
const SHUT = ["src/data.json", "node_modules/@8gn1"];
/** Made by the runner. They are taken from a fresh project when the app is marked and handed over. */
const SETUP = ["package.json", "eslint.config.mjs", "tsconfig.json", "vite.config.ts"];

const a = args();
const number = (name, fallback) => {
  const value = a[name] === undefined ? fallback : Number(a[name]);
  if (!(value > 0)) fail(`--${name} must be a number above 0.`);
  return value;
};
const budget = number("budget", BUDGET);
const minutes = number("minutes", MINUTES);
const model = String(a["agent-model"] ?? "claude-sonnet-5-6");
const known = ["_", "out", "old", "candidate", "only", "again", "agent-model", "budget", "minutes", "without-verifier", "plan"];
const stranger = Object.keys(a).find((name) => !known.includes(name)) ?? a._[0];
if (stranger !== undefined) fail(`Unknown: ${stranger}. ${USAGE}`);
for (const name of ["out", "old", "candidate", "only", "again"]) if (a[name] === true) fail(`--${name} needs a value. ${USAGE}`);
if (!a.plan && !a.out) fail(USAGE);

/**
 * Said after a stop. With --again the same command would pay for that build once more, and without --again and
 * --only it would start every other build that is not finished.
 */
const CARRY_ON = !a.again
  ? "Run the same command again to carry on."
  : a.only
    ? "Run the same command without --again to carry on."
    : `Run the same command with "--only ${a.again}" in place of "--again ${a.again}" to carry on.`;

const readJson = (file) => {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    fail(`${file} cannot be read: ${error.message}`);
  }
};
/** Written beside and moved into place, so that a full disk or a stop leaves the old file whole. */
const writeJson = (file, value) => {
  writeFileSync(`${file}.new`, `${JSON.stringify(value, null, 2)}\n`);
  renameSync(`${file}.new`, file);
};
const sha = (...parts) => {
  const hash = createHash("sha256");
  for (const part of parts) hash.update(part);
  return hash.digest("hex");
};
const shaOf = (file) => sha(readFileSync(file));
const manifestIn = (tgz) => {
  try {
    return JSON.parse(execFileSync("tar", ["-xzOf", tgz, "package/package.json"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }));
  } catch {
    fail(`${tgz} is not a packed package.`);
  }
};

// ---- The packages given on the command line. Each set is what one version of 8GN1 is. ----

function oldSet(path) {
  const file = resolve(path);
  if (!existsSync(file)) fail(`No package file at ${file}. Make it with "npm pack @8gn1/ui@0.1.1".`);
  const { name, version } = manifestIn(file);
  if (name !== "@8gn1/ui" || version.includes("-rc.")) fail(`--old must be a released @8gn1/ui, and ${file} is ${name} ${version}.`);
  return { version, commit: "", candidate: false, files: [{ name, file, sha256: shaOf(file) }] };
}

function candidateSet(path) {
  const folder = resolve(path);
  const list = join(folder, "candidate.json");
  if (!existsSync(list)) fail(`No ${list}. Make the candidate with "node scripts/pack-candidate.mjs".`);
  const { version, commit, files: given } = readJson(list);
  const wanted = ["@8gn1/ui", "@8gn1/plugin-chart", "@8gn1/plugin-markdown"];
  for (const name of wanted) if (!given?.some((f) => f.name === name)) fail(`${list} does not name ${name}.`);
  return {
    version,
    commit,
    candidate: true,
    files: given.map((f) => {
      const file = join(folder, f.file);
      if (!existsSync(file)) fail(`A package file is missing: ${file}. Pack the candidate again, into a new folder.`);
      if (shaOf(file) !== f.sha256) fail(`${file} is not the file that candidate.json was written for.`);
      const manifest = manifestIn(file);
      if (manifest.name !== f.name || manifest.version !== version) fail(`${file} is ${manifest.name} ${manifest.version}, not ${f.name} ${version}.`);
      return { name: f.name, file, sha256: f.sha256 };
    }),
  };
}

const given = [...(a.old ? [oldSet(a.old)] : []), ...(a.candidate ? [candidateSet(a.candidate)] : [])];
const out = a.out ? real(resolve(a.out)) : null;
const setsDir = out && join(out, "packages");
const kept = setsDir && existsSync(setsDir) ? readdirSync(setsDir).filter((v) => existsSync(join(setsDir, v, "set.json"))).map((v) => readJson(join(setsDir, v, "set.json"))) : [];

/** What would run: each app on each version. */
const versions = given.length ? given : kept.sort((x, y) => Number(x.candidate) - Number(y.candidate) || x.version.localeCompare(y.version));
const shown = versions.length ? versions.map((s) => s.version) : ["0.1.1", "candidate"];
const all = APPS.flatMap((app) => shown.map((version) => ({ id: `${app}-${version}`, app, version })));
const only = a.only ? String(a.only).split(",") : a.again ? [String(a.again)] : [];
for (const name of only) if (!all.some((b) => b.id === name || b.app === name)) fail(`No build "${name}". There are: ${all.map((b) => b.id).join(", ")}.`);
const plan = only.length ? all.filter((b) => only.includes(b.id) || only.includes(b.app)) : all;
if (a.again && !plan.some((b) => b.id === a.again)) fail(`--again takes one of: ${plan.map((b) => b.id).join(", ")}.`);

console.log(`${plan.length} builds, one at a time, agent ${model}, at most ${minutes} minutes and ${dollars(budget)} each.`);
if (a.plan) {
  for (const b of plan) console.log(`  ${b.id}`);
  process.exit(0);
}
if (!versions.length) fail(`No packages. Give --old, --candidate, or both.`);

// ---- Everything is tried before anything is paid for. ----

const clone = above(out).find((dir) => existsSync(join(dir, ".git")));
if (clone) fail(`--out is inside a clone (${clone}). Records stay outside the repository.`);
const temp = realpathSync(tmpdir());
const unfresh = notFresh(temp);
if (unfresh) fail(unfresh);
for (const app of APPS) for (const file of [intentionFile(app), dataFile(app)]) if (!existsSync(file)) fail(`${file} is missing.`);
const claudeVersion = run("claude", ["--version"]);
if (claudeVersion.code !== 0) fail(`Claude Code is not here: ${claudeVersion.stderr.trim()}`);
for (const dir of [temp, above(out).find((d) => existsSync(d))]) {
  const { bavail, bsize } = statfsSync(dir);
  if (bavail * bsize < FREE_GB * 1e9) fail(`Less than ${FREE_GB} GB is free at ${dir}. Free some space first.`);
}
try {
  const { chromium } = createRequire(join(REPO, "packages", "ui", "package.json"))("@playwright/test");
  await (await chromium.launch()).close();
} catch (error) {
  fail(`The browser for the pictures does not start. In packages/ui, run "pnpm exec playwright install chromium".\n${String(error.message).split("\n")[0]}`);
}

const record = (id) => join(out, "builds", id, "record.json");
const read = (id) => (existsSync(record(id)) ? readJson(record(id)) : null);
const isDone = (b) => Boolean(read(b.id)?.marked) && b.id !== a.again;
const verifying = !a["without-verifier"];
if (verifying && plan.some((b) => !isDone(b) && versions.find((s) => s.version === b.version).candidate)) {
  const probe = mkdtempSync(join(temp, "8gn1-probe-"));
  writeFileSync(join(probe, "a.tsx"), "export default function A() {\n  return <p>a</p>;\n}\n");
  const r = run(process.execPath, [join(REPO, "scripts", "verify.mjs"), "--json", probe], { timeout: 900_000 });
  rmSync(probe, { recursive: true });
  if (r.code !== 0) fail(`The verifier does not run, and a candidate build is marked with it.\n${r.stderr.slice(-1500)}\nOr mark without it: --without-verifier.`);
}

// ---- One runner at a time in a folder, and no session of an earlier one still at work. ----

const aboutFile = join(out, "apps.json");
if (existsSync(out) && !existsSync(aboutFile) && readdirSync(out).some((name) => !["builds", "running.lock"].includes(name))) fail(`${out} is not empty and holds no apps.json. Give a new --out.`);
mkdirSync(join(out, "builds"), { recursive: true });
const lock = join(out, "running.lock");
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
};
try {
  writeFileSync(lock, String(process.pid), { flag: "wx" });
} catch {
  const other = Number(readFileSync(lock, "utf8"));
  if (other && alive(other)) fail(`A runner is already working in ${out} (process ${other}). If that is not so, delete ${lock}.`);
  writeFileSync(lock, String(process.pid));
}
process.on("exit", () => rmSync(lock, { force: true }));
for (const id of readdirSync(join(out, "builds"))) {
  const r = read(id);
  if (r?.work && r.pid && alive(-r.pid)) fail(`A session of an earlier run is still working on ${id}. Stop it with: kill -- -${r.pid}\nThen run this again.`);
}

// What a folder was started with holds for all of it: the builds are compared with each other.
const wanted = {
  agentModel: model,
  intentions: Object.fromEntries(APPS.map((app) => [app, shaOf(intentionFile(app))])),
  data: Object.fromEntries(APPS.map((app) => [app, shaOf(dataFile(app))])),
};
if (existsSync(aboutFile)) {
  const about = readJson(aboutFile);
  if (about.agentModel !== model) fail(`${out} holds builds of ${about.agentModel}. Give a new --out, or --agent-model ${about.agentModel}.`);
  for (const app of APPS) {
    if (about.intentions[app] !== wanted.intentions[app]) fail(`The wording of "${app}" has changed since ${out} was started. Its builds cannot be compared with new ones. Give a new --out.`);
    if (about.data[app] !== wanted.data[app]) fail(`The data file of "${app}" has changed since ${out} was started. Its builds cannot be compared with new ones. Give a new --out.`);
  }
} else {
  writeJson(aboutFile, { started: new Date().toISOString(), ...wanted });
}

// The packages are kept with the records, so that carrying on uses the same files.
for (const set of given) {
  const folder = join(setsDir, set.version);
  const before = kept.find((s) => s.version === set.version);
  if (before) {
    const same = before.files.length === set.files.length && set.files.every((f) => before.files.some((g) => g.name === f.name && g.sha256 === f.sha256));
    if (!same) fail(`${out} already has other files as ${set.version}. Pack a new candidate with the next --rc, or give a new --out.`);
    continue;
  }
  mkdirSync(folder, { recursive: true });
  const stored = set.files.map((f) => {
    cpSync(f.file, join(folder, basename(f.file)));
    return { ...f, file: basename(f.file) };
  });
  writeJson(join(folder, "set.json"), { ...set, files: stored });
}
const setOf = (version) => {
  const folder = join(setsDir, version);
  const set = readJson(join(folder, "set.json"));
  for (const f of set.files) {
    const file = join(folder, f.file);
    if (!existsSync(file) || shaOf(file) !== f.sha256) fail(`The kept package file ${file} is missing or has changed. Put it back, or give a new --out.`);
  }
  return { ...set, files: set.files.map((f) => ({ ...f, file: join(folder, f.file) })) };
};

// ---- Where agents work: all under one folder that no other session may read. ----

const studios = join(temp, "8gn1-apps");
mkdirSync(studios, { recursive: true });
const runRoot = mkdtempSync(join(studios, "run-"));
const copy = { recursive: true, verbatimSymlinks: true, mode: constants.COPYFILE_FICLONE };
const newFolder = () => join(runRoot, randomBytes(4).toString("hex"), "app");

const bases = new Map();
async function base(version) {
  if (bases.has(version)) return bases.get(version);
  const set = setOf(version);
  const install = mkdtempSync(join(runRoot, "install-"));
  const [ui, ...plugins] = [...set.files].sort((x, y) => (y.name === "@8gn1/ui") - (x.name === "@8gn1/ui")).map((f) => {
    const file = join(install, basename(f.file));
    cpSync(f.file, file);
    return file;
  });
  const dir = join(runRoot, `base-${version}`);
  console.log(`Installing the project for ${version}.`);
  const made = run(process.execPath, [join(EXAM, "setup.mjs"), dir, "--package", ui, "--for-apps", ...(plugins.length ? ["--plugins", plugins.join(",")] : [])], { timeout: 900_000 });
  rmSync(install, { recursive: true });
  // A Ctrl-C reaches npm too. Then the stop is what is said, not that npm failed.
  await unlessStopped(new Promise((done) => setTimeout(done, 50)));
  if (made.code !== 0) fail(`setup.mjs failed for ${version}:\n${made.stderr}`);
  bases.set(version, dir);
  return dir;
}

/** What a session must not read, apart from the home folder. Looked up again before each session. */
function closedFolders() {
  const closed = [REPO, out, studios];
  // Other checkouts of this repository hold the same documents.
  for (const line of run("git", ["worktree", "list", "--porcelain"], { cwd: REPO }).stdout.split("\n")) if (line.startsWith("worktree ")) closed.push(line.slice(9));
  // What the exam, the packing script and other sessions of Claude Code keep in temporary folders.
  for (const name of readdirSync(temp)) if (/^(studio-|pack-|8gn1-)/.test(name) && join(temp, name) !== studios) closed.push(join(temp, name));
  for (const root of new Set(["/tmp", "/private/tmp"].filter((dir) => existsSync(dir)).map((dir) => realpathSync(dir)))) {
    for (const name of readdirSync(root).filter((n) => /^claude(-\d+)?$/.test(n))) {
      try {
        for (const inner of readdirSync(join(root, name))) closed.push(join(root, name, inner));
      } catch {
        // Another user's: nobody here reads it.
      }
    }
  }
  if (process.env.CLAUDE_CONFIG_DIR) closed.push(resolve(process.env.CLAUDE_CONFIG_DIR));
  return [...new Set(closed.filter((dir) => existsSync(dir)).map((dir) => realpathSync(dir)))].filter((dir) => !temp.startsWith(dir + sep) && dir !== temp);
}

// ---- Stopping, and a computer that sleeps. ----

let stopping = false;
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => {
    if (stopping) {
      for (const child of children) stop(child, "SIGKILL");
      return;
    }
    stopping = true;
    for (const child of children) stop(child);
    console.error(`\nStopping. ${CARRY_ON}`);
    const since = Date.now();
    setInterval(() => {
      if (Date.now() - since > 5000) for (const child of children) stop(child, "SIGKILL");
      if (children.size) return;
      tidy();
      process.exit(130);
    }, 100);
  });
}
// After a stop, nothing more is written: the interval above ends the process.
const unlessStopped = async (promise) => {
  const value = await promise;
  if (stopping) await new Promise(() => {});
  return value;
};
let slept = 0;
let tick = Date.now();
setInterval(() => {
  const gap = Date.now() - tick;
  if (gap > 90_000) slept += gap - 15_000;
  tick = Date.now();
}, 15_000).unref();
// A Mac goes to sleep in a long session if nothing holds it. Closing the lid still does.
if (process.platform === "darwin") spawn("caffeinate", ["-i", "-w", String(process.pid)], { stdio: "ignore" }).on("error", () => {}).unref();

// ---- One build. ----

/** What an agent's folder holds that is its own work, without what was installed and without links. */
function takeSource(work, to) {
  const links = [];
  rmSync(to, { recursive: true, force: true });
  cpSync(work, to, {
    recursive: true,
    filter: (from) => {
      if (from !== work && ["node_modules", "dist", ".claude", ".exam", "package-lock.json"].includes(basename(from))) return false;
      const what = lstatSync(from);
      if (what.isFile() || what.isDirectory()) return true;
      links.push(relative(work, from));
      return false;
    },
  });
  return links;
}

/** The parts of a project that the marks rest on. */
function fixedParts(dir) {
  const parts = {};
  const scope = join(dir, "node_modules", "@8gn1");
  for (const name of existsSync(scope) ? readdirSync(scope) : []) {
    const pkg = join(scope, name);
    const list = [...files(pkg, /./), ...files(join(pkg, "dist"), /./).map((f) => join("dist", f))];
    parts[`@8gn1/${name}`] = sha(...list.flatMap((f) => [f, readFileSync(join(pkg, f))]));
  }
  for (const f of [...SETUP, "index.html", "AGENTS.md", "CLAUDE.md", "src/data.json"]) {
    parts[f] = existsSync(join(dir, f)) ? shaOf(join(dir, f)) : "deleted";
  }
  return parts;
}

/** A session that gave no app: what it left is kept, and the build starts afresh next time. */
function keepAttempt(folder, rec, why) {
  let n = 1;
  while (existsSync(join(folder, `attempt-${n}`))) n++;
  const at = join(folder, `attempt-${n}`);
  mkdirSync(at, { recursive: true });
  for (const name of ["session.jsonl", "session-errors.txt"]) if (existsSync(join(folder, name))) renameSync(join(folder, name), join(at, name));
  if (rec.work && existsSync(rec.work)) {
    takeSource(rec.work, join(at, "project"));
    dropWork(rec.work);
  }
  writeFileSync(join(at, "why.txt"), `${why}\n`);
  delete rec.work;
  delete rec.pid;
  delete rec.over;
  delete rec.before;
}

/** Things in an app that must not leave this computer. Says where, never what. */
function findings(dir) {
  const places = [homedir(), temp, studios, out, REPO].filter((p) => p.length > 1).map((p) => p + sep);
  const paths = [/\/Users\/[^/\s"']+\//, /\/var\/folders\//, /\/private\/(var|tmp)\//, /[A-Za-z]:\\Users\\/];
  const secrets = ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "CLAUDE_CODE_OAUTH_TOKEN"].map((n) => process.env[n]).filter((v) => v?.length > 8);
  const found = [];
  const list = files(dir, /./).map((f) => join(dir, f));
  for (const file of list) {
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, i) => {
        const at = `${relative(dir, file)}:${i + 1}`;
        if (places.some((p) => line.includes(p)) || paths.some((p) => p.test(line))) found.push(`${at}: a path of this computer`);
        if (secrets.some((s) => line.includes(s)) || line.includes("sk-ant-")) found.push(`${at}: a secret`);
        for (const [, domain] of line.matchAll(/[\w.+-]+@((?:[\w-]+\.)+[A-Za-z]{2,})/g)) {
          if (!/(^|\.)example(\.(com|org|net))?$/i.test(domain)) found.push(`${at}: an address that is not an example`);
        }
      });
  }
  const scan = run(process.execPath, [join(REPO, "scripts", "privacy-scan.mjs"), ...list]);
  if (scan.code !== 0) found.push(...scan.stderr.split("\n").filter((l) => /:\d+: /.test(l)).map((l) => `privacy scan: ${l.replace(dir + sep, "")}`));
  return [...new Set(found)];
}

/** The folder for the architect: the app as it was marked, and LACKED.md. Nothing of the session. */
function handOver(id, marked, project, lacked) {
  const to = join(out, "for-architect", id);
  const held = `${to}.held`;
  for (const dir of [to, held]) rmSync(dir, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  for (const name of [...SETUP, "index.html", "src", "public"]) {
    if (existsSync(join(marked, name))) cpSync(join(marked, name), join(to, name), { recursive: true });
  }
  const manifest = readJson(join(to, "package.json"));
  for (const [name, range] of Object.entries(manifest.dependencies)) {
    if (String(range).startsWith("file:")) manifest.dependencies[name] = readJson(join(marked, "node_modules", name, "package.json")).version;
  }
  writeFileSync(join(to, "package.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  if (lacked) cpSync(join(project, lacked), join(to, "LACKED.md"));
  const found = findings(to);
  if (!found.length) return { folder: relative(out, to), held: [] };
  const after = [
    "After looking:",
    "- If none of them is private: delete this file and take \".held\" off the folder's name. Then it can be handed over.",
    "- If one is private: take it out by hand and say that you did, because it is then not quite what was marked.",
    "  Or do not hand the folder over. Building the app anew (--again) costs money.",
  ];
  writeFileSync(join(to, "HELD.txt"), `Do not hand this folder over before somebody has looked at these:\n\n${found.join("\n")}\n\n${after.join("\n")}\n`);
  renameSync(to, held);
  return { folder: relative(out, held), held: found };
}

let halted = "";
/** The build a session works on now. */
let current = null;

/** A work folder, and with it all that is left of an earlier runner that was killed. */
function dropWork(work) {
  const root = dirname(dirname(work));
  rmSync(root === runRoot ? dirname(work) : root, { recursive: true, force: true });
}

/** After a stop: only what the agent wrote stays. The installed packages are some hundred MB for each stop. */
function tidy() {
  for (const name of readdirSync(runRoot)) {
    const path = join(runRoot, name);
    if (!current?.work?.startsWith(path + sep)) rmSync(path, { recursive: true, force: true });
    else if (!current.over) rmSync(join(current.work, "node_modules"), { recursive: true, force: true });
  }
}

async function one(b) {
  const folder = join(out, "builds", b.id);
  mkdirSync(folder, { recursive: true });
  const at = (name) => join(folder, name);
  const rec = read(b.id) ?? { ...b, lostUsd: 0 };
  const save = () => writeJson(record(b.id), rec);
  const problem = (step, text) => {
    rec.problem = { step, text };
    save();
    console.log(`${b.id}  NOT FINISHED at ${step}: ${gist(text)}`);
  };
  delete rec.problem;
  current = rec;

  // Step 1: the session.
  if (!rec.session) {
    // A session that had ended, when taking over its app was broken off: it is not started or paid for again.
    const paid = rec.over && existsSync(rec.work ?? "") && existsSync(at("session.jsonl"));
    if (rec.work && !paid) {
      console.log(`${b.id}  an earlier session was broken off. It cannot be carried on: what it left is in ${folder}, and a new one starts.`);
      keepAttempt(folder, rec, "The runner was stopped, or the computer was, while this session was working.");
      save();
    }
    if (!paid) {
      const from = await base(b.version);
      rec.work = newFolder();
      cpSync(from, rec.work, copy);
      prepare(rec.work, b.app);
      rec.before = fixedParts(rec.work);
      save();
    }
    const { work, before } = rec;
    const sleptBefore = slept;
    const began = Date.now();
    const progress = paid ? undefined : setInterval(() => console.log(`${b.id}  working, ${Math.round((Date.now() - began) / 60_000)} minutes`), 600_000);
    // A Ctrl-C that came during the install is heard here, before anything is paid for.
    await unlessStopped(new Promise((done) => setImmediate(done)));
    let started = false;
    let notApart = "";
    const r = paid
      ? { ...rec.over, stdout: readFileSync(at("session.jsonl"), "utf8"), stderr: "" }
      : await unlessStopped(
      start("claude", agentArgs({ model, budget, work, closed: closedFolders(), deny: DENY, shut: SHUT }), {
        cwd: work,
        env: childEnv(work),
        input: readFileSync(intentionFile(b.app), "utf8").trim(),
        to: at("session.jsonl"),
        minutes,
        began: (child) => {
          rec.pid = child.pid;
          save();
        },
        // What a session has is in the first line of its record. One that is not apart is ended there, not paid for.
        heard: (text, end) => {
          if (started) return;
          const { init, events } = readStream(text.slice(0, text.lastIndexOf("\n") + 1));
          if (!init) return;
          started = true;
          notApart = isolation({ init, events }, "", []).problems.join(" ");
          if (notApart) end();
        },
      }),
    );
    clearInterval(progress);
    if (!paid) {
      rec.over = { code: r.code, timedOut: r.timedOut, writeError: r.writeError, ms: r.ms };
      save();
      writeFileSync(at("session-errors.txt"), r.stderr);
    }
    const stream = readStream(r.stdout);
    let none = notApart ? `it was not apart from this computer, and was ended at its start. ${notApart}` : noSession(r, stream);
    if (!none && r.timedOut && !stream.events.some((e) => e.type === "assistant")) none = `no answer in ${minutes} minutes`;
    if (!none && stream.result?.subtype === "error_during_execution") none = `the session broke off: ${String(stream.result.result ?? stream.result.errors ?? "no reason given").slice(0, 500)}`;
    if (none) {
      rec.lostUsd += stream.result?.total_cost_usd ?? 0;
      halted = `${b.id}: the session failed. ${none}`;
      keepAttempt(folder, rec, none);
      return problem("session", none);
    }
    const after = fixedParts(work);
    const links = takeSource(work, at("project"));
    const top = readdirSync(at("project"));
    const lacked = top.find((n) => /^lacked\.md$/i.test(n)) ?? files(join(at("project"), "src"), /^lacked\.md$/i).map((f) => join("src", f))[0] ?? null;
    const known = [...SETUP, "index.html", "src", "public", "AGENTS.md", "CLAUDE.md", lacked];
    rec.session = {
      ended: r.timedOut ? `stopped at the limit of ${minutes} minutes` : stream.result.subtype,
      ...spent(stream),
      ...(r.timedOut ? { seconds: Math.round(r.ms / 1000), costUsd: null } : {}),
      sleptMinutes: Math.round((slept - sleptBefore) / 60_000),
      claudeCode: claudeVersion.stdout.trim(),
      commit: run("git", ["rev-parse", "HEAD"], { cwd: REPO }).stdout.trim(),
      firstCheckerReport: firstCheckerReport(stream),
      refused: (stream.result?.permission_denials ?? []).map((d) => `${d.tool_name}: ${d.tool_input?.command ?? d.tool_input?.file_path ?? d.tool_input?.path ?? ""}`),
      changedSetup: Object.keys(before).filter((key) => before[key] !== after[key] && key !== "src/data.json"),
      data: before["src/data.json"] === after["src/data.json"] ? "" : after["src/data.json"] === "deleted" ? "deleted" : "changed",
      readsData: files(join(at("project"), "src"), /\.(tsx?|jsx?)$/).some((f) => readFileSync(join(at("project"), "src", f), "utf8").includes("data.json")),
      lacked,
      notTaken: top.filter((n) => !known.includes(n)),
      links,
      isolation: isolation(stream, r.stdout, [REPO, out]),
      // On Linux the sandbox itself leaves empty ones there.
      ...(files(join(work, ".claude"), /./).some((f) => lstatSync(join(work, ".claude", f)).size) ? { madeSettings: true } : {}),
    };
    writeFileSync(at("reply.md"), `${stream.result?.result ?? ""}\n`);
    delete rec.work;
    delete rec.pid;
    delete rec.over;
    delete rec.before;
    save();
    dropWork(work);
  }

  // Step 2: the marks, on a fresh project with the agent's page in it, and the folder for the architect.
  const marked = newFolder();
  cpSync(await base(b.version), marked, copy);
  prepare(marked, b.app);
  for (const name of ["src", "public", "index.html"]) {
    if (!existsSync(join(at("project"), name))) continue;
    rmSync(join(marked, name), { recursive: true, force: true });
    cpSync(join(at("project"), name), join(marked, name), { recursive: true });
  }
  prepare(marked, b.app); // The data as it was given, whatever was done to it.
  const candidate = setOf(b.version).candidate;
  const r = await unlessStopped(
    start(process.execPath, [join(EXAM, "mark.mjs"), marked, "--app", b.app, "--out", folder, ...(candidate && verifying ? ["--verify"] : [])], { cwd: REPO, env: process.env, minutes: 20 }),
  );
  if (r.code !== 0) return problem("marks", r.stderr.slice(-1000) || "the marks took longer than 20 minutes");
  rec.handedOver = handOver(b.id, marked, at("project"), rec.session.lacked);
  rec.marked = true;
  save();
  rmSync(dirname(marked), { recursive: true, force: true });
  console.log(`${b.id}  done, ${rec.session.ended}, ${rec.session.costUsd === null ? "cost not known" : dollars(rec.session.costUsd)}`);
}

// ---- The results: every build in the folder, not only the ones from this command. ----

function report() {
  const rows = readdirSync(join(out, "builds"))
    .sort()
    .filter((id) => existsSync(record(id)))
    .map((id) => {
      const file = join(out, "builds", id, "marks.json");
      const rec = readJson(record(id));
      return { ...rec, id, marks: rec.marked && existsSync(file) ? readJson(file) : null };
    });
  writeJson(join(out, "results.json"), { about: readJson(aboutFile), builds: rows });
  const table = (head, lines) => [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...lines.map((line) => `| ${line.join(" | ")} |`)];
  const pageOf = (p) => {
    if (!p) return "-";
    if (!p.built) return "DID NOT BUILD";
    if (p.failed) return "DID NOT OPEN";
    const wrong = [
      p.desktop.textLength === 0 && "EMPTY",
      p.phone.textLength === 0 && "EMPTY ON A PHONE",
      !p.desktop.styled && "UNSTYLED",
      (p.desktop.overflowsSideways || p.phone.overflowsSideways) && "scrolls sideways",
      p.desktop.consoleErrors.length + p.phone.consoleErrors.length && "errors in the browser",
      (p.desktop.outside?.length || p.phone.outside?.length) && "asks for something outside",
    ].filter(Boolean);
    return wrong.length ? wrong.join(", ") : "built";
  };
  const checks = (c) => (!c ? "-" : c.ran ? `${c.reports} (${c.doors.length} doors)` : "DID NOT RUN");
  const verified = (row) => {
    const v = row.marks?.verifier;
    if (!v) return "-";
    return v.ran ? `${v.certain} certain, ${v.maybe} may be, ${v.doors} doors${v.missed ? `, ${v.missed} NOT REACHED` : ""}` : "DID NOT RUN";
  };
  const notes = rows.flatMap((row) => {
    const s = row.session;
    return [
      ...(row.problem ? [`not finished at ${row.problem.step}. ${gist(row.problem.text)}`] : []),
      ...(s && s.ended !== "success" ? [`the session ended with "${s.ended}". What it had built is kept and marked.${s.costUsd === null ? " Its cost is not known and not in the total." : ""}`] : []),
      ...(s?.sleptMinutes ? [`the computer slept for about ${s.sleptMinutes} minutes during the session.`] : []),
      ...(s && !s.lacked ? ["LACKED.md IS MISSING. The agent did not write it."] : []),
      ...(s?.data ? [`THE AGENT ${s.data.toUpperCase()} src/data.json. The marks and the pictures use the file as it was given; its own is in project/src/.`] : []),
      ...(s && !s.readsData ? ["nothing in src imports data.json: the data may be written into the code."] : []),
      ...(s?.changedSetup.length ? [`the agent changed ${s.changedSetup.join(", ")}. The marks were made with the project's own setup files.`] : []),
      ...(s?.isolation.problems ?? []).map((text) => `NOT ISOLATED. ${text}`),
      ...(s?.madeSettings ? ["NOT ISOLATED. The agent made a .claude folder."] : []),
      ...(s?.links.length ? [`links were left out: ${s.links.join(", ")}.`] : []),
      ...(s?.notTaken.length ? [`also made, and not handed over: ${s.notTaken.join(", ")}.`] : []),
      ...(s?.refused.length ? [`${s.refused.length} of the agent's actions were refused. See record.json.`] : []),
      ...(row.marks && !row.marks.page.built ? [`did not build. ${gist(row.marks.page.error)}`] : []),
      ...(row.marks?.page.failed ? [`the page did not open. ${gist(row.marks.page.failed)}`] : []),
      ...(row.marks?.checker.wideDisables?.length ? [`the checker is switched off for a whole file or a stretch of it in ${row.marks.checker.wideDisables.length} places. See marks.json.`] : []),
      ...(row.marks?.verifier?.missed ? [`the verifier did not reach ${row.marks.verifier.missed} uses of the library, so nothing was checked there. See marks.json.`] : []),
      ...(row.handedOver?.held.length ? [`HELD BACK: ${row.handedOver.folder} has ${row.handedOver.held.length} findings. Read HELD.txt there.`] : []),
    ].map((text) => `- ${row.id}: ${text}`);
  });
  const spentUsd = rows.reduce((sum, r) => sum + (r.session?.costUsd ?? 0), 0);
  const lost = rows.reduce((sum, r) => sum + (r.lostUsd ?? 0), 0);
  const text = [
    "# The builds",
    "",
    `Agent: \`${readJson(aboutFile).agentModel}\`.`,
    "",
    ...table(
      ["Build", "Session ended", "Minutes", "Turns", "Cost", "Types", "Checker", "Verifier", "Page", "LACKED.md", "For the architect"],
      rows.map((row) => {
        const s = row.session;
        return [
          row.id,
          s?.ended ?? "-",
          s ? Math.round(s.seconds / 60) : "-",
          s?.turns ?? "-",
          s ? (s.costUsd === null ? "not known" : dollars(s.costUsd)) : "-",
          row.marks ? (row.marks.typecheck.pass ? "pass" : `FAIL, ${row.marks.typecheck.errors}`) : "-",
          checks(row.marks?.checker),
          verified(row),
          pageOf(row.marks?.page),
          s ? (s.lacked ? "yes" : "MISSING") : "-",
          row.handedOver ? (row.handedOver.held.length ? "HELD" : "yes") : "-",
        ];
      }),
    ),
    "",
    `Sessions ${dollars(spentUsd)}${lost ? `, sessions that failed ${dollars(lost)}` : ""} at the list prices Claude Code reports.`,
    "",
    ...(notes.length ? ["Look at these:", "", ...notes, ""] : []),
  ].join("\n");
  writeFileSync(join(out, "results.md"), text);
  return text;
}

// ---- Run. ----

if (a.again && existsSync(join(out, "builds", String(a.again)))) {
  let n = 1;
  while (existsSync(join(out, "replaced", `${a.again}-${n}`))) n++;
  mkdirSync(join(out, "replaced"), { recursive: true });
  renameSync(join(out, "builds", String(a.again)), join(out, "replaced", `${a.again}-${n}`));
  for (const name of [a.again, `${a.again}.held`]) rmSync(join(out, "for-architect", String(name)), { recursive: true, force: true });
}

const queue = plan.filter((b) => !read(b.id)?.marked);
if (queue.length < plan.length) console.log(`${plan.length - queue.length} already done.`);
for (const b of queue) {
  // After a session that failed, no new one is started: it would most likely fail the same way.
  if (halted) break;
  await unlessStopped(new Promise((done) => setImmediate(done)));
  console.log(`${b.id}  started`);
  try {
    await one(b);
  } catch (error) {
    if (error.code === "ENOSPC") {
      halted = "The disk is full. Free some space first.";
    } else {
      // A fault of this script. The next build is not started: it would most likely meet the same one, and cost the same.
      console.log(`${b.id}  NOT FINISHED: ${error.stack}`);
      halted = `${b.id}: ${gist(error.message)}`;
    }
  }
}

try {
  console.log(`\n${report()}`);
} catch (error) {
  console.log(`The results could not be written: ${gist(error.message)}`);
}
// The folder of a session whose app was not taken over yet stays: it is paid for, and the next start goes on from it.
if (!plan.some((b) => existsSync(read(b.id)?.work ?? ""))) rmSync(runRoot, { recursive: true, force: true });
const left = plan.filter((b) => !read(b.id)?.marked);
if (halted) console.log(`Stopped early. ${halted}`);
if (left.length) console.log(`${left.length} of ${plan.length} not finished. ${CARRY_ON}`);
console.log(`Records: ${out}${sep}`);
process.exit(left.length ? 1 : 0);
