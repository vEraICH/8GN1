// The script that reads what the browser tests wrote and tells it (#679).
// Run: node --test scripts/browser-results.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { markdown, summarize } from "./browser-results.mjs";

const script = fileURLToPath(new URL("browser-results.mjs", import.meta.url));

/** A report as Playwright writes it, with one test for each given name and outcome. */
const report = (tests, errors = []) => ({
  errors,
  suites: [
    {
      title: "a.spec.ts",
      specs: [],
      suites: [
        {
          title: "a group",
          line: 3,
          specs: tests.map(([title, status, message], i) => ({
            title,
            file: "a.spec.ts",
            line: 10 + i,
            tests: [{ projectName: "phone", status, results: [message ? { error: { message }, errors: [{ message }] } : {}] }],
          })),
        },
      ],
    },
  ],
});
const passes = ["opens", "expected"];
const fails = ["closes", "unexpected", "expected false to be true"];
const ask = (data, more) => summarize(data, { part: "WebKit", information: true, status: 0, ...more });

test("with no failure the part passes", () => {
  const result = ask(report([passes]));
  assert.equal(result.ok, true);
  assert.equal(result.first, "**WebKit: no test failed.** 1 passed, 0 failed, 0 flaky, 0 skipped.");
});

test("as information a failure is told in the first line with its name, and the part passes", () => {
  const result = ask(report([passes, fails]), { status: 1 });
  assert.equal(result.ok, true);
  assert.equal(result.failed, 1);
  assert.match(markdown(result).split("\n")[0], /WebKit: 1 test failed/);
  assert.match(markdown(result), /- \[phone\] a\.spec\.ts:11 › a group › closes\n/);
});

test("otherwise a failure fails the part", () => {
  const result = ask(report([passes, fails, fails]), { information: false, status: 1 });
  assert.equal(result.ok, false);
  assert.match(result.first, /2 tests failed/);
  assert.equal(result.lines.length, 2);
});

test("a flaky test and a skipped one are not told as failures", () => {
  const result = ask(report([passes, ["waits", "flaky", "once"], ["left out", "skipped"]]), { information: false });
  assert.equal(result.ok, true);
  assert.equal(result.failed, 0);
  assert.match(result.first, /1 passed, 0 failed, 1 flaky, 1 skipped/);
});

test("no test found, or every one skipped, fails the part", () => {
  for (const tests of [[], [["left out", "skipped"]]]) {
    const result = ask(report(tests));
    assert.equal(result.ok, false);
    assert.match(result.first, /No test was found/);
  }
  const none = ask({ suites: [], errors: [{ message: "Error: No tests found" }] }, { status: 1 });
  assert.equal(none.ok, false);
  assert.match(none.first, /No test was found/);
  assert.match(markdown(none), /No tests found/);
});

test("not one test that passes fails the part", () => {
  assert.equal(ask(report([fails]), { status: 1 }).ok, false);
});

test("a browser that does not start is no failure of a test", () => {
  const result = ask(report([passes, ["closes", "unexpected", "Error: browserType.launch: Executable doesn't exist"]]), { status: 1 });
  assert.equal(result.ok, false);
  assert.match(result.first, /The browser did not start/);
  // The workflow says "the pictures differ" by this count.
  assert.equal(result.failed, 0);
});

test("a run that is out of time says so", () => {
  const result = ask(report([passes], [{ message: "\u001b[31mTimed out waiting 1500s for the test suite to run\u001b[39m" }]), { status: 1 });
  assert.equal(result.ok, false);
  assert.match(result.first, /ran out of time/);
});

test("an error outside the tests, or an exit code that no failure explains, fails the part", () => {
  assert.equal(ask(report([passes], [{ message: "Error: Process from config.webServer was not able to start." }]), { status: 1 }).ok, false);
  assert.equal(ask(report([passes]), { status: 1 }).ok, false);
});

test("an exit code that does not fit the report fails the part, also as information", () => {
  // Stopped in the middle (130, 137), or a report of another run (0).
  for (const status of [0, 130, 137]) {
    const result = ask(report([passes, fails, ["later", "skipped"]]), { status });
    assert.equal(result.ok, false, String(status));
    assert.equal(result.failed, 0);
    assert.match(result.first, /does not fit the report/);
  }
});

test("a server that is gone in the middle is no failure of a test, in the words of each engine", () => {
  for (const words of [
    "Error: page.goto: net::ERR_CONNECTION_REFUSED at http://localhost:4173/",
    "Error: page.goto: NS_ERROR_CONNECTION_REFUSED",
    "Error: page.goto: Could not connect to localhost: Connection refused",
  ]) {
    const result = ask(report([passes, ["opens", "unexpected", words]]), { status: 1 });
    assert.equal(result.ok, false, words);
    assert.match(result.first, /server of the test pages did not answer/);
  }
});

test("a file that cannot be loaded is not told as no test found", () => {
  const result = ask({ suites: [], errors: [{ message: "SyntaxError: a.spec.ts" }] }, { status: 1 });
  assert.equal(result.ok, false);
  assert.match(result.first, /outside the tests/);
});

test("a result that is missing or broken fails the part and never says that no test failed", () => {
  for (const data of [null, {}, { suites: "no" }]) {
    const result = ask(data);
    assert.equal(result.ok, false);
    assert.doesNotMatch(result.first, /0 failed|no test failed/);
  }
});

test("a name in the form of a GitHub command is told and not obeyed", () => {
  const folder = mkdtempSync(join(tmpdir(), "8gn1-results-"));
  try {
    const file = join(folder, "report.json");
    const name = "x\n::error::made up\r\n##[error]too %0A ~~~~ `\u001b[31m";
    writeFileSync(file, JSON.stringify(report([passes, [name, "unexpected", "no"]])));
    const env = { ...process.env, GITHUB_ACTIONS: "true", GITHUB_STEP_SUMMARY: join(folder, "summary.md"), GITHUB_OUTPUT: join(folder, "output") };
    const done = spawnSync(process.execPath, [script, file, "--part", "Firefox", "--status", "1", "--information"], { env, encoding: "utf8" });
    assert.equal(done.status, 0);
    const commands = done.stdout.split(/\r\n|\r|\n/).filter((line) => line.trimStart().startsWith("::"));
    assert.equal(commands.length, 1);
    assert.match(commands[0], /^::warning::Firefox: 1 test failed.* Failed: \[phone\] a\.spec\.ts:11 › a group › x : :error: :made up .*%250A/);
    assert.doesNotMatch(done.stdout, /##\[/);
    const summary = readFileSync(env.GITHUB_STEP_SUMMARY, "utf8").trimEnd().split("\n");
    assert.equal(summary.at(-1), "~~~~~", "the fence is longer than any run in a name");
    assert.equal(summary.filter((line) => line === "~~~~~").length, 2);
    assert.equal(readFileSync(env.GITHUB_OUTPUT, "utf8"), "failed=1\n");
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test("run by itself without --information, a failure ends with 1 and is told as an error, with the first five names", () => {
  const folder = mkdtempSync(join(tmpdir(), "8gn1-results-"));
  try {
    const file = join(folder, "report.json");
    writeFileSync(file, JSON.stringify(report([passes, ...Array.from({ length: 7 }, (_, i) => [`closes ${i + 1}`, "unexpected", "no"])])));
    const done = spawnSync(process.execPath, [script, file, "--part", "Chromium", "--status", "1"], { encoding: "utf8", env: { GITHUB_ACTIONS: "true" } });
    assert.equal(done.status, 1);
    assert.match(done.stdout, /^::error::Chromium: 7 tests failed.*closes 1; .*closes 5; and 2 more$/m);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test("run by itself, a missing file and a half-written one fail", () => {
  const folder = mkdtempSync(join(tmpdir(), "8gn1-results-"));
  try {
    writeFileSync(join(folder, "half.json"), '{"suites": [');
    for (const name of ["half.json", "gone.json"]) {
      const done = spawnSync(process.execPath, [script, join(folder, name), "--part", "Chromium", "--status", "0"], { encoding: "utf8", env: {} });
      assert.equal(done.status, 1, name);
      assert.match(done.stdout, /no result to read/);
    }
    assert.equal(spawnSync(process.execPath, [script], { env: {} }).status, 2);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});
