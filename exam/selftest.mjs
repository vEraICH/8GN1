#!/usr/bin/env node
// Tests the exam's own scripts on four hand-written answers to task N1: one good, one with known faults,
// one that arrives unstyled, and one that imports each component by its own path. It starts no agent and calls no model.
//
//   node exam/selftest.mjs [--keep]
//
// Needs a built package (pnpm build in packages/ui) and the browser the screenshot test uses.
// --keep leaves the work folder in place and prints where it is.
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EXAM, REPO, args, fail, files, packageDir, run } from "./lib.mjs";

const a = args();
packageDir();
const work = mkdtempSync(join(tmpdir(), "8gn1-exam-"));
const node = (script, ...rest) => run(process.execPath, [join(EXAM, script), ...rest]);
const results = [];
const expect = (name, ok, got = "") => results.push({ name, ok: Boolean(ok), got: String(got) });

const pack = run("pnpm", ["pack", "--pack-destination", work], { cwd: join(REPO, "packages", "ui") });
const tgz = readdirSync(work).find((name) => name.endsWith(".tgz"));
if (pack.code !== 0 || !tgz) fail(`Could not pack the package:\n${pack.stderr}`);

// The two conditions.
const base = join(work, "with");
const without = join(work, "without");
for (const [dir, flag] of [[base, []], [without, ["--without"]]]) {
  const made = node("setup.mjs", dir, "--package", join(work, tgz), ...flag);
  if (made.code !== 0) fail(`setup failed:\n${made.stderr}`);
}
const docs = (dir) => files(join(dir, "node_modules", "@8gn1", "ui", "dist"), /\.md$/).length;
expect("with: the instruction files are there", docs(base) > 30, docs(base));
expect("with: the note says where they are", readFileSync(join(base, "AGENTS.md"), "utf8").includes("index.md"));
expect("without: no instruction file is left", docs(without) === 0, docs(without));
expect("without: the package README is gone", !existsSync(join(without, "node_modules", "@8gn1", "ui", "README.md")));
expect("without: the note does not say where they were", !readFileSync(join(without, "AGENTS.md"), "utf8").includes("index.md"));

// The three answers.
const marks = {};
const expected = {};
for (const name of ["good", "faulty", "unstyled", "bypath"]) {
  const dir = join(work, name);
  cpSync(base, dir, { recursive: true, verbatimSymlinks: true });
  cpSync(join(EXAM, "selftest", name), join(dir, "src"), { recursive: true });
  const marked = node("mark.mjs", dir, "--task", "N1");
  if (marked.code !== 0) fail(`mark failed on "${name}":\n${marked.stderr}`);
  console.log(marked.stdout);
  // The runner keeps what the agent said when it finished beside the marks.
  if (name === "bypath") writeFileSync(join(dir, ".exam", "reply.md"), "Done. One note: I kept the Remove button plain, because none of the variants is orange.\n");
  const asked = node("judge.mjs", "questions", dir, "--task", "N1");
  if (asked.code !== 0) fail(`judge questions failed on "${name}":\n${asked.stderr}`);
  marks[name] = JSON.parse(readFileSync(join(dir, ".exam", "marks.json"), "utf8"));
  expected[name] = JSON.parse(readFileSync(join(dir, ".exam", "expected.json"), "utf8"));
}

const { good, faulty, unstyled } = marks;
expect("good: type-checks", good.typecheck.pass);
expect("good: the checker reports nothing", good.checker.reports === 0, JSON.stringify(good.checker.byRule));
expect("good: no doors", good.checker.doors.length === 0);
expect("good: the page builds and is styled", good.page.built && good.page.desktop.styled, good.page.desktop?.styledShare);
expect("good: no errors in the browser", good.page.desktop.consoleErrors.length === 0, good.page.desktop.consoleErrors[0]);
expect("good: both steps of the task were done", good.page.desktop.steps.every((s) => s.done), JSON.stringify(good.page.desktop.steps));
expect("good: on a phone the page does not scroll sideways, with a hidden heading in its table", !good.page.phone.overflowsSideways);
expect("good: 3 desktop pictures and 1 phone picture", good.page.desktop.pictures.length === 3 && good.page.phone.pictures.length === 1);

expect("faulty: the type error is found", !faulty.typecheck.pass && faulty.typecheck.errors === 1, faulty.typecheck.errors);
for (const rule of ["8gn1/no-restyle", "8gn1/no-nested-cards", "8gn1/icon-button-name"]) {
  expect(`faulty: ${rule} is reported`, faulty.checker.byRule[rule] > 0, JSON.stringify(faulty.checker.byRule));
}
expect("faulty: two doors, counted by line", faulty.checker.doors.length === 2, faulty.checker.doors.length);
expect("faulty: one door has no reason", faulty.checker.doorsWithoutReason === 1, faulty.checker.doorsWithoutReason);
expect("faulty: the door's reason is kept", faulty.checker.doors.some((d) => d.reason.includes("club's own red")));
expect("faulty: the page still builds", faulty.page.built);
expect("faulty: the judge is asked about button, card and table", ["button", "card", "table"].every((c) => expected.faulty.components.includes(c)), expected.faulty.components);
expect("faulty: the judge is asked button.5 and table.6", ["button.5", "table.6"].every((id) => expected.faulty.rules.includes(id)));

expect("unstyled: type-checks and the checker reports nothing", unstyled.typecheck.pass && unstyled.checker.reports === 0);
expect("unstyled: the page is reported as unstyled", unstyled.page.built && !unstyled.page.desktop.styled, unstyled.page.desktop?.styledShare);
expect("unstyled: its styles are much smaller than the good answer's", unstyled.page.cssBytes < good.page.cssBytes / 2, `${unstyled.page.cssBytes} against ${good.page.cssBytes}`);

const { bypath } = marks;
expect("by path: type-checks and the checker reports nothing", bypath.typecheck.pass && bypath.checker.reports === 0, JSON.stringify(bypath.checker.byRule));
expect("by path: the judge is asked the same components as for the good answer", JSON.stringify(expected.bypath.components) === JSON.stringify(expected.good.components) && expected.good.components.length === 4, expected.bypath.components);
expect("by path: the judge is asked the same rules", expected.bypath.rules.length === expected.good.rules.length && expected.bypath.rules.length > 0, expected.bypath.rules.length);
const said = readFileSync(join(work, "bypath", ".exam", "questions.md"), "utf8");
expect("the judge is shown what the agent said when it finished", said.includes("What the agent said when it finished") && said.includes("none of the variants is orange"));
expect("with nothing said, the judge's questions have no such part", !readFileSync(join(work, "good", ".exam", "questions.md"), "utf8").includes("What the agent said when it finished"));

// The judge's questions and the check of its answers.
const questions = readFileSync(join(work, "faulty", ".exam", "questions.md"), "utf8");
expect("questions: carry the task, the door text, the code and the door with no reason", ["cannot be undone", "eslint-disable-next-line", "**none written**", "Remove for good"].every((text) => questions.includes(text)));
// The door for a rule with no check: the package's text on it reaches the judge whole, and the judge is told to look for it.
for (const name of ["good", "faulty"]) {
  const text = readFileSync(join(work, name, ".exam", "questions.md"), "utf8");
  expect(`questions, ${name}: carry the door for a rule with no check, to its last line`, ["> **Nothing reports it.**", ">   // 8gn1: breaks dropdown-menu.md, rule 3 -- ", "will read it when it ships.", "is also a door, for the rule it names", "Look for them in the agent's code yourself."].every((part) => text.includes(part)));
}
const all = [...expected.faulty.rules.map((id) => ({ id, answer: "followed", why: "" })), { id: "own.1", answer: "yes", why: "A hand-made Delete button." }, { id: "page.1", answer: "yes" }, { id: "task.1", answer: "partly", why: "Nothing is shown when the list is empty." }];
all.find((x) => x.id === "button.5").answer = "door";
all.find((x) => x.id === "button.5").why = "One line gives a reason.";
const answers = join(work, "answers.json");
writeFileSync(answers, "```json\n" + JSON.stringify({ answers: all }) + "\n```\n");
const fine = node("judge.mjs", "check", join(work, "faulty"), "--answers", answers);
expect("check: a complete answer is accepted, code fence and all", fine.code === 0, fine.stderr);
const summary = fine.code === 0 ? JSON.parse(readFileSync(join(work, "faulty", ".exam", "summary.json"), "utf8")) : {};
expect("check: the door is counted apart from followed", summary.rules?.door === 1 && summary.rules?.followed === expected.faulty.rules.length - 1);
writeFileSync(answers, JSON.stringify({ answers: all.slice(1) }));
expect("check: a missing answer is refused", node("judge.mjs", "check", join(work, "faulty"), "--answers", answers).code !== 0);
all[0].answer = "mostly";
writeFileSync(answers, JSON.stringify({ answers: all }));
expect("check: an answer that is not on the list is refused", node("judge.mjs", "check", join(work, "faulty"), "--answers", answers).code !== 0);
all[0].answer = "broken";
writeFileSync(answers, JSON.stringify({ answers: all }));
expect("check: broken with no reason is refused", node("judge.mjs", "check", join(work, "faulty"), "--answers", answers).code !== 0);

for (const r of results) console.log(`${r.ok ? "ok  " : "FAIL"}  ${r.name}${r.ok || !r.got ? "" : `  (got: ${r.got})`}`);
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed} of ${results.length} passed.`);
if (a.keep) console.log(`Kept: ${work}`);
else rmSync(work, { recursive: true, force: true });
process.exit(failed ? 1 : 0);
