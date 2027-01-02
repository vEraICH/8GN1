// node --test research/overlays/ios/report.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { asks, jobs, TESTS } from "./parts.mjs";
import { again, around, job, KNOWN, knownLine, summary, unasked, whole } from "./report.mjs";

const halves = jobs(asks([])).map((j) => j.tests.split(" "));
/** A diary as server.mjs writes it: each test begins, answers and ends. `answers` replaces what one test says. */
function diary(tests, answers = {}) {
  let time = 0;
  const line = (text) => `${(++time).toFixed(2).padStart(7)}  ${text}`;
  return tests.flatMap((t) => {
    const [name, , , must] = TESTS.find((x) => x[1] === t);
    const usual = [...(must.length ? must : [name]).map((w) => `good ${w}, fine`), ...KNOWN.filter((k) => k.test === t).map((k) => `good ${k.question}, fine`)];
    const said = answers[t] ?? (name === "known" ? ["known it did not come 0 times of 10"] : usual);
    return [`part begins -[Tests.PhoneCheck ${t}]`, ...said, `part ends -[Tests.PhoneCheck ${t}]`].map((s) => line(`## ${s}`));
  }).join("\n");
}
const end = (over = {}) => job({ story: diary(halves[0]), pressed: "success", why: "", ios: "18.2", scope: "half 1 of 2", tests: halves[0], ...over });
const some = { scope: "some parts, no pass", tests: ["testZc_oneThing", "testZe_slash"] };

test("a good half is good, and says that it is no pass by itself", () => {
  for (const [i, tests] of halves.entries()) {
    const it = end({ story: diary(tests), scope: `half ${i + 1} of 2`, tests });
    assert.deepEqual([it.ok, it.title], [true, `HALF ${i + 1} OF 2 IS GOOD`]);
    assert.match(it.text, /no pass by itself/);
    assert.match(it.annotation, /^::notice title=HALF/);
    assert.doesNotMatch(it.annotation, /PASSED/);
  }
});
test("some parts are red when every answer is good, and say first that only some were asked", () => {
  const it = end({ ...some, story: diary(some.tests) });
  assert.deepEqual([it.ok, it.title], [false, "SOME PARTS ARE GOOD, AND THIS IS NO PASS"]);
  assert.match(it.text, /^Only some parts were asked\./);
  assert.match(it.annotation, /^::error /);
  assert.doesNotMatch(it.annotation, /PASSED/);
  assert.equal(end({ ...some, story: "" }).title, "SOME PARTS: THE START FAILED");
});
test("a wrong answer names the parts, also in some parts", () => {
  const story = diary(halves[0], { testMenu: ["good menu", "WRONG menu: it stays"], testHover: ["good card", "WRONG hint: it opens", "good hint"] });
  assert.equal(end({ story, pressed: "failure" }).title, "THE TOOLTIP AND THE MENU FAILED");
  assert.equal(end({ ...some, story: diary(some.tests, { testZe_slash: ["WRONG editor, slash: no"] }) }).title, "SOME PARTS: THE MARKDOWN EDITOR FAILED");
});
test("a part that asked nothing is not good, and is named", () => {
  for (const said of [[], ["seen it, the date was not asked"]]) {
    const it = end({ ...some, story: diary(some.tests, { testZe_slash: said }) });
    assert.equal(it.title, "SOME PARTS: NOT CLEAR");
    assert.match(it.text, /No answer came from: slash\./);
  }
  // A test that never began, and one of two that the hover card and the tooltip need.
  assert.deepEqual(unasked(diary(halves[0].filter((t) => t !== "testMenu")), halves[0]), ["testMenu"]);
  const half = end({ story: diary(halves[0], { testHover: ["good card"] }) });
  assert.deepEqual([half.ok, half.title], [false, "NOT CLEAR"]);
  assert.deepEqual(unasked(diary(["testZz_known"], { testZz_known: [] }), ["testZz_known"]), ["testZz_known"]);
  // It ran out of time before its first round.
  assert.deepEqual(unasked(diary(["testZz_known"], { testZz_known: ["known #564, it was still there 0 times of 0"] }), ["testZz_known"]), ["testZz_known"]);
  assert.equal(end({ story: diary(halves[0]), tests: [] }).ok, false);
});
test("a part that did not finish is named beside a wrong answer too", () => {
  // From a real run: the slash was wrong, and the counting stopped after its first rounds.
  const story = diary(halves[1], { testZe_slash: ["WRONG editor, slash: no"], testZz_known: ["seen known, dialog round 1: the letter arrived"] });
  const it = end({ story, pressed: "failure", scope: "half 2 of 2", tests: halves[1] });
  assert.equal(it.title, "THE MARKDOWN EDITOR FAILED");
  assert.match(it.text, /No answer came from: known\./);
});
test("an answer counts only for the test it stands in", () => {
  // The words of the toast are said by another test: the toast's own test asked nothing.
  const story = diary(halves[0], { testToast: [], testTop: ["good top", "good toast, over the top"] });
  assert.deepEqual(unasked(story, halves[0]), ["testToast"]);
  // And words after the end of a test are nobody's.
  assert.deepEqual(unasked(`${diary(["testToast"], { testToast: [] })}\n   9.00  ## good toast, late`, ["testToast"]), ["testToast"]);
});
test("a chart or a lack of time names no part, and the half is not clear", () => {
  for (const line of ["WRONG chart, right to left: no", "WRONG time, dialog: not asked, the run has no time left", "WRONG control, a bare box"]) {
    assert.equal(end({ story: diary(halves[0], { testZf_charts: ["good chart", line] }), pressed: "failure" }).title, "NOT CLEAR");
  }
});
test("a stopped pressing is not clear, and a start that failed says why", () => {
  assert.equal(end({ pressed: "failure" }).title, "NOT CLEAR");
  assert.equal(end({ pressed: "skipped" }).ok, false);
  // Lines that only say where a test begins are no question.
  const it = end({ story: "   1.00  ## part begins -[Tests.PhoneCheck testDialog]", pressed: "failure" });
  assert.equal(it.title, "THE START FAILED");
  assert.match(it.text, /Apple's test tool stopped before its first question/);
  assert.match(end({ story: "", pressed: "skipped", why: "Apple did not give iOS 18.2.\n" }).text, /Apple did not give iOS 18\.2\.$/);
  assert.match(end({ story: "", pressed: "skipped" }).text, /red cross/);
});
test("the whole run passes only when it is the full one and every job is good", () => {
  const full = { plan: "success", press: "success", parts: "", old: false };
  assert.deepEqual([whole(full).ok, whole(full).title], [true, "PASSED on iOS 18.2"]);
  assert.match(whole(full).text, /iOS 17\.0 was not asked, and the last run before `main` asks it too/);
  assert.match(whole({ ...full, old: true }).text, /both versions.*#353/);
  // One half red, stopped, or never started.
  for (const press of ["failure", "cancelled", "skipped", ""]) {
    assert.deepEqual([whole({ ...full, press }).ok, whole({ ...full, press }).title], [false, "NOT PASSED"]);
  }
  for (const press of ["success", "failure"]) {
    const it = whole({ ...full, press, parts: "press slash" });
    assert.deepEqual([it.ok, it.title], [false, "SOME PARTS ONLY, NEVER A PASS"]);
    assert.match(it.annotation, /^::error .*press, slash/);
    assert.doesNotMatch(it.annotation, /PASSED/);
  }
  assert.deepEqual([whole({ ...full, plan: "failure", press: "skipped" }).ok, whole({ ...full, plan: "cancelled" }).title], [false, "NOTHING WAS ASKED"]);
});
test("a page asked again is a warning for ours and a notice for the bare box", () => {
  assert.equal(again(diary(halves[0]), "18.2"), null);
  assert.match(again("  1.00  ## again editor: lost\n  2.00  ## again bare-text: lost", "18.2").annotation, /^::warning .*editor asked again: 1\. Of the bare text box: 1\./);
  assert.match(again("  1.00  ## again bare-text: lost", "18.2").annotation, /^::notice .*bare text box asked again: 1\./);
});
test("the summary has every answer and the time of each part, and the diary shows what stood around a wrong line", () => {
  const story = `${diary(["testZe_slash"], { testZe_slash: ["good editor", "WRONG editor, slash: no"] })}\n  9.00     kg2kxq 4 100 state {"s":1}`;
  const text = summary({ story, ios: "18.2", phone: "iPhone 16", scope: "half 2 of 2", title: "T", text: "X", logs: "a\nPhoneCheck.swift:30: error: x", second: null });
  assert.match(text, /^## iOS 18\.2, iPhone 16, half 2 of 2: T\nX\n```\ngood editor\nWRONG editor, slash: no\nPhoneCheck\.swift:30: error: x\n```\nSeconds for each part: slash 3\.\n$/);
  assert.match(around(story), /^::group::The diary around: WRONG editor, slash: no\n/);
  assert.doesNotMatch(around(story), /state/);
});
/** The script as the workflow runs it: its words go to the log and to the summary, and its end is the job's colour. */
function script(what, env) {
  const sum = join(env.OUT, "summary");
  const it = spawnSync(process.execPath, [fileURLToPath(new URL("./report.mjs", import.meta.url)), what], { encoding: "utf8", env: { GITHUB_STEP_SUMMARY: sum, ...env } });
  return { code: it.status, said: it.stdout, sum: readFileSync(sum, "utf8") };
}
test("the job ends with 0 only for a good half", () => {
  const out = mkdtempSync(join(tmpdir(), "job-"));
  writeFileSync(join(out, "story.txt"), diary(halves[1]));
  writeFileSync(join(out, "xcodebuild-1.txt"), "** TEST EXECUTE SUCCEEDED **\n");
  const env = { OUT: out, IOS: "18.2", PHONE: "iPhone 16", SCOPE: "half 2 of 2", PRESSED: "success", TESTS: halves[1].join(" ") };
  const good = script("job", env);
  assert.equal(good.code, 0, good.said);
  assert.match(good.said, /^::notice title=HALF 2 OF 2 IS GOOD on iOS 18\.2::/);
  assert.match(good.sum, /TEST EXECUTE SUCCEEDED/);
  assert.equal(script("job", { ...env, SCOPE: "some parts, no pass" }).code, 1);
  assert.equal(script("job", { ...env, PRESSED: "failure" }).code, 1);
});
test("the whole ends with 0 only for a full run that passed", () => {
  const env = { OUT: mkdtempSync(join(tmpdir(), "whole-")), PLAN: "success", PRESS: "success", PARTS: "", OLD: "false" };
  const good = script("whole", env);
  assert.equal(good.code, 0);
  assert.match(good.said, /iOS 17\.0 was not asked/);
  assert.match(script("whole", { ...env, OLD: "true" }).sum, /PASSED on iOS 18\.2 and 17\.0/);
  assert.equal(script("whole", { ...env, PRESS: "failure" }).code, 1);
  assert.equal(script("whole", { ...env, PARTS: "press" }).code, 1);
});

/** Both halves of the full run, with these answers in place of the usual ones. */
const full = (answers = {}, pressed = "success") => halves.map((tests, i) => end({ story: diary(tests, answers), pressed, tests, scope: `half ${i + 1} of 2` }));
const [buttons, date, slash] = KNOWN;
const allKnown = { [buttons.test]: [knownLine(buttons)], [date.test]: [knownLine(date)], [slash.test]: [knownLine(slash)] };

test("the known answers here are the ones in PhoneCheck.swift, word for word", () => {
  const swift = readFileSync(new URL("./PhoneCheck.swift", import.meta.url), "utf8");
  const list = (name) => [...swift.match(new RegExp(`static let ${name}: \\[String: Int\\] = \\[\\n([\\s\\S]*?)\\n  \\]`))[1].matchAll(/"(.*)": (\d+),/g)].map((m) => [m[1], Number(m[2])]);
  assert.deepEqual(list("known"), KNOWN.map((k) => [`${k.question}${k.rest}`, k.issue]));
  assert.deepEqual(list("follows"), KNOWN.flatMap((k) => (k.follows ?? []).map((s) => [s, k.issue])));
  assert.deepEqual(KNOWN.map((k) => k.issue), [671, 673, 800]);
});
test("with exactly the three known wrong answers both halves are good, and the three are named", () => {
  const ends = full(allKnown);
  assert.deepEqual(ends.map((e) => e.ok), [true, true]);
  assert.match(ends[0].text, /but for the known ones: #671\./);
  assert.match(ends[1].text, /but for the known ones: #673, #800\./);
  const all = whole({ plan: "success", press: "success", parts: "", old: false });
  assert.match(all.text, /#671, #673, #800/);
});
test("a fourth wrong answer beside the known ones is red", () => {
  for (const line of ["WRONG menu: it stays", "WRONG touch, plus and minus: no", "WRONG package, one press, a date: Filters did not open again"]) {
    const ends = full({ ...allKnown, testMenu: ["good menu", line] });
    assert.equal(ends.every((e) => e.ok), false, line);
  }
});
test("a known answer in another test, with other words or a second time is red", () => {
  const other = [
    { testMenu: ["good menu", knownLine(buttons)] },
    { [buttons.test]: [knownLine(buttons).replace("3 of them", "2 of them")] },
    { [date.test]: [knownLine(date).replace("gone", "STILL there")] },
    { [slash.test]: [`WRONG ${slash.question}${slash.rest}`] },
    { [slash.test]: [knownLine(slash).replace("#800", "#801")] },
    { [slash.test]: [knownLine(slash), knownLine(slash)] },
  ];
  for (const answers of other) assert.equal(full({ ...allKnown, ...answers }).every((e) => e.ok), false, JSON.stringify(answers));
});
test("a known one that comes back right is said, and the run stays green", () => {
  const ends = full({ ...allKnown, [slash.test]: [`good ${slash.question} with a capital, and after a plain Enter with one`] });
  assert.deepEqual(ends.map((e) => e.ok), [true, true]);
  assert.match(ends[1].text, /Came back right, though it is listed as known: #800\./);
  assert.doesNotMatch(ends[0].text, /Came back right/);
});
test("a known question that was not asked is red, and is named", () => {
  for (const k of KNOWN) {
    const ends = full({ ...allKnown, [k.test]: ["good other", "seen it was not asked"] });
    const red = ends.filter((e) => !e.ok);
    assert.equal(red.length, 1);
    assert.match(red[0].text, new RegExp(`A known question was not asked: #${k.issue}\\.`));
  }
});

const wheels = date.follows.map((s) => `WRONG ${s} (known: #673)`);
const onDate = (said, over = {}) => full({ ...allKnown, [date.test]: said, ...over });

test("the wheel lines after the first line of #673 are the same fault, and it is named once", () => {
  const ends = onDate([knownLine(date), ...wheels]);
  assert.deepEqual(ends.map((e) => e.ok), [true, true]);
  assert.equal(ends[1].text.match(/#673/g).length, 1);
});
test("a wheel line is red without the first line of #673 before it", () => {
  // The first line came back right; the wheel line came first; a wheel line came twice.
  for (const said of [[`good ${date.question} fine`, wheels[0]], [wheels[0], knownLine(date)], [knownLine(date), wheels[0], wheels[0]]]) {
    assert.equal(onDate(said).every((e) => e.ok), false, said.join(" / "));
  }
  // In another test they are nobody's.
  assert.equal(onDate([knownLine(date)], { testMenu: ["good menu", wheels[0]] }).every((e) => e.ok), false);
});
test("a wheel that did not come, or other words, stay red beside #673", () => {
  for (const line of [wheels[0].replace("it came", "it did NOT come"), wheels[1].replace("leaves nothing", "leaves Filters"), "WRONG package, one press, a date: Filters did not open again"]) {
    assert.equal(onDate([knownLine(date), line]).every((e) => e.ok), false, line);
  }
});
