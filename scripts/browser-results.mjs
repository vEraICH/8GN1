// Reads what a run of the browser tests wrote (Playwright's JSON report), tells it in the run's summary, and says by its
// exit code whether the part has failed. For .github/workflows/check.yml.
//
//   node scripts/browser-results.mjs <report.json> --part "<name>" --status <Playwright's exit code> [--information]
//
// With --information a test that fails is told and does not fail the part. Everything else still does: no report, a
// report that cannot be read, no test that ran, not one that passed, a browser that does not start, a server that is
// gone, no time left, an error outside the tests, and an exit code that does not fit the report.
//
// The names of tests are text from files of the pull request, and GitHub obeys a printed line that has the form of a
// command. So a name is made one line that holds no such form, and it is never at the start of a line.
import { appendFileSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Text from the report, as one line that GitHub does not take for a command. */
export function oneLine(text) {
  return String(text)
    .replace(/\u001b\[[0-9;]*m/g, "")
    .replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ")
    .replace(/::/g, ": :")
    .replace(/##\[/g, "## [")
    .trim();
}

/** Every test of a report, one for each project it ran in. */
function testsOf(suite, titles = []) {
  const own = (suite.specs ?? []).flatMap((spec) =>
    spec.tests.map((one) => ({
      name: `[${one.projectName}] ${spec.file}:${spec.line} › ${[...titles, spec.title].join(" › ")}`,
      status: one.status,
      errors: one.results.flatMap((result) => [result.error, ...(result.errors ?? [])]).map((error) => error?.message ?? ""),
    })),
  );
  // The outermost suite is the file, whose name is said already.
  return [...own, ...(suite.suites ?? []).flatMap((inner) => testsOf(inner, inner.line ? [...titles, inner.title] : titles))];
}

/** `report` is the parsed report, or null when there is none that can be read. */
export function summarize(report, { part, information = false, status = 0 }) {
  const stop = (first, lines = []) => ({ ok: false, broken: true, failed: 0, first: `**${part}: this part failed.** ${first}`, lines });
  if (!report || !Array.isArray(report.suites)) {
    return stop(`There is no result to read, so nothing is known about the tests. Playwright ended with code ${oneLine(status)}.`);
  }
  const tests = report.suites.flatMap((suite) => testsOf(suite));
  const count = (kind) => tests.filter((one) => one.status === kind).length;
  const failures = tests.filter((one) => one.status === "unexpected");
  const names = failures.map((one) => one.name);
  const errors = (report.errors ?? []).map((error) => error?.message ?? String(error));
  const [passed, flaky, skipped] = [count("expected"), count("flaky"), count("skipped")];
  const counts = `${passed} passed, ${failures.length} failed, ${flaky} flaky, ${skipped} skipped.`;
  const bad = (first, lines = names) => stop(`${first} ${counts}`, lines);

  const all = [...errors, ...failures.flatMap((one) => one.errors)];
  // Playwright writes this when --global-timeout is used up.
  if (errors.some((message) => /Timed out waiting [\d.]+s for the .+ to run/.test(oneLine(message)))) {
    return bad("It ran out of time, and not every test has run.");
  }
  if (all.some((message) => /browserType\.launch/.test(message))) return bad("The browser did not start.");
  // The server of the test pages ended in the middle. In the words of Chromium, Firefox and WebKit.
  if (all.some((message) => /ERR_CONNECTION_REFUSED|NS_ERROR_CONNECTION_REFUSED|Could not connect to .*Connection refused/.test(message))) {
    return bad("The server of the test pages did not answer.");
  }
  const outside = [...errors.map((message) => `error: ${message.slice(0, 300)}`), ...names];
  // Playwright says it as an error of its own when it finds none.
  const none = passed + failures.length + flaky === 0 && errors.every((message) => /No tests found/.test(message));
  if (none) return bad("No test was found and run.", outside);
  if (errors.length) return bad("Something went wrong outside the tests.", outside);
  if (passed + flaky === 0) return bad("Not one test passed.");
  // Playwright ends with 1 when a test failed and with 0 when none did. With another code it was stopped, and the tests
  // that did not run count as skipped in the report.
  if (String(status) !== (failures.length ? "1" : "0")) return bad(`Playwright ended with code ${oneLine(status)}, which does not fit the report.`);

  if (!failures.length) return { ok: true, broken: false, failed: 0, first: `**${part}: no test failed.** ${counts}`, lines: [] };
  const what = failures.length === 1 ? "1 test failed" : `${failures.length} tests failed`;
  const red = information ? "This does not make the run red: the part is information for now (#679)." : "";
  // `broken`: the part failed for another reason than a failing test. `failed` counts only where the tests are the news.
  return { ok: information, broken: false, failed: failures.length, first: `**${part}: ${what}.** ${red ? `${red} ` : ""}${counts}`, lines: names };
}

/** The summary as Markdown. The names stand in a fenced block, so nothing in them is read as Markdown or HTML. */
export function markdown({ first, lines }) {
  if (!lines.length) return `${first}\n`;
  const list = lines.map((line) => `- ${oneLine(line)}`);
  const longest = Math.max(2, ...list.flatMap((line) => line.match(/~+/g) ?? []).map((run) => run.length));
  const fence = "~".repeat(longest + 1);
  return `${first}\n\n${fence}\n${list.join("\n")}\n${fence}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [file, ...rest] = process.argv.slice(2);
  const value = (name) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : undefined);
  const part = value("--part");
  const status = value("--status");
  if (!file || !part || status === undefined) {
    console.error('Usage: node scripts/browser-results.mjs <report.json> --part "<name>" --status <code> [--information]');
    process.exit(2);
  }
  let report = null;
  try {
    report = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    // No report, or half of one: summarize says so.
  }
  const result = summarize(report, { part, status, information: rest.includes("--information") });
  const text = markdown(result);
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `failed=${result.failed}\n`);
  if (process.env.GITHUB_ACTIONS && (!result.ok || result.failed)) {
    const kind = result.ok ? "warning" : "error";
    // The names too: this line stands at the top of the run's page, and it can be read without the page.
    const names = result.failed ? result.lines.slice(0, 5) : [];
    const more = result.failed > names.length ? `; and ${result.failed - names.length} more` : "";
    const text = `${result.first.replace(/\*\*/g, "")}${names.length ? ` Failed: ${names.join("; ")}${more}` : ""}`;
    console.log(`::${kind}::${oneLine(text).replace(/%/g, "%25")}`);
  }
  process.exitCode = result.ok ? 0 : 1;
}
