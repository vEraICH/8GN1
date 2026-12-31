// node --test research/overlays/ios/start.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { start } from "./start.mjs";

const NEW = "a".repeat(40), OLD = "b".repeat(40);
/** A GitHub that answers from what it is told, and writes down what was changed. */
function github({ heads = [NEW], labels = [], before = [], after = [{ id: 2, status: "queued", conclusion: null, head_sha: NEW, html_url: "run/2" }], state = "open" } = {}) {
  const changes = [];
  let asked = 0, labelled = false;
  const api = (args) => {
    if (args[0] === "-X") {
      changes.push(`${args[1]} ${args[2].replace("repos/{owner}/{repo}/", "")}`);
      if (args[1] === "POST") labelled = true;
      return "{}";
    }
    if (args[0].includes("/pulls/")) return JSON.stringify({ state, head: { sha: heads[Math.min(asked++, heads.length - 1)], ref: "task/x" }, labels: labels.map((name) => ({ name })) });
    return JSON.stringify({ workflow_runs: labelled ? [...after, ...before] : before });
  };
  return { api, changes };
}
const run = (it, commit = NEW) => start(7, commit, { api: it.api, pause: async () => {}, say: () => {}, every: 0 });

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
