// Starts the iOS check of a pull request on the commit that is meant. A label that is set in the same moment as a push starts
// the run on the old commit, so this waits first.
//   node research/overlays/ios/start.mjs PULL COMMIT [PART ...] [17.0]
// With no part it asks everything, in two halves, on iOS 18.2; `17.0` asks iOS 17.0 too. See parts.mjs for the names.
// What is asked stands in one line of the pull request's text, `iOS check asks: …`, which this writes or takes away.
// PULL is the pull request's number, COMMIT the full id of the commit (`git rev-parse HEAD`). Needs `gh`, signed in.
// It refuses while a run of that pull request is still going, because a new label would cancel it. Run it again for a second
// run: it takes the label off and puts it on. It ends with 1 when the run is on another commit, or no run comes.
import { realpathSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { asked, asks, withLine } from "./parts.mjs";

const LABEL = "ios-check";
const gh = (args) => execFileSync("gh", ["api", ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1e8, timeout: 60_000 });
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** `api` takes the arguments of `gh api` and gives what it prints. `pause`, `say` and `every` are for the test. */
export async function start(pull, commit, { want = [], api = gh, pause = wait, say = console.log, every = 5000, repo = "repos/{owner}/{repo}" } = {}) {
  if (!/^\d+$/.test(String(pull)) || !/^[0-9a-f]{40}$/.test(commit)) throw new Error("Usage: start.mjs PULL COMMIT, with the pull request's number and all 40 signs of the commit.");
  const { parts, old: older } = asks(want), line = [...parts, ...(older ? ["17.0"] : [])];
  const read = (path) => JSON.parse(api([`${repo}/${path}`]));
  const short = (sha) => sha.slice(0, 8);

  // Does the text ask for just this? Not compared sign by sign: whatever passes a text on can add to it.
  const same = (text) => {
    try {
      return JSON.stringify(asked(text)) === JSON.stringify(asks(line));
    } catch {
      return false;
    }
  };

  // 1. GitHub must have the commit as the pull request's head.
  let pr;
  for (let n = 1; ; n++) {
    pr = read(`pulls/${pull}`);
    if (pr.state !== "open") throw new Error(`Pull request ${pull} is ${pr.state}.`);
    if (pr.head.sha === commit) break;
    if (n === 24) throw new Error(`The head of pull request ${pull} is ${short(pr.head.sha)} and not ${short(commit)}. Was it pushed?`);
    say(`Waiting: the head is still ${short(pr.head.sha)}.`);
    await pause(every);
  }

  // 2. No run of it may be going: a new label would cancel that one.
  const runs = () => read(`actions/workflows/ios-check.yml/runs?event=pull_request&branch=${encodeURIComponent(pr.head.ref)}&per_page=30`).workflow_runs;
  const before = runs();
  const going = before.filter((r) => r.status !== "completed");
  if (going.length) throw new Error(`A run is still going, and a new label would cancel it: ${going.map((r) => `${r.html_url} on ${short(r.head_sha)}`).join(", ")}.`);

  // 3. The label off, if it is there, and on. Some seconds lie between the push and the label.
  if (pr.labels.some((l) => l.name === LABEL)) api(["-X", "DELETE", `${repo}/issues/${pull}/labels/${LABEL}`]);
  // The text is read again just before it is written, so that what somebody else wrote in between stays.
  const { body } = read(`pulls/${pull}`);
  if (!same(body)) api(["-X", "PATCH", `${repo}/pulls/${pull}`, "-f", `body=${withLine(body, line)}`]);
  await pause(every * 2);
  const now = read(`pulls/${pull}`);
  if (now.head.sha !== commit) throw new Error("The head has changed while this waited. Nothing was started.");
  if (!same(now.body)) throw new Error("The line that says what to ask has changed while this waited. Nothing was started.");
  api(["-X", "POST", `${repo}/issues/${pull}/labels`, "-f", `labels[]=${LABEL}`]);

  // 4. Find the run, and ask which commit it is on.
  const old = new Set(before.map((r) => r.id));
  for (let n = 1; n <= 24; n++) {
    await pause(every);
    const run = runs().find((r) => !old.has(r.id) && r.conclusion !== "skipped");
    if (!run) continue;
    if (run.head_sha !== commit) throw new Error(`The run is on ${short(run.head_sha)} and not on ${short(commit)}: ${run.html_url}. Its result says nothing about this commit.`);
    say(`Started on ${short(run.head_sha)}: ${run.html_url}`);
    say(parts.length ? `It asks only ${parts.join(", ")}, so it is no pass.` : "It asks everything, in two halves.");
    say(older ? "On iOS 18.2 and 17.0." : "On iOS 18.2. iOS 17.0 is not asked.");
    return run;
  }
  throw new Error("The label is set, and no run has come. Look at the pull request's checks.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  await start(process.argv[2], process.argv[3] ?? "", { want: process.argv.slice(4) }).catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
}
