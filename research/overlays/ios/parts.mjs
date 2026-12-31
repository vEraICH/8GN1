// The parts of the iOS check, which half of the full run each is in, and what a run is asked for.
// How to ask: research/overlays/ios/README.md. The workflow runs `node parts.mjs` to get its jobs.
import { appendFileSync, existsSync, readFileSync, realpathSync } from "node:fs";
import { pathToFileURL } from "node:url";

/** One line per test of PhoneCheck.swift: its part, the test, its half, and the words that must each have a `good` line.
 *  With no words, one line of any kind of answer is enough: `good` or `WRONG`, and `known` for what is only counted, at least once.
 *  The halves are made to take about the same time. */
export const TESTS = [
  ["dialog", "testDialog", 1, ["dialog"]],
  ["drawer", "testDrawer", 1, ["drawer"]],
  ["editor", "testEditor", 1, ["editor"]],
  ["find", "testFind", 1, ["find"]],
  ["people", "testFindPeople", 1, ["people"]],
  ["several", "testFindSeveral", 1, ["several"]],
  ["hover", "testHover", 1, ["card", "hint"]],
  ["menu", "testMenu", 1, ["menu"]],
  ["popover", "testPackage", 1, ["package"]],
  ["section", "testSection", 1, ["section"]],
  ["blind", "testTheFaultItself", 1, ["planted"]],
  ["toast", "testToast", 1, ["toast"]],
  ["top", "testTop", 1, ["top"]],
  ["popover", "testTrial", 1, ["trial"]],
  ["settings", "testZa_settings", 1, []],
  ["popovers", "testZb_popovers", 2, []],
  ["press", "testZc_oneThing", 2, []],
  ["link", "testZd_editorLink", 2, []],
  ["slash", "testZe_slash", 2, []],
  ["charts", "testZf_charts", 1, []],
  ["scroll", "testZg_scrollParts", 1, []],
  ["buttons", "testZh_buttons", 1, []],
  ["dialogs", "testZi_dialogs", 1, []],
  ["message", "testZj_message", 2, []],
  ["tabs", "testZk_tabs", 1, []],
  ["known", "testZz_known", 2, []],
];
export const NAMES = [...new Set(TESTS.map((t) => t[0]))];
const PHONES = { "18.2": "iPhone 16", "17.0": "iPhone 15" };
const LINE = /^iOS check asks:(.*?)\r?$/i;

/** What the words ask: names of parts, and `17.0`. Anything else is refused, so a misspelt name starts no run. */
export function asks(words) {
  const parts = new Set();
  let old = false;
  for (const word of words) {
    if (word === "17.0") old = true;
    else if (NAMES.includes(word)) parts.add(word);
    // The word can come from a pull request's text: only plain signs of it are shown.
    else throw new Error(`There is no part named "${word.replace(/[^\w.-]/g, "?").slice(0, 30)}". The parts are: ${NAMES.join(", ")}. And 17.0 asks for iOS 17.0 too.`);
  }
  return { parts: NAMES.filter((n) => parts.has(n)), old };
}
const words = (s) => s.split(/[\s,]+/).filter(Boolean);
/** What the text of a pull request asks: its one line `iOS check asks: …`. No such line asks for everything. */
export function asked(text) {
  const lines = String(text ?? "").split("\n").map((l) => l.match(LINE)).filter(Boolean);
  if (lines.length > 1) throw new Error("The text has more than one line that begins with `iOS check asks:`. Keep one.");
  if (!lines.length) return asks([]);
  if (!words(lines[0][1]).length) throw new Error("The line `iOS check asks:` names nothing. Name parts or 17.0, or take the line away.");
  return asks(words(lines[0][1]));
}
/** The text with its line set to these words. With no words the line is taken away. */
export function withLine(text, want) {
  const kept = String(text ?? "").split("\n").filter((l) => !LINE.test(l));
  if (!want.length) return kept.join("\n");
  const rest = kept.join("\n").trimEnd();
  return `${rest}${rest ? "\n\n" : ""}iOS check asks: ${want.join(" ")}`;
}

/** The jobs of a run. The full run is two halves side by side; some parts are one job. iOS 17.0 only when asked for. */
export function jobs({ parts, old }) {
  return Object.keys(PHONES).filter((ios) => old || ios !== "17.0").flatMap((ios) => {
    const job = (id, scope, tests) => ({ id: `${ios}-${id}`, ios, phone: PHONES[ios], name: `iOS ${ios}, ${scope}`, scope, tests: tests.map((t) => t[1]).join(" ") });
    if (parts.length) return [job("parts", "some parts, no pass", TESTS.filter((t) => parts.includes(t[0])))];
    return [1, 2].map((half) => job(`half-${half}`, `half ${half} of 2`, TESTS.filter((t) => t[2] === half)));
  });
}

/** What is wrong with the list: a test of PhoneCheck.swift that stands in no half or in two, or a line without a test. */
export function unsorted(swift) {
  // Also `@MainActor func testX()`: Xcode runs it whatever stands before `func`. A line in a comment is no test.
  const real = [...swift.matchAll(/^[^/\n]*?\bfunc\s+(test\w*)\s*\(\s*\)/gm)].map((m) => m[1]);
  const listed = TESTS.map((t) => t[1]);
  return [
    ...real.filter((t) => !listed.includes(t)).map((t) => `${t} is in no half`),
    ...listed.filter((t) => !real.includes(t)).map((t) => `${t} is not in PhoneCheck.swift`),
    ...listed.filter((t, i) => listed.indexOf(t) !== i).map((t) => `${t} is listed twice`),
    ...TESTS.filter((t) => t[2] !== 1 && t[2] !== 2).map((t) => `${t[1]} has no half`),
  ];
}

/** The workflow's first job. BODY is the pull request's text, ASKS what was typed when it was started by hand. */
function plan(env) {
  const wrong = unsorted(readFileSync(new URL("./PhoneCheck.swift", import.meta.url), "utf8"));
  if (wrong.length) throw new Error(`Sort the tests in research/overlays/ios/parts.mjs: ${wrong.join(", ")}.`);
  const want = env.ASKS?.trim() ? asks(words(env.ASKS)) : asked(env.BODY);
  const first = `${want.parts.length ? `SOME PARTS ONLY (${want.parts.join(", ")}). This run is never a pass.` : "The full run, in two halves."} ${want.old ? "iOS 18.2 and 17.0." : "iOS 18.2. iOS 17.0 is not asked."}`;
  console.log(first);
  if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `${first}\n`);
  if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, `jobs=${JSON.stringify(jobs(want))}\nparts=${want.parts.join(" ")}\nold=${want.old}\n`);
}

/** Was this file started, and not imported? Node knows a file by its real place. The path it was started by can lead there
 *  through a link, as the temporary folder of a Mac does. With `node -e` the first word need not be a file at all. */
export function started(url) {
  const path = process.argv[1];
  return !!path && existsSync(path) && url === pathToFileURL(realpathSync(path)).href;
}
if (started(import.meta.url)) {
  try {
    plan(process.env);
  } catch (e) {
    console.log(`::error title=Nothing was asked::${e.message}`);
    process.exitCode = 1;
  }
}
