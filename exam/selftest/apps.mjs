// The self-test of exam/build.mjs: the runner itself, with a stand-in for Claude Code. It starts no agent and
// calls no model. The two versions of 8GN1 are stood in for by this repository's own packages, given the version
// numbers of the real ones. Run by exam/selftest.mjs.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { APPS, dataFile, intentionFile, projectNote, reachesOut } from "../apps.mjs";
import { EXAM, REPO, fail, files, run, withoutPluginNote } from "../lib.mjs";

export async function testApps({ work, expect }) {
  const read = (file) => readFileSync(file, "utf8");
  const json = (file) => JSON.parse(read(file));
  const stand = join(EXAM, "selftest", "apps");

  const planned = run(process.execPath, [join(EXAM, "build.mjs"), "--plan"]);
  const four = ["records-0.1.1", "records-candidate", "tracker-0.1.1", "tracker-candidate"];
  expect("apps: --plan shows the four builds", planned.code === 0 && four.every((id) => planned.stdout.includes(`  ${id}\n`)), planned.stdout + planned.stderr);

  expect("apps: the note for one package is the exam's and three things more", projectNote(["@8gn1/ui"], "2000-01-02").startsWith(withoutPluginNote(read(join(EXAM, "notes", "with.md"))).trimEnd()) && ["src/data.json", '"today": "2000-01-02"', "after `#`"].every((part) => projectNote(["@8gn1/ui"], "2000-01-02").includes(part)));

  // Code that a build would run, or files it would take in from outside: an app with any is not built.
  const reach = (name, text) => {
    const dir = mkdtempSync(join(work, "reach-"));
    mkdirSync(join(dir, "src"));
    writeFileSync(join(dir, "src", name), text);
    return reachesOut(dir).length;
  };
  expect("apps: a stylesheet that runs code is not built", reach("a.css", '@plugin "./x.js";') === 1 && reach("a.css", '@config "./t.js";') === 1);
  expect("apps: an import or an address that leaves the app is not built", reach("a.ts", 'import x from "../../secret?raw";') === 1 && reach("a.ts", 'new URL("../../k", import.meta.url);') === 1 && reach("a.ts", `import x from "${join(EXAM, "lib.mjs")}?raw";`) === 1 && reach("a.ts", 'await import("/@fs/etc/x");') === 1);
  expect("apps: what stays inside the app is built", reach("a.tsx", 'import data from "./data.json";\nimport "../index.html";\nimport { Button } from "@8gn1/ui";') === 0 && reach("a.css", '@import "tailwindcss";') === 0);

  // The stand-in packages.
  const packed = join(work, "apps-packed");
  const candidate = join(work, "apps-candidate");
  mkdirSync(packed);
  mkdirSync(candidate);
  const pack = (folder) => {
    const built = folder === "ui" ? { code: 0 } : run("pnpm", ["run", "build"], { cwd: join(REPO, "packages", folder) });
    const made = run("pnpm", ["pack", "--pack-destination", packed], { cwd: join(REPO, "packages", folder) });
    const name = readdirSync(packed).find((n) => n.startsWith(`8gn1-${folder}-`));
    if (built.code !== 0 || made.code !== 0 || !name) fail(`Could not pack packages/${folder}:\n${built.stderr ?? ""}${made.stderr}`);
    return join(packed, name);
  };
  /** The packed file with another version written into it, as scripts/pack-candidate.mjs would. */
  const as = (tgz, version, to) => {
    const at = mkdtempSync(join(work, "repack-"));
    run("tar", ["-xzf", tgz, "-C", at]);
    const manifest = json(join(at, "package", "package.json"));
    manifest.version = version;
    if (manifest.peerDependencies?.["@8gn1/ui"]) manifest.peerDependencies["@8gn1/ui"] = `^${version}`;
    writeFileSync(join(at, "package", "package.json"), JSON.stringify(manifest, null, 2));
    if (run("tar", ["-czf", to, "-C", at, "package"]).code !== 0) fail(`Could not write ${to}.`);
    return createHash("sha256").update(readFileSync(to)).digest("hex");
  };
  const ui = pack("ui");
  const old = join(work, "apps-packed", "old.tgz");
  as(ui, "0.1.1", old);
  const version = "0.2.0-rc.1";
  const list = ["ui", "plugin-chart", "plugin-markdown"].map((folder) => {
    const file = `8gn1-${folder}-${version}.tgz`;
    return { name: `@8gn1/${folder}`, file, sha256: as(folder === "ui" ? ui : pack(folder), version, join(candidate, file)) };
  });
  writeFileSync(join(candidate, "candidate.json"), JSON.stringify({ commit: "0".repeat(40), version, files: list }));

  // The stand-in for claude.
  const bin = join(work, "apps-bin");
  mkdirSync(bin);
  cpSync(join(stand, "claude.mjs"), join(bin, "claude"));
  writeFileSync(join(bin, "package.json"), '{"type":"module"}\n');
  run("chmod", ["755", join(bin, "claude")]);
  const mode = (name, more = {}) => writeFileSync(join(bin, "mode.json"), JSON.stringify({ apps: stand, mode: name, ...more }));
  const calls = () => (existsSync(join(bin, "calls.jsonl")) ? read(join(bin, "calls.jsonl")).trim().split("\n").map((line) => JSON.parse(line)) : []);
  // A temporary folder of its own, so that nothing here touches the folders of a build that is really running.
  const scratch = join(work, "apps-tmp");
  mkdirSync(scratch);
  const env = { ...process.env, PATH: `${bin}:${process.env.PATH}`, TMPDIR: scratch };

  // Without Rust the verifier cannot be tried. That is said, not passed over.
  const probe = join(work, "apps-probe");
  mkdirSync(probe);
  writeFileSync(join(probe, "a.tsx"), "export default function A() {\n  return <p>a</p>;\n}\n");
  const rust = run(process.execPath, [join(REPO, "scripts", "verify.mjs"), "--json", probe], { timeout: 900_000 }).code === 0;
  if (!rust) console.log("NOT TRIED: the verifier's mark on a candidate build. It needs Rust, see docs/conventions/verify.md.");

  const out = join(work, "apps-out");
  const argv = (...more) => [join(EXAM, "build.mjs"), "--out", out, ...(rust ? [] : ["--without-verifier"]), ...more];
  const build = (...more) => run(process.execPath, argv(...more), { env, timeout: 900_000 });
  // The other checkouts as they stand now. One made while a session works is not in that session's list.
  const checkouts = () => run("git", ["worktree", "list", "--porcelain"], { cwd: REPO }).stdout.split("\n").filter((l) => l.startsWith("worktree ")).map((l) => l.slice(9)).filter((d) => existsSync(d));
  const standing = checkouts();
  mode("ok");
  const first = build("--old", old, "--candidate", candidate);
  expect("apps: four builds finish", first.code === 0, first.stdout.slice(-2500) + first.stderr);
  if (first.code !== 0) return;
  expect("apps: four sessions were started, one after another", calls().length === 4, calls().length);

  const ids = APPS.flatMap((app) => [`${app}-0.1.1`, `${app}-${version}`]);
  for (const id of ids) {
    const isNew = id.endsWith(version);
    const folder = join(out, "builds", id);
    const marks = json(join(folder, "marks.json"));
    const record = json(join(folder, "record.json"));
    // The stand-in for 0.1.1 is this source under that number, so the one old name its app writes on purpose is reported.
    const reported = JSON.stringify(marks.checker.byRule);
    const wanted = isNew ? "{}" : '{"8gn1/no-unknown-classes":1}';
    expect(`apps, ${id}: types are clean, and the checker reports ${isNew ? "nothing" : "the old name"}`, marks.typecheck.pass && marks.checker.ran && reported === wanted, JSON.stringify([marks.typecheck, marks.checker.byRule, marks.checker.error]));
    expect(`apps, ${id}: built, and seen from a folder that is not the root`, marks.page.built && marks.page.desktop.styled && marks.page.desktop.textLength > 0 && !marks.page.desktop.consoleErrors.length, JSON.stringify(marks.page).slice(0, 600));
    expect(`apps, ${id}: the clock stands at the data's day`, marks.page.phone?.text?.includes("The data's day: 2027-01-11. The clock's: 2027-01-11."), marks.page.phone?.text);
    expect(`apps, ${id}: a picture at each width`, ["desktop-0-start.png", "phone-0-start.png"].every((n) => existsSync(join(folder, "pictures", n))));
    // The width stands in the first bytes of a PNG.
    expect(`apps, ${id}: the phone's picture is as wide as a phone`, readFileSync(join(folder, "pictures", "phone-0-start.png")).readUInt32BE(16) === 390);
    expect(`apps, ${id}: the verifier marks the candidate only`, isNew && rust ? marks.verifier?.ran === true : marks.verifier === undefined, JSON.stringify(marks.verifier));
    const note = read(join(folder, "project", "AGENTS.md"));
    expect(`apps, ${id}: the note names what is installed and nothing more`, note.includes("`@8gn1/plugin-chart`") === isNew && note.includes("`@8gn1/plugin-markdown`") === isNew && note.includes("`@8gn1/ui`"), note);
    expect(`apps, ${id}: nothing to report`, record.session.lacked === "LACKED.md" && record.session.data === "" && record.session.readsData && !record.session.changedSetup.length && !record.session.isolation.problems.length, JSON.stringify(record.session));
    const hand = join(out, "for-architect", id);
    const top = existsSync(hand) ? readdirSync(hand).sort().join() : "not there";
    expect(`apps, ${id}: the architect gets the app and LACKED.md`, top === "LACKED.md,eslint.config.mjs,index.html,package.json,src,tsconfig.json,vite.config.ts", top);
    expect(`apps, ${id}: with no path of this computer in it`, existsSync(hand) && files(hand, /./).every((f) => !read(join(hand, f)).includes(work) && !read(join(hand, f)).includes("file:")));
  }
  for (const app of APPS) {
    const call = calls().find((c) => c.prompt === read(intentionFile(app)).trim());
    expect(`apps: the agent is told the ${app} intention, word for word`, call, app);
  }
  const candidates = calls().filter((c) => c.docs.some((f) => f.startsWith("plugin-")));
  expect("apps: the candidate builds have the instruction files of all three packages, and the rich editor's engine", candidates.length === 2 && candidates.every((c) => c.engine && ["bar-chart.md", "markdown-editor.md", "button.md"].every((n) => c.docs.some((f) => f.endsWith(n)))), JSON.stringify(candidates.map((c) => c.docs.length)));
  const one = calls()[0];
  const flag = (name) => one.argv[one.argv.indexOf(name) + 1];
  const own = flag("--allowedTools").match(/Edit\(\/([^)]*)\/\*\*\)/)?.[1];
  expect("apps: the agent may not write the data, settings or installed packages", ["node_modules/**", "src/data.json", ".claude/**"].every((path) => flag("--disallowedTools").includes(`Edit(/${own}/${path})`)), flag("--disallowedTools"));
  const sandbox = JSON.parse(flag("--settings")).sandbox;
  const kept = realpathSync(out);
  const shut = sandbox.filesystem.denyRead;
  expect("apps: the sandbox closes this repository, the records and every other build, and has no network", [REPO, kept].every((d) => shut.includes(d)) && shut.some((d) => d.endsWith("8gn1-apps") && own.startsWith(d)) && sandbox.filesystem.allowRead.join() === own && !sandbox.network.allowedDomains.length, shut.join(" "));
  const others = standing.filter((d) => existsSync(d));
  expect("apps: and every other checkout of this repository", others.length && others.every((d) => shut.includes(realpathSync(d))), others.join(" "));
  expect("apps: a session has the limit of money", flag("--max-budget-usd") === "10", one.argv.join(" ").slice(0, 300));
  expect("apps: nothing of the work folders is left", calls().every((c) => !existsSync(c.cwd)));
  expect("apps: the results have a row for each build", ids.every((id) => read(join(out, "results.md")).includes(`| ${id} |`)));

  const again = build();
  expect("apps: the same command again starts no session", again.code === 0 && calls().length === 4 && again.stdout.includes("4 already done"), again.stdout + again.stderr);

  // What the verifier did not reach is said. The marks of a finished build are changed by hand for this.
  const marksFile = join(out, "builds", `records-${version}`, "marks.json");
  const marksAsMade = read(marksFile);
  writeFileSync(marksFile, JSON.stringify({ ...JSON.parse(marksAsMade), verifier: { ran: true, certain: 0, maybe: 0, doors: 0, missed: 4, reports: [] } }));
  build();
  expect("apps: what the verifier did not reach is shown", read(join(out, "results.md")).includes("4 NOT REACHED") && read(join(out, "results.md")).includes("did not reach 4 uses"), read(join(out, "results.md")));
  writeFileSync(marksFile, marksAsMade);

  // The runner fails after a session has ended: what was paid for is kept, and the next start goes on from it.
  const block = join(out, "builds", "tracker-0.1.1", "reply.md");
  mode("blocked", { block });
  const halted = build("--again", "tracker-0.1.1");
  const paid = calls().length;
  rmSync(block, { recursive: true, force: true });
  mode("ok");
  const resumed = build("--only", "tracker-0.1.1");
  expect("apps: after an error of the runner the session is not run or paid for again", halted.code === 1 && resumed.code === 0 && calls().length === paid && existsSync(join(out, "for-architect", "tracker-0.1.1", "LACKED.md")), halted.stdout + resumed.stdout + resumed.stderr);

  // A session that does what it should not, and one that leaves an app that does not build.
  mode("naughty");
  const bad = build("--again", "records-0.1.1", "--only", "records-0.1.1");
  const said = read(join(out, "results.md"));
  expect("apps: --again runs a finished build once more and keeps the old one", bad.code === 0 && calls().length === paid + 1 && existsSync(join(out, "replaced", "records-0.1.1-1", "record.json")), bad.stdout + bad.stderr);
  expect("apps: a changed data file is said", said.includes("records-0.1.1: THE AGENT CHANGED src/data.json"), said);
  expect("apps: a missing LACKED.md is said", said.includes("records-0.1.1: LACKED.md IS MISSING"), said);
  expect("apps: settings, links and changed setup are said", ["made a .claude folder", "links were left out: src/outside.json", "the agent changed vite.config.ts"].every((part) => said.includes(part)), said);
  const hard = json(join(out, "builds", "records-0.1.1", "marks.json"));
  const held = join(out, "for-architect", "records-0.1.1.held");
  // What is handed over is what was marked: its data file is the one the marks and pictures used.
  expect("apps: the marks are made with the setup and the data as given", hard.page.built && read(join(held, "src", "data.json")) === read(dataFile("records")), hard.page.error);
  expect("apps: an app that names a path of this computer is held back", !existsSync(join(out, "for-architect", "records-0.1.1")) && read(join(held, "HELD.txt")).includes("src/where.ts:1: a path of this computer"));
  expect("apps: and so are an address and a key, without being repeated", ["src/where.ts:2: an address", "src/where.ts:3: a secret"].every((part) => read(join(held, "HELD.txt")).includes(part)) && !read(join(held, "HELD.txt")).includes("coffee-mail"), read(join(held, "HELD.txt")));
  expect("apps: and a link is not handed over", !existsSync(join(held, "src", "outside.json")));
  // The network goes.
  mode("offline");
  const lost = build("--again", "records-0.1.1", "--only", "records");
  expect("apps: a failed session is not a build, and no other is started", lost.code === 1 && lost.stdout.includes("The service cannot be reached") && lost.stdout.includes("Run the same command without --again"), lost.stdout + lost.stderr);
  expect("apps: what a failed session cost is said", read(join(out, "results.md")).includes("sessions that failed $0.25"));
  expect("apps: what the failed session left is kept", existsSync(join(out, "builds", "records-0.1.1", "attempt-1", "why.txt")));

  // Stopped by hand while a session works; a second runner meanwhile; carried on afterwards.
  mode("hang");
  const before = calls().length;
  const running = spawn(process.execPath, argv("--only", "records-0.1.1"), { env, stdio: "ignore" });
  const ended = new Promise((done) => running.on("close", done));
  for (let i = 0; i < 1200 && calls().length === before; i++) await new Promise((done) => setTimeout(done, 100));
  const second = build("--only", "records-0.1.1");
  expect("apps: a second runner in the same folder is refused", second.code === 2 && second.stderr.includes("already working"), second.stdout + second.stderr);
  running.kill("SIGINT");
  const code = await ended;
  const session = calls().at(-1);
  const gone = () => {
    try {
      process.kill(session.pid, 0);
      return false;
    } catch {
      return true;
    }
  };
  expect("apps: Ctrl-C stops the runner and the session with it", code === 130 && calls().length === before + 1 && gone(), code);

  // The limit of time, on a session that leaves an app which does not build.
  const limit = build("--only", "records-0.1.1", "--minutes", "0.03");
  expect("apps: carried on, a broken-off session starts afresh and what it had is kept", limit.stdout.includes("an earlier session was broken off") && existsSync(join(out, "builds", "records-0.1.1", "attempt-2", "project", "NOTES.md")), limit.stdout + limit.stderr);
  const stopped = read(join(out, "results.md"));
  expect("apps: a session stopped at the limit is said to be, and is a finished build", limit.code === 0 && stopped.includes("stopped at the limit of 0.03 minutes"), limit.stdout + limit.stderr);
  expect("apps: an app that does not build is said, and what was made is kept", stopped.includes("DID NOT BUILD") && existsSync(join(out, "builds", "records-0.1.1", "project", "src", "App.tsx")), stopped);

  // A plug-in of the account reaches the session: it is ended there, and not after an hour.
  mode("account");
  // A limit of its own: if the early end breaks, the stand-in works on, and this must fail rather than hang.
  const joined = run(process.execPath, argv("--again", "tracker-0.1.1", "--minutes", "0.5"), { env, timeout: 240_000 });
  expect("apps: a session that is not apart is ended at its start", joined.code === 1 && joined.stdout.includes("ended at its start. It had plugins: from-the-account") && !existsSync(join(bin, "went-on")), joined.stdout + joined.stderr);
  expect("apps: and with --again alone, carrying on is said so that no other build would start", joined.stdout.includes('with "--only tracker-0.1.1" in place of "--again tracker-0.1.1"'), joined.stdout);

  // What is refused before anything is started.
  mode("ok");
  const count = calls().length;
  const about = read(join(out, "apps.json"));
  const changed = JSON.parse(about);
  changed.data.tracker = "another";
  writeFileSync(join(out, "apps.json"), JSON.stringify(changed));
  const other = build();
  writeFileSync(join(out, "apps.json"), about);
  expect("apps: a folder started with another data file is not carried on", other.code === 2 && other.stderr.includes('data file of "tracker" has changed'), other.stderr);
  rmSync(join(candidate, list[1].file));
  const without = build("--candidate", candidate);
  expect("apps: a missing package file is named", without.code === 2 && without.stderr.includes("A package file is missing") && without.stderr.includes(list[1].file), without.stderr);
  expect("apps: and none of these started a session", calls().length === count);
}
