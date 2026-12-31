// node --test research/overlays/ios/start.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { start } from "./start.mjs";

const NEW = "a".repeat(40), OLD = "b".repeat(40);
/** A GitHub that answers from what it is told, and writes down what was changed. */
function github({ heads = [NEW], labels = [], before = [], after = [{ id: 2, status: "queued", conclusion: null, head_sha: NEW, html_url: "run/2" }], state = "open", body = "Words.", later, adds = "", between } = {}) {
  const changes = [];
  let asked = 0, labelled = false, text = body;
  const api = (args) => {
    if (args[1] === "PATCH") {
      changes.push(`PATCH ${args[2].replace("repos/{owner}/{repo}/", "")}`);
      text = args[4].slice("body=".length) + adds;
      return "{}";
    }
    if (args[0] === "-X") {
      changes.push(`${args[1]} ${args[2].replace("repos/{owner}/{repo}/", "")}`);
      if (args[1] === "POST") labelled = true;
      return "{}";
    }
    if (args[0].includes("/pulls/")) return JSON.stringify({ state, body: asked && later !== undefined ? later : text, head: { sha: heads[Math.min(asked++, heads.length - 1)], ref: "task/x" }, labels: labels.map((name) => ({ name })) });
    if (between) [text, between] = [between, undefined];
    return JSON.stringify({ workflow_runs: labelled ? [...after, ...before] : before });
  };
  return { api, changes, text: () => text };
}
const run = (it, commit = NEW, want = [], say = () => {}) => start(7, commit, { want, api: it.api, pause: async () => {}, say, every: 0 });

test("it waits for the head, sets the label, and gives the run", async () => {
  const it = github({ heads: [OLD, OLD, NEW] });
  assert.equal((await run(it)).id, 2);
  assert.deepEqual(it.changes, ["POST issues/7/labels"]);
});
test("a label that is there is taken off first", async () => {
  const it = github({ labels: ["ios-check"], before: [{ id: 1, status: "completed", conclusion: "failure", head_sha: NEW }] });
  assert.equal((await run(it)).id, 2);
  assert.deepEqual(it.changes, ["DELETE issues/7/labels/ios-check", "POST issues/7/labels"]);
});
test("it refuses while a run is going, and changes nothing", async () => {
  const it = github({ labels: ["ios-check"], before: [{ id: 1, status: "in_progress", conclusion: null, head_sha: NEW, html_url: "run/1" }] });
  await assert.rejects(run(it), /still going/);
  assert.deepEqual(it.changes, []);
});
test("a head that never comes starts nothing", async () => {
  const it = github({ heads: [OLD] });
  await assert.rejects(run(it), /Was it pushed/);
  assert.deepEqual(it.changes, []);
});
test("a head that changes while it waits starts nothing", async () => {
  const it = github({ heads: [NEW, OLD] });
  await assert.rejects(run(it), /changed/);
  assert.deepEqual(it.changes, []);
});
test("a run on another commit fails", async () => {
  await assert.rejects(run(github({ after: [{ id: 2, status: "queued", conclusion: null, head_sha: OLD, html_url: "run/2" }] })), /says nothing/);
});
test("a run that another label skipped is not taken, and no run is a failure", async () => {
  await assert.rejects(run(github({ after: [{ id: 2, status: "completed", conclusion: "skipped", head_sha: NEW }] })), /no run has come/);
});
test("a short commit and a closed pull request are refused", async () => {
  await assert.rejects(run(github(), "abc123"), /Usage/);
  await assert.rejects(run(github({ state: "closed" })), /is closed/);
});
test("what is asked is written into the text before the label, and said", async () => {
  const it = github({ body: "Words.\n\niOS check asks: menu" }), said = [];
  await run(it, NEW, ["slash", "press", "17.0"], (line) => said.push(line));
  assert.deepEqual(it.changes, ["PATCH pulls/7", "POST issues/7/labels"]);
  assert.equal(it.text(), "Words.\n\niOS check asks: press slash 17.0");
  assert.match(said.join("\n"), /only press, slash, so it is no pass\.\nOn iOS 18\.2 and 17\.0\./);
});
test("a run of everything takes an old line away, and leaves a text without one alone", async () => {
  const it = github({ body: "Words.\n\niOS check asks: press" }), said = [];
  await run(it, NEW, [], (line) => said.push(line));
  assert.equal(it.text(), "Words.\n");
  assert.match(said.join("\n"), /everything, in two halves\.\nOn iOS 18\.2\. iOS 17\.0 is not asked/);
  const plain = github({ body: null });
  await run(plain);
  assert.deepEqual(plain.changes, ["POST issues/7/labels"]);
});
test("a name that does not exist is refused before anything is asked of GitHub", async () => {
  const it = github();
  await assert.rejects(run(it, NEW, ["press", "slsh"]), /no part named "slsh"/);
  assert.deepEqual(it.changes, []);
});
test("while a run is going the text is not touched", async () => {
  const it = github({ before: [{ id: 1, status: "queued", conclusion: null, head_sha: NEW, html_url: "run/1" }] });
  await assert.rejects(run(it, NEW, ["press"]), /still going/);
  assert.deepEqual(it.changes, []);
});
test("a line that another has changed while it waited starts nothing", async () => {
  const it = github({ later: "Words.\n\niOS check asks: menu" });
  await assert.rejects(run(it, NEW, ["press"]), /has changed/);
  assert.ok(!it.changes.includes("POST issues/7/labels"));
});
test("what somebody else wrote into the text in the meantime stays", async () => {
  const it = github({ body: "Words.", between: "Words, and more." });
  await run(it, NEW, ["press"]);
  assert.equal(it.text(), "Words, and more.\n\niOS check asks: press");
});
test("words that are added under the line on the way do not stop the run", async () => {
  const it = github({ adds: "\n\n---\nA footer." });
  assert.equal((await run(it, NEW, ["press"])).id, 2);
  assert.deepEqual(it.changes, ["PATCH pulls/7", "POST issues/7/labels"]);
});
test("a line that asks the same is left as it is, and a broken one is written anew", async () => {
  const kept = github({ body: "iOS check asks: slash, press\n\nMore words." });
  await run(kept, NEW, ["press", "slash"]);
  assert.deepEqual(kept.changes, ["POST issues/7/labels"]);
  const two = github({ body: "iOS check asks: menu\niOS check asks: find" });
  await run(two);
  assert.deepEqual(two.changes, ["PATCH pulls/7", "POST issues/7/labels"]);
  assert.equal(two.text(), "");
});
test("a line that lacks only 17.0 is not taken for the same", async () => {
  const it = github({ body: "iOS check asks: press" });
  await run(it, NEW, ["press", "17.0"]);
  assert.equal(it.text(), "iOS check asks: press 17.0");
});
