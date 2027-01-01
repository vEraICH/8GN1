// node --test research/overlays/ios/parts.test.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { asked, asks, jobs, NAMES, TESTS, unsorted, withLine } from "./parts.mjs";

const swift = readFileSync(new URL("./PhoneCheck.swift", import.meta.url), "utf8");
const all = TESTS.map((t) => t[1]).sort();
const testsOf = (job) => job.tests.split(" ");

test("each test of PhoneCheck.swift stands in exactly one half", () => {
  assert.deepEqual(unsorted(swift), []);
  const halves = jobs(asks([]));
  assert.deepEqual(halves.map((j) => j.id), ["18.2-half-1", "18.2-half-2"]);
  assert.deepEqual(halves.flatMap(testsOf).sort(), all);
});
test("a new test that nobody sorted is named, and so is one that is gone", () => {
  assert.deepEqual(unsorted(`${swift}\n  func testNewPiece() {\n`), ["testNewPiece is in no half"]);
  assert.deepEqual(unsorted(swift.replace("func testMenu()", "func menuAsked()")), ["testMenu is not in PhoneCheck.swift"]);
});
test("iOS 17.0 is asked only when it is asked for", () => {
  assert.ok(jobs(asked("words")).every((j) => j.ios === "18.2"));
  assert.deepEqual(jobs(asked("iOS check asks: 17.0")).map((j) => j.id), ["18.2-half-1", "18.2-half-2", "17.0-half-1", "17.0-half-2"]);
  assert.deepEqual(jobs(asked("iOS check asks: press, 17.0")).map((j) => [j.id, j.phone]), [["18.2-parts", "iPhone 16"], ["17.0-parts", "iPhone 15"]]);
});
test("two parts are one job with their tests and no others, and a part can be two tests", () => {
  assert.deepEqual(jobs(asked("A text.\r\niOS check asks: slash press\r\n")).map((j) => j.tests), ["testZc_oneThing testZe_slash"]);
  assert.equal(jobs(asks(["popover"]))[0].tests, "testPackage testTrial");
  assert.ok(NAMES.includes("press") && NAMES.includes("slash"));
});
test("a name that does not exist, an empty line and two lines are refused", () => {
  assert.throws(() => asked("iOS check asks: press slsh"), /no part named "slsh"/);
  assert.throws(() => asked("ios CHECK asks:"), /names nothing/);
  assert.throws(() => asked("iOS check asks: press\niOS check asks: slash"), /more than one/);
  // Words from a text are shown with plain signs only.
  assert.throws(() => asks(["$(id)%0A::error::"]), (e) => !/[$(%]|::/.test(e.message.split(".")[0]));
});
test("only a line of its own is read, and it is written and taken away without harm to the rest", () => {
  assert.deepEqual(asked("Write `iOS check asks: press` to ask.\n  iOS check asks: slash"), asks([]));
  assert.equal(withLine("A\r\nB\r\niOS check asks: menu\r\nC", ["press"]), "A\r\nB\r\nC\n\niOS check asks: press");
  assert.equal(withLine("A\n", []), "A\n");
  assert.deepEqual(asked(withLine(null, ["press", "17.0"])), asks(["press", "17.0"]));
});

test("a new test is seen whatever stands before its `func`, and a comment is none", () => {
  for (const line of ["@MainActor func testNew() {", "@objc func testNew() async throws {", "public  func  testNew () {"]) {
    assert.deepEqual(unsorted(`${swift}\n  ${line}\n`), ["testNew is in no half"], line);
  }
  assert.deepEqual(unsorted(`${swift}\n  // func testOld() {\n  func testing(_ a: Int) {\n`), []);
});
test("the README names each part, and no other", () => {
  const readme = readFileSync(new URL("./README.md", import.meta.url), "utf8");
  const said = readme.match(/^\*\*Parts\.\*\* (.*?)\. \[/m)[1];
  assert.deepEqual([...said.matchAll(/`([^`]+)`/g)].map((m) => m[1]).sort(), [...NAMES].sort());
});

/** The script as the workflow runs it. */
function plan(env, script = fileURLToPath(new URL("./parts.mjs", import.meta.url))) {
  const output = join(mkdtempSync(join(tmpdir(), "plan-")), "out");
  let code = 0, said;
  try {
    said = execFileSync(process.execPath, [script], { encoding: "utf8", env: { GITHUB_OUTPUT: output, ...env } });
  } catch (e) {
    [code, said] = [e.status, e.stdout];
  }
  const out = code ? {} : Object.fromEntries(readFileSync(output, "utf8").trim().split("\n").map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
  return { code, said, out };
}
test("the first job gives the others, and says first what kind of run it is", () => {
  const some = plan({ BODY: "iOS check asks: press slash" });
  assert.match(some.said, /^SOME PARTS ONLY \(press, slash\)\. This run is never a pass\. iOS 18\.2\. iOS 17\.0 is not asked\./);
  assert.equal(some.out.parts, "press slash");
  assert.equal(JSON.parse(some.out.jobs).length, 1);
  const full = plan({ BODY: "Words.", ASKS: "" });
  assert.deepEqual([full.out.parts, full.out.old, JSON.parse(full.out.jobs).length], ["", "false", 2]);
  // By hand, the typed words count.
  assert.equal(plan({ ASKS: "17.0" }).out.old, "true");
});
test("the first job fails on a wrong name, and gives no job", () => {
  const it = plan({ BODY: "iOS check asks: all" });
  assert.equal(it.code, 1);
  assert.match(it.said, /^::error title=Nothing was asked::There is no part named "all"/);
});
test("the first job gives no job while a test stands in no half", () => {
  const dir = mkdtempSync(join(tmpdir(), "parts-")), script = join(dir, "parts.mjs");
  copyFileSync(new URL("./parts.mjs", import.meta.url), script);
  writeFileSync(join(dir, "PhoneCheck.swift"), swift);
  assert.equal(plan({}, script).code, 0);
  writeFileSync(join(dir, "PhoneCheck.swift"), `${swift}\n  @MainActor func testNew() {\n`);
  const it = plan({}, script);
  assert.equal(it.code, 1);
  assert.match(it.said, /testNew is in no half/);
});
test("the scripts know whether they were started: also through a link, and with a word that is no file", () => {
  const dir = mkdtempSync(join(tmpdir(), "parts-")), here = fileURLToPath(new URL(".", import.meta.url));
  symlinkSync(here, join(dir, "link"));
  assert.match(plan({ BODY: "iOS check asks: press" }, join(dir, "link", "parts.mjs")).said, /^SOME PARTS ONLY \(press\)/);
  const files = ["parts", "report", "start"].map((n) => `await import(${JSON.stringify(new URL(`./${n}.mjs`, import.meta.url).href)});`).join(" ");
  assert.equal(execFileSync(process.execPath, ["--input-type=module", "-e", `${files} console.log("only imported")`, "a-word"], { encoding: "utf8" }), "only imported\n");
});

// The check serves its pages from the packages' sources, and builds none of them first. A plug-in that imports a name the
// page build does not know stops the whole run, on GitHub's Mac, after twenty minutes. This says it here.
test("the page build knows every name of ours that a plug-in imports", () => {
  const run = readFileSync(new URL("../run.mjs", import.meta.url), "utf8");
  const known = [...run.matchAll(/find: \/\^(.+?)\$\/, replacement/g)].map((m) => m[1].replaceAll("\\/", "/"));
  const packages = new URL("../../../packages/", import.meta.url);
  const wanted = new Set();
  for (const plugin of readdirSync(packages).filter((n) => n.startsWith("plugin-"))) {
    const src = new URL(`${plugin}/src/`, packages);
    for (const file of readdirSync(src, { recursive: true }).filter((n) => /\.tsx?$/.test(n) && !/\.(test|samples)\./.test(n))) {
      for (const [, name] of readFileSync(new URL(file, src), "utf8").matchAll(/^(?:import|export)\b(?! type\b)[^;]*?from "(@8gn1\/[^"]+)"/gm)) wanted.add(name);
    }
  }
  assert.ok(wanted.has("@8gn1/ui/plugin"), "the search finds what the plug-ins import");
  assert.deepEqual([...wanted].filter((name) => !known.includes(name)), []);
});
