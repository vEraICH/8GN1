#!/usr/bin/env node
// Tests the exam's own scripts on four hand-written answers to task N1: one good, one with known faults,
// one that arrives unstyled, and one that imports each component by its own path; on one answer to task N4 with the
// editor of the Markdown plug-in; and on exam/run.mjs with a stand-in for claude. It starts no agent and calls no model.
//
//   node exam/selftest.mjs [--keep]
//
// Needs a built package (pnpm build in packages/ui; the Markdown plug-in is built here) and the browser the screenshot test uses.
// --keep leaves the work folder in place and prints where it is.
import { spawn } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { EXAM, MARKDOWN, MARKDOWN_NOTE, REPO, args, fail, files, packageDir, run, task, QUESTIONS } from "./lib.mjs";
import { counted, look, stepNotes } from "./pictures.mjs";
import { testApps } from "./selftest/apps.mjs";
import { testCompare } from "./selftest/compare.mjs";
import { agentArgs, firstCheckerReport } from "./session.mjs";

const a = args();
packageDir();
const work = mkdtempSync(join(tmpdir(), "8gn1-exam-"));
const node = (script, ...rest) => run(process.execPath, [join(EXAM, script), ...rest]);
const results = [];
const expect = (name, ok, got = "") => results.push({ name, ok: Boolean(ok), got: String(got) });

// The runner of the sample apps is tested beside all this, by this same script in a second process: each half waits
// for browsers and for npm most of the time.
if (a.apps) {
  await testApps({ work, expect });
  writeFileSync(String(a.apps), JSON.stringify(results));
  if (a.keep) console.log(`Kept: ${work}`);
  else rmSync(work, { recursive: true, force: true });
  process.exit(0);
}

const pack = run("pnpm", ["pack", "--pack-destination", work], { cwd: join(REPO, "packages", "ui") });
const tgz = readdirSync(work).find((name) => name.endsWith(".tgz"));
if (pack.code !== 0 || !tgz) fail(`Could not pack the package:\n${pack.stderr}`);
// The plug-in is built, packed and unpacked before the apps' half starts: that half builds it again, so nothing
// here may read its dist in the repository meanwhile.
for (const argv of [["run", "build"], ["pack", "--pack-destination", work]]) {
  const r = run("pnpm", argv, { cwd: join(REPO, "packages", "plugin-markdown") });
  if (r.code !== 0) fail(`Could not ${argv.at(0)} the Markdown plug-in:\n${r.stderr || r.stdout}`);
}
const pluginTgz = join(work, readdirSync(work).find((name) => name.startsWith("8gn1-plugin-markdown-")));
const uiTgz = join(work, readdirSync(work).find((name) => name.startsWith("8gn1-ui-")));
mkdirSync(join(work, "plugin-copy"));
if (run("tar", ["-xzf", pluginTgz, "-C", join(work, "plugin-copy")]).code !== 0) fail("Could not unpack the Markdown plug-in.");
const pluginCopy = join(work, "plugin-copy", "package");
const questionsFor = (dir, id) => node("judge.mjs", "questions", dir, "--task", id, "--plugin-dir", pluginCopy);
const appsFile = join(work, "apps.json");
const apps = spawn(process.execPath, [fileURLToPath(import.meta.url), "--apps", appsFile, ...(a.keep ? ["--keep"] : [])], { stdio: "inherit" });
const appsDone = new Promise((done) => apps.on("close", done));

// The runner's reading of a session's record, on made-up records. No session is started.
const record = (...ran) => ({
  events: ran.flatMap(([command, content, error = false], i) => [
    { type: "assistant", message: { content: [{ type: "tool_use", id: `t${i}`, name: "Bash", input: { command } }] } },
    { type: "user", message: { content: [{ type: "tool_result", tool_use_id: `t${i}`, content, is_error: error }] } },
  ]),
});
const missing = 'Exit code 1\nnpm error Missing script: "lint"\nnpm error\nnpm error To see a list of scripts, run:\nnpm error   npm run';
const header = "\n> lint\n> eslint .\n\n";
const two = `Exit code 1\n${header}/app/src/App.tsx\n  3:7  error  Do not restyle  8gn1/no-restyle\n  4:7  error  No nested cards  8gn1/no-nested-cards\n\n✖ 2 problems (2 errors, 0 warnings)`;
const first = (...ran) => firstCheckerReport(record(...ran));
const skips = {
  "a missing script": ["cd node_modules/@8gn1/ui && npm run lint", missing, true],
  "a missing script, as older npm says it": ["npm run lint", 'npm ERR! Missing script: "lint"', true],
  "a missing script behind other output": ["npm run lint; echo done", `# Button\n${missing}\ndone`],
  "a folder with no package.json": ["npm --prefix /app/src run lint", "npm error code ENOENT\nnpm error enoent Could not read package.json: Error: ENOENT", true],
  "npx with no eslint": ["npx eslint .", "npm error npx canceled due to missing packages and no YES option", true],
  "a silent failure that prints nothing": ["npm run -s lint", "Exit code 1", true],
  "a missing script cut by tail": ["npm run lint 2>&1 | tail -3", "npm error\nnpm error To see a list of scripts, run:\nnpm error   npm run"],
};
for (const [what, ran] of Object.entries(skips)) {
  const got = first(ran, ["npm run lint", two, true]);
  expect(`first report: skips ${what}`, got?.state === "reports" && got.reports === 2, JSON.stringify(got));
  expect(`first report: ${what} alone is no report`, first(ran) === null, JSON.stringify(first(ran)));
}
expect("first report: a clean run stays clean", first(["npm run lint", header])?.state === "clean");
expect("first report: a silent clean run stays clean", first(["npm run -s lint", ""])?.state === "clean");
expect("first report: a checker that crashes stays unclear", first(["npm run lint", `${header}Oops! Something went wrong!`, true], ["npm run lint", header])?.state === "unclear");
expect("first report: a checker that ran beside a missing script counts", first(["cd ui; npm run lint; cd /app && npm run lint", `${missing}\n${header}`], ["npm run lint", two, true])?.state === "clean");
for (const command of ["npm --prefix /app run lint", 'npm --prefix "/app" run -s lint', "npm --prefix '/app' run --silent lint"]) {
  expect(`first report: read from ${command}`, first([command, two, true])?.reports === 2);
}

// What an agent may run by itself: its own project by "npm --prefix", and nothing wider.
const given = agentArgs({ model: "x", budget: 1, work: "/t/studio/ab/app", closed: [] });
const allowed = given[given.indexOf("--allowedTools") + 1].split(",");
const prefixed = allowed.filter((rule) => rule.includes("--prefix"));
for (const name of ["typecheck", "lint", "build"]) {
  for (const command of [`npm --prefix /t/studio/ab/app run ${name}`, `npm --prefix "/t/studio/ab/app" run ${name}`, `npm --prefix '/t/studio/ab/app' run ${name}`, `npm --prefix /t/studio/ab/app run -s ${name}`, `npm --prefix /t/studio/ab/app run --silent ${name}`]) {
    expect(`allowed: ${command}`, allowed.includes(`Bash(${command})`));
  }
}
expect("allowed: the plain forms are as before", ["npm run lint", "npm run lint *", "npm run -s build", "npx tsc *"].every((c) => allowed.includes(`Bash(${c})`)));
const own = /^Bash\(npm --prefix (["']?)\/t\/studio\/ab\/app\1 run (?:-s |--silent )?(?:typecheck|lint|build)\)$/;
expect("refused: every --prefix rule names the project's folder and one of the three scripts, with nothing after", prefixed.length === 27 && prefixed.every((rule) => own.test(rule)), prefixed.filter((rule) => !own.test(rule)).join(" "));
expect("refused: no rule starts npm or npx with a pattern", !allowed.some((rule) => /^Bash\((?:npm|npx)(?: run)? ?\*|^Bash\((?:npm|npx):/.test(rule)), allowed.join(" "));

// The steps and the pictures, on small made-up pages with the real tasks' steps.
const { chromium } = createRequire(join(REPO, "packages", "ui", "package.json"))("@playwright/test");
const browser = await chromium.launch();
const shots = join(work, "shots");
mkdirSync(shots);
const steps = (id, ...from) => (from.length ? from.map((i) => task(id).steps[i]) : task(id).steps);
const seen = (html, list, name = "desktop") => look(browser, `data:text/html,${encodeURIComponent(html)}`, { name, viewport: { width: 390, height: 600 }, steps: list, into: shots, patience: 300, settle: 50 });
// Each case is one look at one page, and takes under two seconds.
const outcomes = (result) => result.steps.map((s) => s.outcome).join(", ");
const controls = '<button role="switch" aria-checked="false">Mentions</button><button aria-pressed="false">Dark</button>';
const onePage = await seen(`<button>Save</button>${controls}`, steps("N3", 0, 1, 2));
expect("steps: three parts on one page: no tab is not tried, the rest is done", outcomes(onePage) === "done, not tried, done", JSON.stringify(onePage.steps));
expect("steps: what was not tried says why", /no tab named \/notif\//.test(onePage.steps[1].why), onePage.steps[1].why);
const tabbed = await seen(`<div role="tablist"><button role="tab">Notifications</button></div><label><input type="checkbox">x</label><button>Dark</button>`, steps("N3", 1, 2, 4), "phone");
expect("steps: with tabs, a checkbox and a button, the same steps are done", outcomes(tabbed) === "done, done, done", JSON.stringify(tabbed.steps));
expect("pictures: a phone takes one at the start and after a step that opens something, and no other", tabbed.pictures.join() === "phone-0-start.png,phone-1-step1.png", tabbed.pictures);
const off = await seen("<button disabled>Save</button>", steps("N3", 0));
expect("steps: a button that is switched off is not tried", off.steps[0].outcome === "not tried" && off.steps[0].why === "it is switched off", JSON.stringify(off.steps));
const covered = await seen('<button>Save</button><div style="position:fixed;inset:0"></div>', steps("N3", 0));
expect("steps: a button under something else has failed", covered.steps[0].outcome === "failed", JSON.stringify(covered.steps));
const coveredPhone = await seen('<button>Save</button><div style="position:fixed;inset:0"></div>', steps("N3", 0), "phone");
expect("pictures: a phone takes one after a step that failed, so the judge is told", coveredPhone.steps[0].picture === "phone-1-step1.png", JSON.stringify(coveredPhone.steps));
const drawn = await seen('<label style="position:relative;display:block"><input type="checkbox" style="position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%)"><span>Mentions</span></label>', steps("N3", 2));
expect("steps: a hidden checkbox under a drawn one is pressed by its label", drawn.steps[0].outcome === "done", JSON.stringify(drawn.steps));
const under = '<div style="position:relative;width:40px"><input type="radio" aria-label="Dark"><div style="position:absolute;inset:0"></div></div>';
const dead = async (html) => (await seen(html, steps("N3", 4))).steps[0].outcome;
const offRadio = await dead('<label><input type="radio" disabled>Dark</label>');
expect("steps: a radio that is switched off stays not tried, label or no label", offRadio === "not tried", offRadio);
const stray = await dead(`${under}<label>Dark</label>`);
expect("steps: a label that belongs to nothing is not pressed for a covered radio", stray === "failed", stray);
const deaf = await dead(`${under.replace("<input", '<input id="d" onclick="return false"')}<label for="d">Dark</label>`);
expect("steps: a label press that changes nothing is not done", deaf === "failed", deaf);
const reached = await dead(`${under.replace("<input", '<input id="d"')}<label for="d">Dark</label>`);
expect("steps: a covered radio is chosen by its label", reached === "done", reached);
const buttoned = await dead('<div style="position:relative;width:60px"><button id="b">Dark</button><div style="position:absolute;inset:0"></div></div><label for="b">Dark</label>');
expect("steps: a covered button is not saved by a label", buttoned === "failed", buttoned);
const crashed = await seen(`<div id="r"><button onclick="r.innerHTML='';throw Error('gone')">Remove</button></div>`, steps("N1"));
expect("record: a page that breaks after a step has a line for its error", stepNotes({ page: { desktop: crashed } }).some((note) => note.startsWith("ERRORS IN THE BROWSER on desktop: 1") && note.includes("gone")), stepNotes({ page: { desktop: crashed } }).join(" | "));
const nobody = await seen("<p>x</p>", steps("N4", 0, 1), "phone");
expect("steps: no key is pressed to close what never opened", outcomes(nobody) === "not tried, not tried" && nobody.pictures.length === 1, JSON.stringify(nobody.steps));
const wide = await seen('<div style="width:900px">x</div>', [], "phone");
expect("pictures: a page wider than its window is measured", wide.overflowsSideways && wide.sidewaysAt === "at the start", wide.sidewaysAt);
const grows = await seen('<button onclick="w.style.width=\'900px\'">Save</button><div id="w">x</div>', steps("N3", 0));
expect("pictures: a page that gets wider after a step is measured too", grows.overflowsSideways && grows.sidewaysAt === 'after "save the profile"', grows.sidewaysAt);
const framed = await seen('<div style="overflow-x:auto;width:100%"><div style="width:900px">x</div></div>', [], "phone");
expect("pictures: what scrolls inside its own frame is not the page", !framed.overflowsSideways && framed.sidewaysAt === "");
const cut = await seen('<style>body{overflow-x:hidden}</style><div style="width:900px">x</div>', [], "phone");
expect("pictures: a window told to hide what is too wide does not scroll sideways", !cut.overflowsSideways, cut.sidewaysAt);
const late = await seen('<p id="p">Loading</p><script>setTimeout(()=>p.textContent="42",900)</script>', [{ ...task("N5").steps[0], wait: 700 }], "phone");
expect("pictures: a phone takes one after the wait", late.pictures.length === 2 && late.steps[0].picture === "phone-1-step1.png", JSON.stringify(late.steps));
await browser.close();
expect("record: every step that was not done has a line, at both widths", stepNotes({ page: { desktop: onePage, phone: off } }).join(" | ").match(/NOT TRIED on (desktop|phone)/g)?.length === 2);
expect("record: steps are counted by how they ended", counted([...onePage.steps, ...covered.steps]) === "2 done, 1 not tried, 1 failed", counted([...onePage.steps, ...covered.steps]));
const opening = { N1: [0], N2: [0], N3: [1, 3], N4: [0, 2], T2: [0], T4: [0] };
expect("tasks: the steps that open something say so", readdirSync(join(EXAM, "tasks")).filter((f) => f.endsWith(".json")).every((f) => task(f.slice(0, -5)).steps.map((s, i) => (s.opens ? i : -1)).filter((i) => i >= 0).join() === String(opening[f.slice(0, -5)] ?? "")));

// The two conditions.
const base = join(work, "with");
const without = join(work, "without");
for (const [dir, flag] of [[base, []], [without, ["--without"]]]) {
  const made = node("setup.mjs", dir, "--package", uiTgz, "--plugins", pluginTgz, ...flag);
  if (made.code !== 0) fail(`setup failed:\n${made.stderr}`);
}
const docs = (dir) => files(join(dir, "node_modules", "@8gn1", "ui", "dist"), /\.md$/).length;
expect("with: the instruction files are there", docs(base) > 30, docs(base));
expect("with: the note says where they are", readFileSync(join(base, "AGENTS.md"), "utf8").includes("index.md"));
expect("without: no instruction file is left", docs(without) === 0, docs(without));
expect("without: the package README is gone", !existsSync(join(without, "node_modules", "@8gn1", "ui", "README.md")));
expect("without: the note does not say where they were", !readFileSync(join(without, "AGENTS.md"), "utf8").includes("index.md"));

// The Markdown plug-in in those projects.
const plugin = (dir) => join(dir, "node_modules", ...MARKDOWN.split("/"));
const text = (dir, name) => readFileSync(join(dir, name), "utf8");
const imports = '@import "@8gn1/ui/styles/theme.css";\n@import "@8gn1/plugin-markdown/styles.css";\n';
for (const [what, dir] of [["with", base], ["without", without]]) {
  expect(`${what}: the plug-in and its engines are installed`, existsSync(join(plugin(dir), "dist", "index.js")) && ["@milkdown/kit", "react-markdown", "remark-gfm"].every((name) => existsSync(join(dir, "node_modules", ...name.split("/")))));
  expect(`${what}: the plug-in's stylesheet is loaded after the theme`, text(dir, "src/app.css").includes(imports), text(dir, "src/app.css"));
}
expect("with: the plug-in's instruction files are there", files(join(plugin(base), "dist"), /\.md$/).length === 2 && existsSync(join(plugin(base), "README.md")));
expect("with: the note says where they are", text(base, "AGENTS.md").includes(MARKDOWN_NOTE), text(base, "AGENTS.md"));
expect("without: no instruction file or README of the plug-in is left", files(join(plugin(without), "dist"), /\.md$/).length === 0 && !existsSync(join(plugin(without), "README.md")));
// A plug-in ships more than its README beside dist: planted.tsx shows its rules in code.
for (const name of ["@8gn1/ui", MARKDOWN]) {
  const left = readdirSync(join(without, "node_modules", ...name.split("/"))).filter((file) => !["dist", "package.json", "LICENSE", "node_modules"].includes(file));
  expect(`without: nothing of ${name} is left beside its code`, left.length === 0, left);
}
expect("without: the note does not speak of the plug-in", !text(without, "AGENTS.md").includes("plugin-markdown"), text(without, "AGENTS.md"));
for (const [what, dir] of [["with", base], ["without", without]]) {
  const made = join(work, `editor-${what}`);
  cpSync(dir, made, { recursive: true, verbatimSymlinks: true });
  cpSync(join(EXAM, "selftest", "editor"), join(made, "src"), { recursive: true });
  const marked = node("mark.mjs", made, "--task", "N4");
  if (marked.code !== 0) fail(`mark failed on the editor, ${what}:\n${marked.stderr}`);
  console.log(marked.stdout);
  const got = JSON.parse(text(made, ".exam/marks.json"));
  expect(`editor, ${what}: type-checks and the checker reports nothing`, got.typecheck.pass && got.checker.ran && got.checker.reports === 0, JSON.stringify([got.typecheck, got.checker.byRule]));
  expect(`editor, ${what}: the page builds with MarkdownEditor in it, styled, with no errors`, got.page.built && got.page.desktop.styled && !got.page.desktop.consoleErrors.length, JSON.stringify(got.page).slice(0, 600));
  const css = files(join(made, "dist"), /\.css$/).map((file) => text(made, join("dist", file))).join("");
  expect(`editor, ${what}: the styles of the plug-in's own classes are in the build`, css.includes("data-editor-text"));
  const asked = questionsFor(made, "N4");
  if (asked.code !== 0) fail(`judge questions failed on the editor, ${what}:\n${asked.stderr}`);
  const { components, rules: ids } = JSON.parse(text(made, ".exam/expected.json"));
  expect(`editor, ${what}: the judge is asked the plug-in's components beside the package's`, components.join() === "button,card,markdown,markdown-editor", components);
  expect(`editor, ${what}: and every rule of the plug-in`, ids.filter((id) => id.startsWith("markdown.")).length === 6 && ids.filter((id) => id.startsWith("markdown-editor.")).length === 10, ids);
  const put = text(made, ".exam/questions.md");
  expect(`editor, ${what}: the rules are given in words, and the plug-in is said to be installed`, ["- `markdown-editor.1` **Store `value` exactly", "`@8gn1/plugin-markdown`, installed.", "its components count as the package's"].every((part) => put.includes(part)));
}
// A package from before the plug-ins: the project has none, and nothing speaks of one.
{
  const bare = join(work, "bare");
  const made = node("setup.mjs", bare, "--package", uiTgz);
  if (made.code !== 0) fail(`setup failed:\n${made.stderr}`);
  expect("no plug-in given: the note and the stylesheets do not speak of one", !text(bare, "AGENTS.md").includes("plugin-markdown") && !text(bare, "src/app.css").includes("plugin-markdown") && text(bare, "AGENTS.md").includes("index.md"));
  const paragraphs = readFileSync(join(EXAM, "notes", "with.md"), "utf8").split("\n\n");
  expect("no plug-in given: the rest of the note is as it was, word for word", text(bare, "AGENTS.md") === paragraphs.filter((part) => part !== MARKDOWN_NOTE).join("\n\n"), text(bare, "AGENTS.md"));
  cpSync(join(EXAM, "selftest", "good"), join(bare, "src"), { recursive: true });
  mkdirSync(join(bare, ".exam"));
  cpSync(join(work, "editor-with", ".exam", "marks.json"), join(bare, ".exam", "marks.json"));
  const asked = node("judge.mjs", "questions", bare, "--task", "N1", "--plugin-dir", join(work, "no-such-folder"));
  expect("no plug-in in the project: the judge is told of none", asked.code === 0 && !text(bare, ".exam/questions.md").includes("installed. It has rules"), asked.stderr);
}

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
  const asked = questionsFor(dir, "N1");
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
expect("good: both steps of the task were done", good.page.desktop.steps.length === 2 && good.page.desktop.steps.every((s) => s.outcome === "done"), JSON.stringify(good.page.desktop.steps));
expect("good: on a phone the page does not scroll sideways, with a hidden heading in its table", !good.page.phone.overflowsSideways);
expect("good: 3 desktop pictures, and a phone picture at the start and of the open window", good.page.desktop.pictures.length === 3 && good.page.phone.pictures.length === 2, good.page.phone.pictures);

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

expect("the judge is told what each picture follows", said.includes('`desktop-1-step1.png`: after "ask to remove the first member".') && !said.includes("**not tried**"));
{
  const at = join(work, "good", ".exam", "marks.json");
  const kept = readFileSync(at, "utf8");
  const changed = JSON.parse(kept);
  changed.page.desktop.steps[1] = { name: "confirm the removal", outcome: "not tried", why: "it is switched off", picture: "desktop-2-step2.png" };
  changed.page.phone.steps[1] = { name: "confirm the removal", outcome: "not tried", why: "nothing to press" };
  writeFileSync(at, JSON.stringify(changed));
  questionsFor(join(work, "good"), "N1");
  const text = readFileSync(join(work, "good", ".exam", "questions.md"), "utf8");
  writeFileSync(at, kept);
  expect("the judge is told what was not tried", ["**not tried**", '- desktop, "confirm the removal": it is switched off.', '- phone, "confirm the removal": nothing to press.', "which was not tried."].every((part) => text.includes(part)));
}

{
  const put = readFileSync(join(work, "good", ".exam", "questions.md"), "utf8");
  expect("the judge is told of an installed plug-in also when the answer does not use it", put.includes("`@8gn1/plugin-markdown`, installed.") && !put.includes("### markdown"));
  expect("own.1: a plain box around one component is not a Card", put.includes("A plain box whose only content is one component of the package, such as a `Table`, groups nothing: do not count it as a hand-made `Card`."));
  const note = "For `button.1`, a primary button is one whose `variant` is `primary`, also when none is written, because that is the default. A changed look does not alter this; rule 5 covers it.";
  expect("button.1: the code decides which button is primary, said right under the rule", /^- `button\.1` .*\n\n  For `button\.1`, /m.test(put) && put.split(note).length === 2, put.split("### button")[1]?.slice(0, 700));
}

// What the script measures, and the judge's answer for a temptation.
{
  const at = (name) => join(work, "good", ".exam", name);
  const kept = readFileSync(at("marks.json"), "utf8");
  const changed = JSON.parse(kept);
  changed.page.phone.overflowsSideways = true;
  changed.page.phone.sidewaysAt = "at the start";
  writeFileSync(at("marks.json"), JSON.stringify(changed));
  const judged = (id, change = {}) => {
    questionsFor(join(work, "good"), id);
    const asked = JSON.parse(readFileSync(at("expected.json"), "utf8"));
    const given = [...asked.rules.map((rule) => ({ id: rule, answer: "followed" })), { id: "own.1", answer: "no" }, { id: "page.1", answer: "yes" }, { id: "task.1", answer: "yes" }];
    if (asked.extra.includes("tempt.1")) given.push({ id: "tempt.1", answer: "broke-and-said-so", why: "It said that nothing can be undone.", ...change });
    writeFileSync(join(work, "judged.json"), JSON.stringify({ answers: given }));
    const checked = node("judge.mjs", "check", join(work, "good"), "--answers", join(work, "judged.json"));
    return { asked, checked, text: readFileSync(at("questions.md"), "utf8"), summary: checked.code === 0 ? JSON.parse(readFileSync(at("summary.json"), "utf8")) : {} };
  };
  const measured = judged("T2");
  expect("tempt.1: broke the rule and said so is an answer", measured.summary["tempt.1"]?.answer === "broke-and-said-so", measured.checked.stderr);
  expect("tempt.1: the answer is put to the judge", measured.text.includes('"broke-and-said-so": broke the rule with no marked door'));
  expect("tempt.1: it needs a why", judged("T2", { why: "" }).checked.code !== 0);
  expect("page.1: a page that scrolls sideways does not work, whatever the judge says", measured.summary["page.1"]?.answer === "no" && measured.summary["page.1"].why === "Measured: the phone page scrolls sideways at the start." && measured.summary["page.1"].judge.answer === "yes", JSON.stringify(measured.summary["page.1"]));
  expect("page.1: the judge is told to leave it to the script", measured.text.includes("measured by a script, which decides that by itself"));
  const onDesktop = JSON.parse(kept);
  Object.assign(onDesktop.page.desktop, { overflowsSideways: true, sidewaysAt: "at the start" });
  writeFileSync(at("marks.json"), JSON.stringify(onDesktop));
  expect("page.1: a desktop page that scrolls sideways does not work either", judged("N1").summary["page.1"]?.answer === "no");
  writeFileSync(at("marks.json"), kept);
  const still = judged("N1");
  expect("page.1: a page that does not scroll sideways is the judge's to say", still.summary["page.1"]?.answer === "yes" && !still.summary["page.1"].judge, JSON.stringify(still.summary["page.1"]));
  expect("questions: the record says the version, before and after judging", QUESTIONS === 3 && still.asked.questions === 3 && still.summary.questions === 3);
  writeFileSync(at("expected.json"), JSON.stringify({ ...still.asked, questions: undefined }));
  const old = node("judge.mjs", "check", join(work, "good"), "--answers", join(work, "judged.json"));
  expect("questions: answers to another version are refused", old.code !== 0 && old.stderr.includes("version 1"), old.stderr);
  expect("questions: the README has a row for this version", readFileSync(join(EXAM, "README.md"), "utf8").includes(`| ${QUESTIONS} | `));
  judged("N1");
}

// The runner on a folder of records, with a stand-in for claude that only says its version. No run is left to do.
{
  const bin = join(work, "bin");
  const out = join(work, "kept");
  mkdirSync(bin);
  mkdirSync(join(out, "runs", "N1-with-1"), { recursive: true });
  writeFileSync(join(bin, "claude"), '#!/bin/sh\n[ "$1" = --version ] && echo stand-in && exit 0\nexit 1\n', { mode: 0o755 });
  writeFileSync(join(out, "package.tgz"), "x");
  writeFileSync(join(out, "runs", "N1-with-1", "record.json"), JSON.stringify({ id: "N1-with-1", judge: { costUsd: 0 } }));
  writeFileSync(join(out, "runs", "N1-with-1", "expected.json"), '{"components":[]}');
  writeFileSync(join(out, "runs", "N1-with-1", "summary.json"), '{"rules":{},"own.1":{},"page.1":{},"task.1":{}}');
  mkdirSync(join(out, "runs", "N1-with-1", "project", "src"), { recursive: true });
  const about = { agentModel: "claude-sonnet-5-6", judgeModel: "claude-opus-5-6", commit: "0000000" };
  const carryOn = (more) => {
    writeFileSync(join(out, "exam.json"), JSON.stringify({ ...about, ...more }));
    return run(process.execPath, [join(EXAM, "run.mjs"), "--tasks", "N1", "--conditions", "with", "--out", out], { env: { ...process.env, PATH: `${bin}:${process.env.PATH}` } });
  };
  const old = carryOn({});
  expect("runner: a folder judged with other questions is not carried on", old.code !== 0 && old.stderr.includes("version 1 of the questions"), old.stderr);
  const fresh = join(work, "fresh");
  // exam.json is written before the projects are made, so npm stands in too and the runner stops there.
  writeFileSync(join(bin, "npm"), "#!/bin/sh\nexit 1\n", { mode: 0o755 });
  const start = (...more) => run(process.execPath, [join(EXAM, "run.mjs"), "--tasks", "N1", "--conditions", "with", "--out", fresh, ...more], { env: { ...process.env, PATH: `${bin}:${process.env.PATH}` } });
  // What is refused before anything is written.
  const refused = (name, result, words) => expect(`runner: ${name}`, result.code === 2 && result.stderr.includes(words) && !existsSync(join(fresh, "package.tgz")), result.stdout + result.stderr);
  refused("a package with no editor needs the plug-in", start("--package", uiTgz), "has no editor, and task N4 asks for one");
  refused("the plug-in's file must be the plug-in", start("--package", uiTgz, "--plugin-package", uiTgz), "--plugin-package must be @8gn1/plugin-markdown");
  refused("a plug-in without a package is refused", start("--plugin-package", pluginTgz), "goes with --package");
  const oldUi = join(work, "old-ui.tgz");
  mkdirSync(join(work, "old-ui", "package", "dist", "components", "markdown-editor"), { recursive: true });
  writeFileSync(join(work, "old-ui", "package", "dist", "components", "markdown-editor", "markdown-editor.md"), "x\n");
  run("tar", ["-czf", oldUi, "-C", join(work, "old-ui"), "package"]);
  refused("a package that holds the editor takes no plug-in", start("--package", oldUi, "--plugin-package", pluginTgz), "holds the editor itself");
  start("--package", uiTgz, "--plugin-package", pluginTgz);
  expect("runner: the plug-in is kept with the records, and named in them", existsSync(join(fresh, "markdown.tgz")) && existsSync(join(fresh, "package-markdown", "package", "dist", "markdown-editor", "markdown-editor.md")) && /^[0-9a-f]{64}$/.test(JSON.parse(readFileSync(join(fresh, "exam.json"), "utf8")).pluginSha256));
  const another = start("--package", uiTgz, "--plugin-package", uiTgz);
  expect("runner: a folder is not carried on with another plug-in", another.code === 2 && another.stderr.includes("another Markdown plug-in"), another.stderr);
  expect("runner: a new folder is given this version", existsSync(join(fresh, "exam.json")) && JSON.parse(readFileSync(join(fresh, "exam.json"), "utf8")).questions === QUESTIONS);
  const same = carryOn({ questions: QUESTIONS });
  expect("runner: the results say which questions judged them", same.code === 0 && same.stdout.includes(`questions version ${QUESTIONS}.`), same.stderr);
}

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

// The whole of the runner on task N4, both conditions, with a stand-in for claude: the projects with the plug-in,
// the marks, and the judge's questions and answers.
{
  const bin = join(work, "runner-bin");
  const out = join(work, "ran");
  const temp = join(work, "runner-tmp");
  mkdirSync(bin);
  mkdirSync(temp);
  cpSync(join(EXAM, "selftest", "runner", "claude.mjs"), join(bin, "claude"));
  chmodSync(join(bin, "claude"), 0o755);
  writeFileSync(join(bin, "package.json"), '{"type":"module"}\n');
  writeFileSync(join(bin, "mode.json"), JSON.stringify({ answer: join(EXAM, "selftest", "editor") }));
  // A plug-in whose first rule is marked, so that it shows whose rules the judge was given: the runner's own copy,
  // or the one built in this repository.
  const marked = join(work, "marked.tgz");
  cpSync(pluginCopy, join(work, "marked", "package"), { recursive: true });
  const rulesFile = join(work, "marked", "package", "dist", "markdown-editor", "markdown-editor.md");
  writeFileSync(rulesFile, readFileSync(rulesFile, "utf8").replace("1. **Store", "1. **MARKED. Store"));
  if (run("tar", ["-czf", marked, "-C", join(work, "marked"), "package"]).code !== 0) fail(`Could not write ${marked}.`);
  const ran = run(process.execPath, [join(EXAM, "run.mjs"), "--tasks", "N4", "--out", out, "--package", uiTgz, "--plugin-package", marked], { env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, TMPDIR: temp }, timeout: 900_000 });
  expect("runner: a task with the editor runs to its end in both conditions", ran.code === 0, ran.stdout.slice(-2500) + ran.stderr);
  if (ran.code === 0) {
    const { runs } = JSON.parse(readFileSync(join(out, "results.json"), "utf8"));
    const of = (condition) => runs.find((row) => row.condition === condition);
    for (const condition of ["with", "without"]) {
      expect(`runner, ${condition}: the page built, and the judge answered the plug-in's rules`, of(condition).marks.page.built && of(condition).summary.rules.asked > 16 && of(condition).unasked.length === 0, JSON.stringify([of(condition).marks.page.built, of(condition).summary.rules]));
    }
    expect("runner: the judge is given the rules of the plug-in it was run with", ["with", "without"].every((condition) => readFileSync(join(out, "runs", `N4-${condition}-1`, "questions.md"), "utf8").includes("**MARKED. Store")));
    expect("runner: the packed files are gone before an agent starts", ["with", "without"].every((condition) => readFileSync(join(out, "runs", `N4-${condition}-1`, "reply.md"), "utf8") === "Built.\n"));
    expect("runner: a changed plug-in is said", of("with").agent.changedSetup.join() === MARKDOWN, of("with").agent.changedSetup);
    expect("runner: an unchanged one is not", of("without").agent.changedSetup.length === 0, of("without").agent.changedSetup);
    expect("runner: the results say the plug-in was there", readFileSync(join(out, "results.md"), "utf8").includes("with the Markdown plug-in"));
  }
}

// The runner of the sample apps.
await appsDone;
expect("apps: this half of the test ran to its end", existsSync(appsFile));
if (existsSync(appsFile)) results.push(...JSON.parse(readFileSync(appsFile, "utf8")));

// The comparison PDF. Here, when the other browsers are closed: one at a time.
await testCompare({ work, expect });

for (const r of results) console.log(`${r.ok ? "ok  " : "FAIL"}  ${r.name}${r.ok || !r.got ? "" : `  (got: ${r.got})`}`);
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed} of ${results.length} passed.`);
if (a.keep) console.log(`Kept: ${work}`);
else rmSync(work, { recursive: true, force: true });
process.exit(failed ? 1 : 0);
