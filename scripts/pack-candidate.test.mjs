// The script that packs a release candidate, run on a tiny repository of its own with a stand-in for
// pnpm, so that nothing is installed or built. Git, tar and the processes are the real ones.
// Run: node --test scripts/pack-candidate.test.mjs
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

import { packCandidate, parseArgs } from "./pack-candidate.mjs";
// What would stop a release is checked with these, so that it runs where they do.
import "./changesets.test.mjs";

const SCRIPT = fileURLToPath(new URL("./pack-candidate.mjs", import.meta.url));
const made = [];
after(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

// Stands in for pnpm: node fake.mjs <mode> <log> <pnpm's own words>.
const FAKE = `
import { execFileSync, spawn } from "node:child_process";
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
const [mode, log, ...words] = process.argv.slice(2);
appendFileSync(log + ".tmpdir", tmpdir() + "\\n");
appendFileSync(log, words.filter((w) => !w.startsWith("/")).join(" ") + "\\n");
if (mode === "fail-build" && words[0] === "run") { console.log("the compiler's own words"); process.exit(2); }
if (mode === "slow" && words[0] === "run") {
  const child = spawn("sleep", ["20"], { stdio: "ignore" });
  writeFileSync(log + ".pids", process.pid + " " + child.pid);
  setTimeout(() => {}, 20000);
}
if (words[0] === "pack") {
  const manifest = JSON.parse(readFileSync("package.json", "utf8"));
  const ui = JSON.parse(readFileSync("../ui/package.json", "utf8"));
  if (manifest.peerDependencies) manifest.peerDependencies["@8gn1/ui"] = mode === "old-range" ? "^0.1.0" : "^" + ui.version;
  const stage = mkdtempSync(join(words[2], "stage-"));
  cpSync(".", join(stage, "package"), { recursive: true });
  writeFileSync(join(stage, "package", "package.json"), JSON.stringify(manifest));
  execFileSync("tar", ["-czf", join(words[2], "8gn1-" + basename(process.cwd()) + "-" + manifest.version + ".tgz"), "-C", stage, "package"]);
}
`;

function fixture(mode = "good") {
  const dir = mkdtempSync(join(tmpdir(), "pack-test-"));
  made.push(dir);
  const root = join(dir, "repo");
  const temp = join(dir, "temp");
  const out = join(dir, "out");
  mkdirSync(temp);
  for (const name of ["ui", "plugin-chart", "plugin-markdown"]) {
    const folder = join(root, "packages", name);
    mkdirSync(folder, { recursive: true });
    const manifest = { name: `@8gn1/${name}`, version: "0.0.0", ...(name === "ui" ? {} : { private: true, peerDependencies: { "@8gn1/ui": "workspace:^" } }) };
    writeFileSync(join(folder, "package.json"), JSON.stringify(manifest));
    writeFileSync(join(folder, "code.js"), "saved\n");
  }
  const git = (...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], { cwd: root, encoding: "utf8" });
  git("init", "-q", "-b", "develop");
  git("add", ".");
  git("commit", "-q", "-m", "first");
  // A second commit, so that packing an older one can be told from packing the newest.
  writeFileSync(join(root, "packages", "ui", "code.js"), "committed later\n");
  git("commit", "-q", "-a", "-m", "second");
  const fake = join(dir, "fake.mjs");
  const log = join(dir, "log");
  writeFileSync(fake, FAKE);
  writeFileSync(log, "");
  const options = { root, commit: "develop", rc: "1", out, temp, pnpm: [process.execPath, fake, mode, log] };
  return { dir, root, temp, out, log, git, options };
}

const inside = (file, path) => execFileSync("tar", ["-xzOf", file, `package/${path}`], { encoding: "utf8" });
const clean = ({ git, temp }) => {
  assert.equal(git("status", "--porcelain"), "");
  assert.equal(git("worktree", "list").trim().split("\n").length, 1);
  assert.deepEqual(readdirSync(temp), [], "a temporary copy is left");
};

test("packs the named commit, not the newest and not the folder, and writes the version only into the files", async () => {
  const f = fixture();
  const code = join(f.root, "packages", "ui", "code.js");
  writeFileSync(code, "unsaved\n");
  writeFileSync(join(f.root, "packages", "ui", "new.js"), "never committed\n");
  const before = f.git("status", "--porcelain");

  const result = await packCandidate({ ...f.options, commit: "develop~1", rc: "2" });

  assert.equal(result.commit, f.git("rev-parse", "develop~1").trim());
  assert.equal(result.version, "0.2.0-rc.2");
  assert.deepEqual(result.files.map((x) => x.name), ["@8gn1/ui", "@8gn1/plugin-chart", "@8gn1/plugin-markdown"]);
  assert.deepEqual(JSON.parse(readFileSync(join(f.out, "candidate.json"), "utf8")), result);
  assert.deepEqual(readdirSync(f.out).sort(), [...result.files.map((x) => x.file), "candidate.json"].sort());
  for (const { file, sha256 } of result.files) {
    assert.equal(sha256, createHash("sha256").update(readFileSync(join(f.out, file))).digest("hex"));
    assert.equal(JSON.parse(inside(join(f.out, file), "package.json")).version, "0.2.0-rc.2");
  }
  const ui = join(f.out, result.files[0].file);
  assert.equal(inside(ui, "code.js"), "saved\n");
  assert.doesNotMatch(execFileSync("tar", ["-tzf", ui], { encoding: "utf8" }), /new\.js/);

  assert.equal(f.git("status", "--porcelain"), before);
  assert.equal(readFileSync(code, "utf8"), "unsaved\n");
  assert.match(f.git("show", "develop:packages/ui/package.json"), /"0\.0\.0"/);
  assert.match(readFileSync(join(f.root, "packages", "ui", "package.json"), "utf8"), /"0\.0\.0"/);
  assert.deepEqual(readdirSync(f.temp), []);
});

test("installs, builds with the library first, packs, and nothing else", async () => {
  const f = fixture();
  await packCandidate(f.options);
  assert.deepEqual(readFileSync(f.log, "utf8").trim().split("\n"), [
    "install --frozen-lockfile --prefer-offline",
    ...Array(3).fill("run build"),
    ...Array(3).fill("pack --pack-destination"),
  ]);
  // Their temporary folder is inside the copy, so it goes with the copy.
  for (const folder of readFileSync(`${f.log}.tmpdir`, "utf8").trim().split("\n")) assert.ok(folder.startsWith(join(f.temp, "8gn1-candidate-")), folder);
});

test("a wrong number or a missing argument is one sentence", () => {
  for (const rc of ["0", "-1", "1.5", "one", "01"]) assert.throws(() => parseArgs(["--commit", "develop", "--rc", rc, "--out", "x"]), /--rc is the number of the round/, rc);
  assert.throws(() => parseArgs(["--commit", "develop", "--rc", "1"]), /Usage:/);
  assert.throws(() => parseArgs(["--commit", "develop", "--rc", "1", "--out", "x", "--publish", "yes"]), /Usage:/);
  assert.deepEqual(parseArgs(["--commit", "develop", "--rc", "12", "--out", "x"]), { commit: "develop", rc: "12", out: "x" });
  const run = spawnSync(process.execPath, [SCRIPT, "--commit", "develop", "--rc", "0", "--out", "x"], { encoding: "utf8" });
  assert.equal(run.status, 1);
  assert.equal(run.stderr, '--rc is the number of the round, 1 or more, not "0".\n');
});

test("a wrong commit is one sentence", async () => {
  const f = fixture();
  await assert.rejects(packCandidate({ ...f.options, commit: "nowhere" }), { message: 'There is no commit "nowhere" in this repository.' });
  assert.equal(existsSync(f.out), false);
  clean(f);
});

test("a full folder, a file, and a folder inside the repository are each refused before any work", async () => {
  const f = fixture();
  mkdirSync(f.out);
  appendFileSync(join(f.out, "mine.txt"), "kept");
  await assert.rejects(packCandidate(f.options), /The folder .* is not empty/);
  assert.deepEqual(readdirSync(f.out), ["mine.txt"]);
  await assert.rejects(packCandidate({ ...f.options, out: join(f.out, "mine.txt") }), /is a file, not a folder/);
  for (const out of [f.root, join(f.root, "made", "here"), join(f.root, "..named")]) await assert.rejects(packCandidate({ ...f.options, out }), /must be outside the repository/, out);
  assert.equal(readFileSync(f.log, "utf8"), "");
  clean(f);
});

test("a step that fails says which, and leaves nothing behind", async () => {
  const f = fixture("fail-build");
  await assert.rejects(packCandidate(f.options), /Building packages\/ui failed:\nthe compiler's own words/);
  assert.equal(existsSync(f.out), false);
  clean(f);
});

test("a plug-in that would not take the candidate is refused", async () => {
  const f = fixture("old-range");
  await assert.rejects(packCandidate(f.options), /plugin-chart-0\.2\.0-rc\.1\.tgz asks for @8gn1\/ui "\^0\.1\.0"/);
  assert.equal(existsSync(f.out), false);
  clean(f);
});

const alive = (pid) => {
  try {
    // A process that has ended but is not yet collected still takes signal 0.
    return !/^\d+ \(.*\) Z/.test(readFileSync(`/proc/${pid}/stat`, "utf8"));
  } catch {
    if (existsSync("/proc")) return false;
    try {
      return process.kill(pid, 0);
    } catch {
      return false;
    }
  }
};

for (const [signal, status] of [["SIGHUP", 129], ["SIGINT", 130], ["SIGTERM", 143]]) {
  test(`stopped by ${signal} while it builds: the copy and every process it started are gone`, async () => {
    const f = fixture("slow");
    const program = `import { packCandidate } from ${JSON.stringify(SCRIPT)};
      try { await packCandidate(${JSON.stringify(f.options)}); }
      catch (error) { console.error(error.message); process.exitCode = error.exitCode; }`;
    const child = spawn(process.execPath, ["--input-type=module", "-e", program], { stdio: ["ignore", "ignore", "pipe"] });
    let said = "";
    child.stderr.on("data", (chunk) => (said += chunk));
    const ended = new Promise((done) => child.on("close", done));
    let pids = [];
    try {
      for (let i = 0; i < 100 && !existsSync(`${f.log}.pids`); i++) await new Promise((done) => setTimeout(done, 20));
      pids = readFileSync(`${f.log}.pids`, "utf8").split(" ").map(Number);
      child.kill(signal);
      assert.equal(await ended, status);
      assert.equal(said, "Stopped. Nothing was written, and the temporary copy is removed.\n");
      for (let i = 0; i < 25 && pids.some(alive); i++) await new Promise((done) => setTimeout(done, 20));
      assert.deepEqual(pids.filter(alive), [], "a process is still running");
      assert.equal(existsSync(f.out), false);
      clean(f);
    } finally {
      child.kill("SIGKILL");
      // Only when the test fails is anything left to end.
      for (const pid of pids.filter(alive)) process.kill(pid, "SIGKILL");
    }
  });
}
