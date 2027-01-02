// The words at the end of the iOS check, from the diary the page wrote (story.txt).
//   node report.mjs job     after the pressing of one job: its words, and 1 unless it is a good half of the full run
//   node report.mjs whole   after all the jobs: 1 unless the full run passed
import { appendFileSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { TESTS, started } from "./parts.mjs";

// The first word after `WRONG` that names a part of ours. `chart`, `touch`, `time` and the rest name none.
const PARTS = { package: "POPOVER", card: "HOVER CARD", hint: "TOOLTIP", find: "COMBOBOX", several: "COMBOBOX WITH SEVERAL", people: "PEOPLE PICKER", menu: "MENU", tabs: "TABS", toast: "TOAST", dialog: "DIALOG", section: "SECTION", drawer: "DRAWER", editor: "MARKDOWN EDITOR", top: "TOP FRAME" };

/** The three wrong answers that 0.2.0 goes out with (#582). Each counts as known only word for word, once, in its own
 *  test. `question` is how its lines begin, good or wrong. PhoneCheck.swift has the same list and does not fail for them. */
export const KNOWN = [
  { issue: 671, test: "testZh_buttons", question: "touch, buttons close together: three taps on a button that is switched off", rest: ", between two others, press nothing. 3 of them arrived. All presses: two, two, two, before, before, after" },
  { issue: 673, test: "testZc_oneThing", question: "package, one press, a date: a tap beside the wheel closes only the wheel.", rest: " The wheel is gone, open: nothing", follows: [1, 2].map((n) => `package, one press, a date, wheel ${n} of 2: it came, and a tap beside leaves nothing`) },
  { issue: 800, test: "testZe_slash", question: "editor, slash: after an Enter that chose, a new line begins", rest: " without a capital, and after a plain Enter with one" },
];
export const knownLine = (k) => `WRONG ${k.question}${k.rest} (known: #${k.issue})`;
const numbers = (list) => list.map((k) => `#${k.issue}`).join(", ");

/** What became of the known questions in one job: which came wrong as known, which came right, which of the ones it had
 *  to ask gave no answer, and every wrong line that is not one of the known ones. */
export function sorted(story, tests) {
  const found = segments(story), wrong = lines(story, "## ").filter((s) => s.startsWith("WRONG "));
  const came = [], right = [], silent = [];
  for (const k of KNOWN) {
    const said = found[k.test]?.said ?? [], has = (start) => said.some((s) => s.startsWith(start));
    if (said.includes(knownLine(k))) {
      came.push(k); wrong.splice(wrong.indexOf(knownLine(k)), 1);
      // The same fault seen again, after the first line only.
      for (const s of k.follows ?? []) {
        const line = `WRONG ${s} (known: #${k.issue})`;
        if (said.indexOf(line) > said.indexOf(knownLine(k))) wrong.splice(wrong.indexOf(line), 1);
      }
    }
    else if (has(`good ${k.question}`)) right.push(k);
    if (tests.includes(k.test) && !has(`good ${k.question}`) && !has(`WRONG ${k.question}`)) silent.push(k);
  }
  return { came, right, silent, wrong };
}

const lines = (story, from) => story.split("\n").flatMap((l) => (l.includes(from) ? [l.slice(l.indexOf(from) + from.length)] : []));
/** The answers between the lines where a test begins and where the next one does, and how long it took. */
export function segments(story) {
  const found = {};
  let now = null;
  for (const line of story.split("\n")) {
    const at = line.match(/^ *([\d.]+) +## (.*)$/);
    if (!at) continue;
    const [, time, said] = at, mark = said.match(/^part (begins|ends) .*?\b(test\w+)/);
    if (mark?.[1] === "begins") now = found[mark[2]] ??= { said: [], from: Number(time), to: null };
    else if (mark) { if (found[mark[2]]) found[mark[2]].to = Number(time); now = null; }
    else now?.said.push(said);
  }
  return found;
}
/** The tests of `tests` that did not ask what they must. A test that only counts is done when it has
 *  counted: "0 times of 0" is no count. */
export function unasked(story, tests) {
  const found = segments(story);
  return tests.filter((test) => {
    const [name, , , must] = TESTS.find((t) => t[1] === test) ?? [test, test, 0, []];
    const said = found[test]?.said ?? [], has = (start) => said.some((s) => s.startsWith(start));
    if (must.length) return !must.every((word) => has(`good ${word}`));
    return !(has("good ") || has("WRONG ") || (name === "known" && said.some((s) => /^known .* times of [1-9]/.test(s))));
  });
}

/** One job. `scope` is "half 1 of 2" or says "some parts"; `tests` are the ones it had to run. */
export function job({ story, pressed, why, ios, scope, tests }) {
  const some = !/^half /.test(scope);
  const marks = lines(story, "## ").filter((s) => !s.startsWith("part "));
  const { came, right, silent, wrong } = sorted(story, tests);
  const failed = [...new Set(wrong.map((s) => s.match(/^WRONG (\w+)/)?.[1]).filter((w) => Object.hasOwn(PARTS, w ?? "")))].sort().map((w) => PARTS[w]);
  const missing = unasked(story, tests);
  let not = missing.length ? ` No answer came from: ${[...new Set(missing.map((t) => TESTS.find((x) => x[1] === t)?.[0] ?? t))].join(", ")}.` : "";
  if (silent.length) not += ` A known question was not asked: ${numbers(silent)}.`;
  let title, text;
  const good = !wrong.length && pressed === "success" && tests.length > 0 && !missing.length && !silent.length;
  if (failed.length) [title, text] = [`THE ${failed.join(" AND THE ")} FAILED`, `It was pressed, and an answer was wrong. Read the lines with WRONG.${not}`];
  else if (good && some) [title, text] = ["SOME PARTS ARE GOOD, AND THIS IS NO PASS", `Every question of the parts that were asked had a right answer${came.length ? `, but for the known ones: ${numbers(came)}` : ""}. The others were not asked, so this job is red.`];
  else if (good) [title, text] = [`${scope.toUpperCase()} IS GOOD`, `Every question of this half was asked, and every answer was right${came.length ? `, but for the known ones: ${numbers(came)}` : ""}. It is no pass by itself: read the box of the whole run.`];
  else if (!marks.length) [title, text] = ["THE START FAILED", `Not one question was asked, so this says nothing about our code. It is no pass either. ${why?.trim() || (pressed === "failure" ? "Apple's test tool stopped before its first question. This is not our code. Run it again." : "Read the step with the red cross.")}`];
  else [title, text] = ["NOT CLEAR", `Questions were asked, and no answer about our parts was wrong, but the run did not end well. It is no pass. Read the lines and the log.${not}`];
  if (right.length) text += ` Came back right, though it is listed as known: ${numbers(right)}. Take it off the list in report.mjs and PhoneCheck.swift.`;
  const ok = good && !some;
  if (some && !title.startsWith("SOME PARTS")) title = `SOME PARTS: ${title}`;
  if (some) text = `Only some parts were asked. ${text}`;
  return { ok, title, text, annotation: `::${ok ? "notice" : "error"} title=${title} on iOS ${ios}::${text}` };
}

/** A question that was asked again is said, also when the run passed: a fault of ours can be behind it.
 *  The bare text box has none of our code, so its pages are counted apart. */
export function again(story, ios) {
  const asked = lines(story, "## ").filter((s) => s.startsWith("again "));
  if (!asked.length) return null;
  const bare = asked.filter((s) => s.startsWith("again bare-text:")).length, ours = asked.length - bare;
  const text = ours
    ? `Pages of our editor asked again: ${ours}. Of the bare text box: ${bare}. A real fault of ours may be behind it. Beside our editor a press was lost 7 times of 45 on iOS 18.2, and two taps chose no word 18 times of 128 on iOS 17.0. On a bare page: once of 45, and once of 129 (https://github.com/vEraICH/8GN1/issues/554).`
    : `Pages of the bare text box asked again: ${bare}. None of our code is on them.`;
  return { text, asked, annotation: `::${ours ? "warning" : "notice"} title=Asked again on iOS ${ios}::${text}` };
}

/** The job's summary: the words, every answer, the errors of the tool, and how long each part took. */
export function summary({ story, ios, phone, scope, title, text, logs, second }) {
  const answers = lines(story, "## ").filter((s) => /^(good|WRONG|known|seen|again) /.test(s));
  const errors = story.split("\n").filter((l) => /ERROR|process [0-9]/.test(l));
  const tool = logs.split("\n").filter((l) => /error:|encountered an error|TEST .*(SUCCEEDED|FAILED)/.test(l)).map((l) => l.replace(/.*PhoneCheck\.swift/, "PhoneCheck.swift")).slice(0, 30);
  const times = Object.entries(segments(story)).filter(([, s]) => s.to !== null).map(([test, s]) => `${TESTS.find((t) => t[1] === test)?.[0] ?? test} ${Math.round(s.to - s.from)}`);
  return [
    `## iOS ${ios}, ${phone}, ${scope}: ${title}`, text, "```", ...answers, ...errors, ...tool, "```",
    ...(times.length ? [`Seconds for each part: ${times.join(", ")}.`] : []),
    ...(second ? [`**${second.text}**`, "```", ...second.asked, "```"] : []),
  ].join("\n") + "\n";
}

/** What the page saw around each WRONG line and each page asked again, for those who cannot open the artifact. The long
 *  state lines stay out. */
export function around(story) {
  const diary = story.trimEnd().split("\n").filter((l) => !/^ *[\d.]+ +[a-z0-9]+ \d+ \d+ state /.test(l)).map((l) => l.slice(0, 240));
  const at = (mark) => diary.flatMap((l, n) => (l.includes(mark) ? [n] : []));
  return [...at("## WRONG").slice(0, 10), ...at("## again")].flatMap((n) => [
    `::group::The diary around: ${diary[n].slice(diary[n].indexOf("## ") + 3)}`, ...diary.slice(Math.max(0, n - 60), n + 11), "::endgroup::",
  ]).join("\n");
}

/** After all the jobs. `press` is how GitHub says they ended together: `success` only when every one of them did. */
export function whole({ plan, press, parts, old }) {
  const versions = old ? "iOS 18.2 and 17.0" : "iOS 18.2";
  const older = old ? "Write on #353 what iOS 17.0 said." : "iOS 17.0 was not asked, and the last run before `main` asks it too.";
  let ok = false, title, text;
  if (plan !== "success") [title, text] = ["NOTHING WAS ASKED", "The run could not be planned. It is no pass. Read the first job."];
  else if (parts) [title, text] = ["SOME PARTS ONLY, NEVER A PASS", `Only these were asked, on ${versions}: ${parts.split(" ").join(", ")}. This is no pass, whatever they answered. Read the box of each job. ${older}`];
  else if (press === "success") [ok, title, text] = [true, `PASSED on ${versions}`, `The full run: both halves are good${old ? " on both versions" : ""}. Every question was asked, and every answer was right, but for any of the known ones (${numbers(KNOWN)}). The box of each job says which came. ${older}`];
  else [title, text] = ["NOT PASSED", `The full run on ${versions} is no pass: at least one half is red, was stopped or never started. Read the box of each job. ${older}`];
  return { ok, title, text, annotation: `::${ok ? "notice" : "error"} title=${title}::${text}` };
}

const read = (file) => (existsSync(file) ? readFileSync(file, "utf8") : "");
function main(what, env) {
  const tell = (text) => env.GITHUB_STEP_SUMMARY && appendFileSync(env.GITHUB_STEP_SUMMARY, text);
  if (what === "whole") {
    const end = whole({ plan: env.PLAN, press: env.PRESS, parts: env.PARTS, old: env.OLD === "true" });
    console.log(end.annotation);
    tell(`## ${end.title}\n${end.text}\n`);
    return end.ok;
  }
  if (what !== "job") throw new Error("Usage: report.mjs job | whole");
  const { OUT: out, IOS: ios, PHONE: phone, SCOPE: scope } = env;
  const story = read(`${out}/story.txt`);
  const end = job({ story, pressed: env.PRESSED, why: read(`${out}/why.txt`), ios, scope, tests: (env.TESTS ?? "").split(" ").filter(Boolean) });
  console.log(end.annotation);
  const second = again(story, ios);
  if (second) console.log(second.annotation);
  const logs = (existsSync(out) ? readdirSync(out) : []).filter((f) => /^(build|xcodebuild-.*)\.txt$/.test(f)).sort().map((f) => read(`${out}/${f}`)).join("\n");
  const said = summary({ story, ios, phone, scope, ...end, logs, second });
  console.log(said.trimEnd());
  tell(said);
  const seen = around(story);
  if (seen) console.log(seen);
  return end.ok;
}

if (started(import.meta.url)) {
  if (!main(process.argv[2], process.env)) process.exitCode = 1;
}
