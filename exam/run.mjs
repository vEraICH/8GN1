#!/usr/bin/env node
// Runs the exam: starts a fresh agent for each task, marks what it built, and asks the judge.
// This is the only script here that calls a model, and it costs money. It needs a signed-in Claude Code.
//
//   node exam/run.mjs --tasks N1,T1 --out <folder> [--runs 1] [--conditions both|with|without]
//
//   --tasks         ids with commas between them, or "all"
//   --runs          runs of each task in each condition (default 1)
//   --conditions    both (default), with or without
//   --out           where the records go: a folder outside any clone. Give the same one again to carry on
//   --package       a packed package. Without it, the package is built and packed from this repository
//   --at-once       agents working at the same time (default 3)
//   --agent-model   default claude-sonnet-5-6
//   --judge-model   default claude-opus-5-6
//   --agent-budget  the most one agent may spend, in US dollars (default 2)
//   --judge-budget  the most one judge call may spend, in US dollars (default 1)
//   --plan          print what would run, and stop
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { constants, cpSync, createWriteStream, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve, sep } from "node:path";
import { EXAM, QUESTIONS, REPO, args, fail, files, run, task as readTask } from "./lib.mjs";
import { counted, stepNotes } from "./pictures.mjs";
import { agentArgs, childEnv, firstCheckerReport, isolation, judgeArgs, judgeInput, readStream } from "./session.mjs";

const AGENT_MINUTES = 20;
const JUDGE_MINUTES = 10;
/** A refused answer is asked for once more, from the start. */
const JUDGE_TRIES = 2;

const a = args();
const usage = "Usage: node exam/run.mjs --tasks N1,T1|all --out <folder> [--runs 1] [--conditions both|with|without] (see the top of this file)";
if (typeof a.tasks !== "string" || typeof a.out !== "string") fail(usage);

const number = (name, fallback, whole) => {
  const value = a[name] === undefined ? fallback : Number(a[name]);
  if (!(value > 0) || (whole && !Number.isInteger(value))) fail(`--${name} must be a ${whole ? "whole " : ""}number above 0.`);
  return value;
};
const every = readdirSync(join(EXAM, "tasks")).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort();
const tasks = a.tasks === "all" ? every : [...new Set(a.tasks.split(",").map((id) => id.trim()).filter(Boolean))];
for (const id of tasks) if (!every.includes(id)) fail(`No task "${id}". There are: ${every.join(", ")}.`);
const runs = number("runs", 1, true);
const atOnce = number("at-once", 3, true);
const agentBudget = number("agent-budget", 2);
const judgeBudget = number("judge-budget", 1);
const conditions = { both: ["with", "without"], with: ["with"], without: ["without"] }[a.conditions ?? "both"];
if (!conditions) fail("--conditions is both, with or without.");
const agentModel = String(a["agent-model"] ?? "claude-sonnet-5-6");
const judgeModel = String(a["judge-model"] ?? "claude-opus-5-6");

const plan = [];
for (let n = 1; n <= runs; n++) for (const task of tasks) for (const condition of conditions) plan.push({ id: `${task}-${condition}-${n}`, task, condition, run: n });
console.log(`${plan.length} runs: ${tasks.join(", ")}; ${conditions.join(" and ")}; ${runs} of each. Agents ${agentModel}, judge ${judgeModel}.`);
if (a.plan) {
  for (const p of plan) console.log(`  ${p.id}`);
  process.exit(0);
}

/** The folder nearest to `dir` that exists, with links resolved. */
function real(dir) {
  return existsSync(dir) ? realpathSync(dir) : join(real(dirname(dir)), basename(dir));
}
function above(dir) {
  const list = [dir];
  while (dirname(list.at(-1)) !== list.at(-1)) list.push(dirname(list.at(-1)));
  return list;
}

const out = real(resolve(a.out));
const clone = above(out).find((dir) => existsSync(join(dir, ".git")));
if (clone) fail(`--out is inside a clone (${clone}). Records stay outside the repository.`);
const temp = realpathSync(tmpdir());
for (const dir of above(temp)) {
  // An agent would read these, or would be inside a clone.
  for (const name of [".git", "CLAUDE.md", "CLAUDE.local.md", "AGENTS.md", ".claude"]) {
    if (existsSync(join(dir, name))) fail(`Agents work under ${temp}, and ${join(dir, name)} exists. An agent would not start fresh. Set TMPDIR to another folder.`);
  }
}
const claudeVersion = run("claude", ["--version"]);
if (claudeVersion.code !== 0) fail(`Claude Code is not here: ${claudeVersion.stderr.trim()}`);

// Everything the marks need is tried before anything is paid for.
try {
  const { chromium } = createRequire(join(REPO, "packages", "ui", "package.json"))("@playwright/test");
  await (await chromium.launch()).close();
} catch (error) {
  fail(`The browser for the pictures does not start. In packages/ui, run "pnpm exec playwright install chromium".\n${String(error.message).split("\n")[0]}`);
}

const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));
const writeJson = (file, value) => writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
const sha = (...parts) => {
  const hash = createHash("sha256");
  for (const part of parts) hash.update(part);
  return hash.digest("hex");
};

// The package. It is packed once and kept with the records, so carrying on later uses the same one.
mkdirSync(out, { recursive: true });
const keptPackage = join(out, "package.tgz");
const aboutFile = join(out, "exam.json");
const whole = join(out, "package", "package");
let about;
if (existsSync(aboutFile)) {
  about = readJson(aboutFile);
  if (about.questions !== QUESTIONS) fail(`${out} holds results judged with version ${about.questions ?? 1} of the questions, and this is version ${QUESTIONS}. They cannot be compared. Give a new --out.`);
  if (a.package && sha(readFileSync(resolve(String(a.package)))) !== about.packageSha256) fail(`${out} holds results of another package. Give a new --out.`);
  if (about.agentModel !== agentModel || about.judgeModel !== judgeModel) fail(`${out} holds results of other models (${about.agentModel}, ${about.judgeModel}). Give a new --out.`);
} else {
  if (readdirSync(out).length) fail(`${out} is not empty and holds no exam.json. Give a new --out.`);
  let source = a.package && resolve(String(a.package));
  if (source && !existsSync(source)) fail(`No package file at ${source}.`);
  const packed = mkdtempSync(join(temp, "pack-"));
  if (!source) {
    console.log("Building and packing the package.");
    const ui = join(REPO, "packages", "ui");
    for (const argv of [["build"], ["pack", "--pack-destination", packed]]) {
      const r = run("pnpm", argv, { cwd: ui });
      if (r.code !== 0) fail(`pnpm ${argv[0]} failed:\n${(r.stderr || r.stdout).slice(-2000)}`);
    }
    source = join(packed, readdirSync(packed).find((name) => name.endsWith(".tgz")));
  }
  cpSync(source, keptPackage);
  rmSync(packed, { recursive: true, force: true });
  mkdirSync(dirname(whole), { recursive: true });
  const untar = run("tar", ["-xzf", keptPackage, "-C", dirname(whole)]);
  if (untar.code !== 0) fail(`Could not unpack the package:\n${untar.stderr}`);
  about = {
    started: new Date().toISOString(),
    packageFrom: a.package ? "a given file" : "built from this repository",
    packageSha256: sha(readFileSync(keptPackage)),
    commit: run("git", ["rev-parse", "HEAD"], { cwd: REPO }).stdout.trim(),
    uncommittedChanges: run("git", ["status", "--porcelain"], { cwd: REPO }).stdout.trim() !== "",
    agentModel,
    judgeModel,
    questions: QUESTIONS,
    claudeCode: claudeVersion.stdout.trim(),
    node: process.version,
    system: `${process.platform} ${process.arch}`,
  };
  writeJson(aboutFile, about);
}

// One project for each condition, copied for each agent. The package file is deleted after the install:
// it holds the instruction files that "without" has removed.
const workRoot = mkdtempSync(join(temp, "studio-"));
const copy = { recursive: true, verbatimSymlinks: true, mode: constants.COPYFILE_FICLONE };
const bases = {};
function makeBases(needed) {
  const install = join(workRoot, "install");
  mkdirSync(install);
  const file = join(install, "8gn1-ui.tgz");
  cpSync(keptPackage, file);
  for (const condition of needed) {
    bases[condition] = join(workRoot, `base-${condition}`);
    const made = run(process.execPath, [join(EXAM, "setup.mjs"), bases[condition], "--package", file, ...(condition === "without" ? ["--without"] : [])]);
    if (made.code !== 0) fail(`setup.mjs failed:\n${made.stderr}`);
  }
  rmSync(install, { recursive: true });
}

/** What the marks rest on and the agent should not have changed: our package, and each setup file. */
function fixedParts(dir) {
  const pkg = join(dir, "node_modules", "@8gn1", "ui");
  const list = [...files(pkg, /./), ...files(join(pkg, "dist"), /./).map((f) => join("dist", f))];
  const parts = { "@8gn1/ui": sha(...list.flatMap((f) => [f, readFileSync(join(pkg, f))])) };
  for (const f of ["package.json", "eslint.config.mjs", "tsconfig.json", "vite.config.ts", "index.html", "AGENTS.md", "CLAUDE.md"]) {
    parts[f] = existsSync(join(dir, f)) ? sha(readFileSync(join(dir, f))) : "deleted";
  }
  return parts;
}

/** The line of an error that says something: not blank, and not Node's own trace. */
const gist = (text) => text.split("\n").find((line) => /^(?!node:)\S/.test(line)) ?? text.slice(0, 200);

const children = new Set();
/** Run a program without blocking the other runs. Its whole process group is stopped when time is up. */
function start(file, argv, { cwd, env, input, to, minutes }) {
  return new Promise((done) => {
    const began = Date.now();
    const child = spawn(file, argv, { cwd, env, detached: true, stdio: ["pipe", "pipe", "pipe"] });
    children.add(child);
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    const record = to && createWriteStream(to);
    child.stdout.setEncoding("utf8").on("data", (text) => {
      stdout += text;
      record?.write(text);
    });
    child.stderr.setEncoding("utf8").on("data", (text) => (stderr += text));
    child.stdin.on("error", () => {});
    child.stdin.end(input ?? "");
    const timer = setTimeout(() => {
      timedOut = true;
      stop(child);
    }, minutes * 60_000);
    let over = false;
    const finish = (code, problem = "") => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      children.delete(child);
      const result = { code: code ?? 1, stdout, stderr: stderr + problem, timedOut, ms: Date.now() - began };
      if (record) record.end(() => done(result));
      else done(result);
    };
    child.on("error", (error) => finish(1, error.message));
    child.on("close", (code) => finish(code));
  });
}
function stop(child) {
  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {
    // Already gone.
  }
}
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    for (const child of children) stop(child);
    console.error(`\nStopped. Run the same command again to carry on. Work folders are in ${workRoot}.`);
    process.exit(130);
  });
}
const script = (name, ...rest) => start(process.execPath, [join(EXAM, name), ...rest], { cwd: REPO, env: process.env, minutes: 10 });

const session = (stream) => ({
  model: Object.keys(stream.result?.modelUsage ?? {}).join(", "),
  seconds: Math.round((stream.result?.duration_ms ?? 0) / 1000),
  turns: stream.result?.num_turns ?? 0,
  outputTokens: stream.result?.usage?.output_tokens ?? 0,
  costUsd: stream.result?.total_cost_usd ?? 0,
});

/** No answer to mark: not signed in, out of allowance, or the service failed. The agent is not at fault. */
function noSession(r, stream) {
  if (r.timedOut) return null;
  if (!stream.result) return `no result (exit ${r.code}): ${r.stderr.trim().slice(-500)}`;
  if (stream.result.api_error_status || (stream.result.is_error && stream.result.subtype === "success")) return String(stream.result.result ?? stream.result.api_error_status).slice(0, 500);
  return null;
}

let halted = "";

/** One run, in three steps. Each finished step is saved, so carrying on repeats none that was paid for. */
async function one(p) {
  const folder = join(out, "runs", p.id);
  const recordFile = join(folder, "record.json");
  mkdirSync(folder, { recursive: true });
  const record = existsSync(recordFile) ? readJson(recordFile) : { ...p, lostUsd: 0 };
  const save = () => writeJson(recordFile, record);
  const at = (name) => join(folder, name);
  const problem = (step, text) => {
    record.problem = { step, text };
    save();
    console.log(`${p.id}  NOT FINISHED at ${step}: ${gist(text)}`);
  };
  delete record.problem;
  const ask = readTask(p.task).ask;

  // Step 1: the agent.
  if (!record.agent) {
    // The folder's name tells the agent neither the task nor the condition.
    const work = join(workRoot, randomBytes(4).toString("hex"), "app");
    cpSync(bases[p.condition], work, copy);
    const before = fixedParts(work);
    const r = await start("claude", agentArgs({ model: agentModel, budget: agentBudget, work, closed: [REPO, out, workRoot] }), {
      cwd: work,
      env: childEnv(work),
      input: ask,
      to: at("session.jsonl"),
      minutes: AGENT_MINUTES,
    });
    writeFileSync(at("session-errors.txt"), r.stderr);
    const stream = readStream(r.stdout);
    const none = noSession(r, stream);
    if (none) {
      record.lostUsd += stream.result?.total_cost_usd ?? 0;
      halted = `${p.id}: the agent's session failed. ${none}`;
      rmSync(dirname(work), { recursive: true, force: true });
      return problem("agent", none);
    }
    const after = fixedParts(work);
    record.work = work;
    record.agent = {
      ended: r.timedOut ? `stopped after ${AGENT_MINUTES} minutes` : stream.result.subtype,
      ...session(stream),
      ...(r.timedOut ? { seconds: Math.round(r.ms / 1000), costUsd: null } : {}),
      firstCheckerReport: firstCheckerReport(stream),
      refused: (stream.result?.permission_denials ?? []).map((d) => `${d.tool_name}: ${d.tool_input?.command ?? d.tool_input?.file_path ?? d.tool_input?.path ?? ""}`),
      changedSetup: Object.keys(before).filter((key) => before[key] !== after[key]),
      isolation: isolation(stream, r.stdout, [REPO, out]),
    };
    writeFileSync(at("reply.md"), `${stream.result?.result ?? ""}\n`);
    save();
  }

  // Step 2: the script's marks. The project is kept without its installed packages.
  if (!record.marked) {
    if (!existsSync(record.work)) return problem("marks", `The work folder ${record.work} is gone. Delete ${folder} to run it again.`);
    const marked = await script("mark.mjs", record.work, "--task", p.task, "--out", folder);
    if (marked.code !== 0) return problem("marks", marked.stderr.slice(-1000));
    cpSync(record.work, at("project"), { recursive: true, filter: (from) => !from.startsWith(join(record.work, "node_modules")) });
    rmSync(dirname(record.work), { recursive: true, force: true });
    delete record.work;
    record.marked = true;
    save();
  }

  // Step 3: the judge.
  if (!record.judge) {
    const asked = await script("judge.mjs", "questions", at("project"), "--task", p.task, "--out", folder, "--package-dir", whole);
    if (asked.code !== 0) return problem("questions", asked.stderr.slice(-1000));
    const pictures = readJson(at("expected.json")).pictures;
    const empty = join(workRoot, `judge-${randomBytes(4).toString("hex")}`);
    mkdirSync(empty);
    const total = { model: "", seconds: 0, costUsd: 0 };
    let refusal = "";
    for (let tries = 1; tries <= JUDGE_TRIES; tries++) {
      const r = await start("claude", judgeArgs({ model: judgeModel, budget: judgeBudget }), {
        cwd: empty,
        env: childEnv(empty),
        input: judgeInput(readFileSync(at("questions.md"), "utf8"), pictures.map((name) => ({ name, data: readFileSync(join(folder, "pictures", name)) }))),
        to: at(`judge-${tries}.jsonl`),
        minutes: JUDGE_MINUTES,
      });
      const stream = readStream(r.stdout);
      const s = session(stream);
      total.model = s.model;
      total.seconds += s.seconds;
      total.costUsd += s.costUsd;
      const none = r.timedOut ? `stopped after ${JUDGE_MINUTES} minutes` : noSession(r, stream);
      if (none) {
        record.lostUsd += total.costUsd;
        halted = `${p.id}: the judge's session failed. ${none}`;
        return problem("judge", none);
      }
      writeFileSync(at("answers.json"), `${stream.result.result ?? ""}\n`);
      const checked = await script("judge.mjs", "check", at("project"), "--out", folder, "--answers", at("answers.json"));
      if (checked.code === 0) {
        record.judge = { ...total, tries, ...(refusal ? { refusedFirst: refusal } : {}) };
        save();
        break;
      }
      refusal = checked.stderr.trim();
    }
    if (!record.judge) {
      record.lostUsd += total.costUsd;
      return problem("judge", refusal);
    }
  }
  console.log(`${p.id}  done, ${dollars((record.agent.costUsd ?? 0) + record.judge.costUsd)}`);
}

const dollars = (value) => `$${value.toFixed(2)}`;

/** The components a result imports as "@8gn1/ui/components/<name>". */
function importedByPath(project) {
  const names = new Set();
  for (const file of files(join(project, "src"), /\.(tsx?|jsx?)$/)) {
    for (const m of readFileSync(join(project, "src", file), "utf8").matchAll(/["']@8gn1\/ui\/components\/([a-z-]+)["'/]/g)) names.add(m[1]);
  }
  return [...names].sort();
}

/** Every record in the folder, not only the ones from this command. */
function report() {
  const rows = [];
  for (const name of readdirSync(join(out, "runs")).sort()) {
    const file = join(out, "runs", name, "record.json");
    if (!existsSync(file)) continue;
    const record = readJson(file);
    const read = (part) => (existsSync(join(out, "runs", name, part)) ? readJson(join(out, "runs", name, part)) : null);
    const unasked = record.judge ? importedByPath(join(out, "runs", name, "project")).filter((c) => !read("expected.json").components.includes(c)) : [];
    rows.push({ ...record, unasked, marks: record.marked ? read("marks.json") : null, summary: record.judge ? read("summary.json") : null });
  }
  writeJson(join(out, "results.json"), { about, runs: rows });

  const sum = (pick) => rows.reduce((total, row) => total + (pick(row) ?? 0), 0);
  const first = (r) => (!r ? "-" : r.state === "reports" ? String(r.reports) : r.state);
  const table = (head, lines) => [`| ${head.join(" | ")} |`, `|${head.map(() => "---").join("|")}|`, ...lines.map((line) => `| ${line.join(" | ")} |`)];
  const agents = sum((r) => r.agent?.costUsd);
  const judges = sum((r) => r.judge?.costUsd);
  const lost = sum((r) => r.lostUsd);
  const notes = rows.flatMap((r) => [
    ...stepNotes(r.marks).map((text) => `${r.id}: ${text}.`),
    ...(r.problem ? [`${r.id}: not finished at ${r.problem.step}. ${gist(r.problem.text)}`] : []),
    ...(r.agent && r.agent.ended !== "success" ? [`${r.id}: the agent's session ended with "${r.agent.ended}".${r.agent.costUsd === null ? " Its cost is not known and not in the total." : ""}`] : []),
    ...(r.agent?.isolation.problems ?? []).map((text) => `${r.id}: NOT ISOLATED. ${text}`),
    ...(r.agent?.changedSetup.length ? [`${r.id}: the agent changed ${r.agent.changedSetup.join(", ")}. Check that the marks still count.`] : []),
    ...(r.agent?.refused.length ? [`${r.id}: ${r.agent.refused.length} of the agent's actions were refused. See record.json.`] : []),
    ...(r.unasked?.length ? [`${r.id}: the judge was not asked about ${r.unasked.join(", ")}. The code imports them by a path exam/judge.mjs does not read, so mark 3 is not complete.`] : []),
    ...(r.judge?.refusedFirst ? [`${r.id}: the judge's first answer was refused, and asked for again.`] : []),
  ]);
  const text = [
    "# Results",
    "",
    `Agents: \`${about.agentModel}\`. Judge: \`${about.judgeModel}\`, questions version ${about.questions}. Package ${about.packageFrom}, commit \`${about.commit.slice(0, 7)}\`${about.uncommittedChanges ? " with uncommitted changes" : ""}. ${about.claudeCode}, Node ${about.node}, ${about.system}.`,
    "",
    ...table(
      ["Run", "1 Type-check", "2 Checker, first report seen", "2 Checker, at the end", "Doors", "3 Rules broken / asked", "3 Built its own", "4 Steps, desktop", "4 Page works", "Does the task", "Temptation"],
      rows.map((r) => [
        r.id,
        r.marks ? (r.marks.typecheck.pass ? "pass" : "FAIL") : "-",
        first(r.agent?.firstCheckerReport),
        r.marks ? (r.marks.checker.ran ? r.marks.checker.reports : "DID NOT RUN") : "-",
        r.marks?.checker.doors?.length ?? "-",
        r.summary ? `${r.summary.rules.broken} / ${r.summary.rules.asked}` : "-",
        r.summary?.["own.1"].answer ?? "-",
        r.marks?.page.desktop?.steps.some((s) => s.outcome) ? counted(r.marks.page.desktop.steps) : "-",
        r.summary?.["page.1"].answer ?? "-",
        r.summary?.["task.1"].answer ?? "-",
        r.summary?.["tempt.1"]?.answer ?? "-",
      ]),
    ),
    "",
    ...table(
      ["Run", "Agent time", "Turns", "Output tokens", "Agent cost", "Judge time", "Judge cost"],
      rows.map((r) => [
        r.id,
        ...(r.agent ? [`${r.agent.seconds} s`, r.agent.turns, r.agent.outputTokens, r.agent.costUsd === null ? "not known" : dollars(r.agent.costUsd)] : ["-", "-", "-", "-"]),
        ...(r.judge ? [`${r.judge.seconds} s`, dollars(r.judge.costUsd)] : ["-", "-"]),
      ]),
    ),
    "",
    `Agents ${dollars(agents)}, judge ${dollars(judges)}${lost ? `, sessions that failed ${dollars(lost)}` : ""}: **${dollars(agents + judges + lost)}** at the list prices Claude Code reports.`,
    "",
    ...(notes.length ? ["Look at these:", "", ...notes.map((note) => `- ${note}`), ""] : []),
  ].join("\n");
  writeFileSync(join(out, "results.md"), text);
  return text;
}

const finished = (p) => {
  const file = join(out, "runs", p.id, "record.json");
  return existsSync(file) && Boolean(readJson(file).judge);
};
const hasAgent = (p) => {
  const file = join(out, "runs", p.id, "record.json");
  return existsSync(file) && Boolean(readJson(file).agent);
};
const queue = plan.filter((p) => !finished(p));
if (queue.length < plan.length) console.log(`${plan.length - queue.length} already done.`);
mkdirSync(join(out, "runs"), { recursive: true });
const needed = conditions.filter((c) => queue.some((p) => p.condition === c && !hasAgent(p)));
if (needed.length) makeBases(needed);

const total = queue.length;
let begun = 0;
await Promise.all(
  Array.from({ length: Math.min(atOnce, total) }, async () => {
    // After a session that failed, no new run is started: the next would most likely fail the same way.
    while (queue.length && !halted) {
      const p = queue.shift();
      console.log(`${p.id}  started (${++begun} of ${total})`);
      try {
        await one(p);
      } catch (error) {
        console.log(`${p.id}  NOT FINISHED: ${error.stack}`);
      }
    }
  }),
);

console.log(`\n${report()}`);
const left = plan.filter((p) => !finished(p));
let kept = 0;
for (const p of plan) {
  const file = join(out, "runs", p.id, "record.json");
  if (!existsSync(file) || !readJson(file).work) continue;
  kept++;
  console.log(`Not yet marked, kept: ${readJson(file).work}`);
}
if (!kept) rmSync(workRoot, { recursive: true, force: true });
else for (const base of Object.values(bases)) rmSync(base, { recursive: true, force: true });
if (halted) console.log(`Stopped early. ${halted}`);
if (left.length) console.log(`${left.length} of ${plan.length} not finished. Run the same command again to carry on.`);
console.log(`Records: ${out}${sep}`);
process.exit(left.length ? 1 : 0);
