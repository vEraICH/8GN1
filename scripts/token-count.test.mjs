// The counting of tokens and dollars, and the record of a version, on invented records. No network.
// Run: pnpm roadmap-progress:test
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { readSpend } from "./roadmap-progress.mjs";
import { countSession, main, merge } from "./token-count.mjs";

const folders = [];
after(() => folders.forEach((dir) => rmSync(dir, { recursive: true, force: true })));
const M = 1_000_000;
const OPUS = "claude-opus-5-6";
const START = "2030-05-01T09:00:00+07:00";
const NOW = new Date("2030-05-02T03:04:05Z");

const usage = (input, write5m, write1h, read, output, more = {}) => ({
  input_tokens: input,
  cache_creation_input_tokens: write5m + write1h,
  cache_creation: { ephemeral_5m_input_tokens: write5m, ephemeral_1h_input_tokens: write1h },
  cache_read_input_tokens: read,
  output_tokens: output,
  ...more,
});
const answer = (id, model, used, timestamp = "2030-05-02T01:00:00Z") => ({ type: "assistant", uuid: `u-${id}`, timestamp, message: { id, model, usage: used, content: [{ type: "text", text: "SECRET" }] } });

/** A folder of records with one session. A line that is a string is written as it is. */
function records(lines, { id = "s1", agents = {}, calls } = {}) {
  const folder = mkdtempSync(join(tmpdir(), "tokens-"));
  folders.push(folder);
  const text = (some) => some.map((line) => (typeof line === "string" ? line : JSON.stringify(line))).join("\n") + "\n";
  mkdirSync(join(folder, "-a-project", id, "subagents", "model-calls"), { recursive: true });
  writeFileSync(join(folder, "-a-project", `${id}.jsonl`), text(lines));
  for (const [name, [description, ...its]] of Object.entries(agents)) {
    writeFileSync(join(folder, "-a-project", id, "subagents", `agent-${name}.jsonl`), text(its));
    if (description) writeFileSync(join(folder, "-a-project", id, "subagents", `agent-${name}.meta.json`), JSON.stringify({ description }));
  }
  if (calls) writeFileSync(join(folder, "-a-project", id, "subagents", "model-calls", "calls.jsonl.record"), text(calls));
  return folder;
}
const count = (lines, more, options) => countSession(more?.id ?? "s1", { folder: records(lines, more), now: NOW, ...options });
const used = (lines, more) => count(lines, more).entry.used;

test("one answer on several lines counts once, with the highest number of each kind", () => {
  const { tokens, dollars } = used([answer("a", OPUS, usage(5, 0, 10, 100, 1)), answer("a", OPUS, usage(5, 0, 10, 100, 70)), answer("a", OPUS, usage(5, 0, 10, 100, 30)), answer("b", OPUS, usage(1, 2, 0, 0, 4))]);
  assert.deepEqual(tokens, { input: 6, write5m: 2, write1h: 10, read: 100, output: 74 });
  assert.equal(dollars, Number(((6 * 4 + 2 * 5 + 10 * 8 + 100 * 0.2 + 74 * 20) / M).toFixed(6)));
});

test("each kind of token has its own price, and each model too", () => {
  const each = (model) => [usage(M, 0, 0, 0, 0), usage(0, M, 0, 0, 0), usage(0, 0, M, 0, 0), usage(0, 0, 0, M, 0), usage(0, 0, 0, 0, M)].map((one) => used([answer("a", model, one)]).dollars);
  assert.deepEqual(each(OPUS), [4, 5, 8, 0.2, 20]);
  assert.deepEqual(each("claude-sonnet-5-6"), [2, 2.5, 4, 0.1, 10]);
  assert.equal(used([answer("a", OPUS, usage(M, 0, 0, 0, 0)), answer("b", "claude-sonnet-5-6", usage(M, 0, 0, 0, 0))]).dollars, 6);
  assert.equal(used([answer("a", "claude-haiku-5-5-20301001", usage(0, 0, 0, 0, M))]).dollars, 0.5, "a date behind the model's name");
  assert.equal(used([answer("a", `${OPUS}[1m]`, usage(0, 0, 0, 0, M))]).dollars, 20, "the long window in the model's name");
});

test("what was written to the cache without saying for how long counts as 5 minutes", () => {
  const { tokens } = used([answer("a", OPUS, { input_tokens: 1, cache_creation_input_tokens: 40, output_tokens: 2 })]);
  assert.deepEqual(tokens, { input: 1, write5m: 40, write1h: 0, read: 0, output: 2 });
});

test("a long question to Haiku costs more, a fast answer costs double, and one kept in the United States a tenth more", () => {
  assert.equal(used([answer("a", "claude-haiku-5-5", usage(100_000, 0, 0, 0, 0))]).dollars, 0.01);
  assert.equal(used([answer("a", "claude-haiku-5-5", usage(100_000, 0, 0, 100_000, 0))]).dollars, 0.055);
  assert.equal(used([answer("a", OPUS, usage(M, 0, 0, 0, 0, { speed: "fast" }))]).dollars, 8);
  assert.equal(used([answer("a", OPUS, usage(M, 0, 0, 0, 0, { inference_geo: "us" }))]).dollars, 4.4);
});

test("a model without a price gives tokens and no dollars", () => {
  const alone = used([answer("a", "claude-new-9", usage(7, 0, 0, 0, 3))]);
  assert.deepEqual([alone.tokens.output, alone.dollars, alone.noPrice], [3, null, ["claude-new-9"]]);
  const both = used([answer("a", "claude-new-9", usage(7, 0, 0, 0, 3)), answer("b", OPUS, usage(M, 0, 0, 0, 0))]);
  assert.deepEqual([both.tokens.input, both.dollars, both.noPrice], [M + 7, 4, ["claude-new-9"]]);
  const speed = used([answer("a", "claude-sonnet-5-6", usage(7, 0, 0, 0, 3, { speed: "fast" }))]);
  assert.deepEqual([speed.dollars, speed.noPrice], [null, ["claude-sonnet-5-6"]], "a speed without a price");
  assert.deepEqual(used([answer("a", "<synthetic>", usage(0, 0, 0, 0, 0))]).noPrice, [], "a line that asked no model");
});

test("a broken line is passed over and told, but not the last one, which may still be being written", () => {
  const good = answer("a", OPUS, usage(1, 0, 0, 0, 2));
  const { entry, broken } = count(['{"type":"assistant","mess', good]);
  assert.deepEqual([broken, entry.used.tokens.output], [1, 2]);
  const folder = records([good]);
  writeFileSync(join(folder, "-a-project", "s1.jsonl"), `${JSON.stringify(good)}\n{"type":"assis`);
  assert.equal(countSession("s1", { folder }).broken, 0);
});

test("advice from a second model, and the call that makes a summary, are counted at their own price", () => {
  const advice = { type: "advisor_message", model: OPUS, ...usage(M, 0, 0, 0, 0) };
  const asked = answer("a", "claude-sonnet-5-6", usage(M, 0, 0, 0, 0, { iterations: [{ type: "message", ...usage(M, 0, 0, 0, 0) }, advice] }));
  assert.equal(used([asked, asked]).dollars, 2 + 4);
  const call = (came) => ({ type: "attachment", uuid: "3", parentUuid: "2", timestamp: "2030-05-02T01:00:00Z", attachment: { type: "model_call", source: "compact", came } });
  const calls = [{ type: "attachment", uuid: "1", parentUuid: null, attachment: { sent: { model: OPUS } } }, { type: "user", uuid: "2", parentUuid: "1" }, call({ requestId: "r", usage: usage(0, 0, 0, 0, M) })];
  assert.equal(used([answer("b", "claude-sonnet-5-6", usage(M, 0, 0, 0, 0))], { calls }).dollars, 2 + 20);
});

test("the agents are part of the session, and each has its own number", () => {
  const own = answer("a", OPUS, usage(M, 0, 0, 0, 0));
  const { entry } = count([{ type: "agent-name", agentName: "old" }, { type: "custom-title", customTitle: "builder" }, { type: "agent-name", agentName: "old" }, own], {
    agents: { x1: ["Review the doors", own, answer("b", OPUS, usage(0, 0, 0, 0, M))], x2: [null, answer("c", OPUS, usage(0, M, 0, 0, 0))], x3: ["Did nothing"] },
  });
  assert.equal(entry.name, "builder");
  assert.equal(entry.used.dollars, 4 + 20 + 5, "the parent's answer in the agent's file counts once");
  assert.deepEqual(entry.agents.map((agent) => [agent.name, agent.used.dollars]), [["Review the doors", 20], ["An agent", 5]]);
});

test("more than six agents: the five most expensive, and one row for the others", () => {
  const agents = Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((n) => [`x${n}`, [`Agent ${n}`, answer(`m${n}`, OPUS, usage(n * M, 0, 0, 0, 0))]]));
  const { entry } = count([], { agents });
  assert.deepEqual(entry.agents.map((agent) => [agent.name, agent.used.dollars]), [["Agent 7", 28], ["Agent 6", 24], ["Agent 5", 20], ["Agent 4", 16], ["Agent 3", 12], ["2 more agents", 12]]);
  delete agents.x7;
  assert.equal(count([], { agents }).entry.agents.at(-1).name, "Agent 1");
});

test("what was used before the version began is told apart by the time of each answer", () => {
  const lines = [answer("a", OPUS, usage(M, 0, 0, 0, 0), "2030-05-01T01:59:59Z"), answer("b", OPUS, usage(0, 0, 0, 0, M), "2030-05-01T02:00:00Z")];
  const { entry } = count(lines, {}, { since: Date.parse(START) });
  assert.deepEqual([entry.used.dollars, entry.before.dollars], [24, 4]);
  assert.equal(count(lines).entry.before, null);
});

test("an agent's part before the version is told apart too", () => {
  const agents = { x: ["Review", answer("a", OPUS, usage(M, 0, 0, 0, 0), "2030-05-01T01:00:00Z"), answer("b", OPUS, usage(0, 0, 0, 0, M))] };
  const [agent] = count([], { agents }, { since: Date.parse(START) }).entry.agents;
  assert.deepEqual([agent.used.dollars, agent.before.dollars, agent.before.tokens.input], [24, 4, M]);
});

test("a session whose records are in two folders is counted in both, and an answer in both only once", () => {
  const one = answer("a", OPUS, usage(M, 0, 0, 0, 0));
  const folder = records([one]);
  mkdirSync(join(folder, "-a-worktree", "s1", "subagents"), { recursive: true });
  writeFileSync(join(folder, "-a-worktree", "s1.jsonl"), [one, answer("b", OPUS, usage(0, 0, 0, 0, M))].map((line) => JSON.stringify(line)).join("\n"));
  writeFileSync(join(folder, "-a-worktree", "s1", "subagents", "agent-x.jsonl"), JSON.stringify(answer("c", OPUS, usage(0, M, 0, 0, 0))));
  const { entry } = countSession("s1", { folder });
  assert.deepEqual([entry.used.dollars, entry.agents.length], [4 + 20 + 5, 1]);
});

test("no text of a message comes out", () => {
  assert.doesNotMatch(JSON.stringify(count([answer("a", OPUS, usage(1, 0, 0, 0, 1))], { agents: { x: ["Name", answer("b", OPUS, usage(1, 0, 0, 0, 1))] } })), /SECRET/);
});

// ---------------------------------------------------------------- the record

const total = (dollars) => ({ tokens: { input: 0, write5m: 0, write1h: 0, read: 0, output: dollars * 50_000 }, dollars, noPrice: [] });
const entry = (id, dollars, counted, more = {}) => ({ id, name: `Session ${id}`, counted, used: total(dollars), before: null, agents: [], ...more });
const DAY1 = "2030-05-01T10:00:00Z";
const DAY2 = "2030-05-02T03:04:05Z";

test("a session counted twice has its newest count, not the sum; one that is gone keeps its last", () => {
  const gone = entry("gone", 3, DAY1);
  const merged = (a, b) => merge([gone, a], [b]).map((one) => [one.id, one.used.dollars]);
  assert.deepEqual(merged(entry("s", 5, DAY1), entry("s", 9, DAY2)), [["gone", 3], ["s", 9]]);
  assert.deepEqual(merged(entry("s", 9, DAY2), entry("s", 5, DAY1)), [["gone", 3], ["s", 9]], "an older count comes later");
});

test("a session has one place under both of its ids, also when it stood there twice", () => {
  const other = entry("s2", 1, DAY1);
  const twice = [entry("u1", 5, DAY1, { before: total(2) }), other, entry("session_01A", 6, DAY1)];
  const list = merge(twice, [entry("u1", 9, DAY2, { remote: "cse_01A" })]);
  assert.deepEqual(list.map((one) => [one.id, one.remote, one.used.dollars, one.before?.dollars]), [["u1", "cse_01A", 9, 2], ["s2", undefined, 1, undefined]]);
  const [only, ...others] = merge(list, [entry("session_01A", 11, "2030-05-03T00:00:00Z")]);
  assert.equal(others.length, 1);
  assert.deepEqual([only.id, only.remote, only.used.dollars], ["u1", "session_01A", 11], "the machine's id stays when only the outside one is known");
  assert.equal(merge([only], [entry("u1", 12, "2030-05-04T00:00:00Z")]).length, 1);
});

test("a total from a tool does not damage an exact count", () => {
  const agents = [{ id: "x", name: "Review", used: total(1), before: null }];
  const exact = entry("u1", 5, DAY1, { remote: "session_01A", before: total(2), agents });
  const without = entry("session_01A", 0, DAY2, { used: { ...total(8), dollars: null } });
  assert.deepEqual(merge([exact], [without]), [exact], "one without dollars does not replace it");
  assert.equal(merge([without], [exact])[0].used.dollars, 5);
  const [one] = merge([exact], [entry("session_01A", 8, DAY2)]);
  assert.deepEqual([one.used.dollars, one.before.dollars, one.agents], [8, 2, agents], "a newer one with dollars does, and the rest is kept");
});

const setUp = (lines = [answer("a", OPUS, usage(0, 0, 0, 0, M))]) => {
  const folder = records(lines);
  const file = (name) => join(folder, name);
  const run = (...args) => main(args, { folder, env: { CLAUDE_CODE_SESSION_ID: "s1" }, now: NOW });
  return { folder, file, run, write: (name, value) => writeFileSync(file(name), JSON.stringify(value)), read: (name) => readSpend(readFileSync(file(name), "utf8"), name) };
};

test("the command prints one session, or says why not", () => {
  const { run, folder } = setUp();
  const out = run();
  assert.deepEqual([out.code, JSON.parse(out.text).used.dollars], [0, 20]);
  const remote = (env, ...args) => JSON.parse(main(args, { folder, env: { CLAUDE_CODE_SESSION_ID: "s1", ...env } }).text).remote;
  assert.equal(remote({ CLAUDE_CODE_REMOTE_SESSION_ID: "cse_01A" }), "cse_01A");
  assert.equal(remote({ CLAUDE_CODE_BRIDGE_SESSION_ID: "session_01B" }), "session_01B");
  assert.equal(main(["--session", "s1"], { folder, env: { CLAUDE_CODE_SESSION_ID: "s9", CLAUDE_CODE_REMOTE_SESSION_ID: "cse_01A" } }).text.includes("cse_"), false, "the outside id is that of the session we run in");
  assert.match(run("--session", "other").note, /no record of the session other/);
  assert.match(main([], { folder, env: {} }).note, /could not be told/);
  for (const wrong of [["1.0.0"], ["--into", "x.json"], ["--put", "x.json"], ["1.0.0", "--into", "x.md"], ["--since", "yesterday"], ["--since", "2030-05-01T09:00:00"], ["--what"]]) assert.equal(run(...wrong).code, 2, wrong.join(" "));
});

test("the record: begun, counted again, with the count of another session and with what is missing", () => {
  const { run, file, write, read } = setUp();
  assert.match(run("1.0.0", "--into", file("r.json")).note, /Say when 1.0.0 began/);
  assert.equal(existsSync(file("r.json")), false);
  assert.equal(run("v1.0.0", "--into", file("r.json"), "--since", START, "--missing", "Session two gave no answer").code, 0);
  assert.deepEqual([read("r.json").version, read("r.json").missing.length], ["1.0.0", 1]);

  write("other.json", entry("s2", 7, DAY2));
  assert.equal(run("1.0.0", "--into", file("r.json"), "--put", file("other.json")).code, 0);
  assert.equal(run("1.0.0", "--into", file("r.json")).code, 0);
  const record = read("r.json");
  assert.deepEqual(record.sessions.map((one) => [one.id, one.used.dollars]), [["s1", 20], ["s2", 7]]);
  assert.deepEqual(record.missing, [], "what was missing last time is not said again");

  assert.match(run("2.0.0", "--into", file("r.json")).note, /the record of 1.0.0, not of 2.0.0/);
  assert.match(run("1.0.0", "--into", file("r.json"), "--since", "2030-05-02T09:00:00+07:00").note, /began at/);
  write("bad.json", { ...entry("s3", 7, DAY2), used: 7 });
  assert.match(run("1.0.0", "--into", file("r.json"), "--put", file("bad.json")).note, /has no tokens/);
  assert.deepEqual(read("r.json"), record, "a mistake changes nothing");
});

test("a session that cannot be counted is told, and the others stay", () => {
  const { folder, file, read, write } = setUp();
  write("r.json", { version: "1.0.0", since: START, prices: { date: "2030-05-01", page: "https://example.test/" }, sessions: [entry("s2", 7, DAY1)], missing: [] });
  const { code } = main(["1.0.0", "--into", file("r.json")], { folder, env: {}, now: NOW });
  assert.deepEqual([code, read("r.json").sessions.length, read("r.json").missing.length], [0, 1, 1]);
});

test("the next version begins with the totals of the one before as used before", () => {
  const { run, file, read, write } = setUp();
  write("old.json", { version: "1.0.0", since: START, prices: { date: "2030-05-01", page: "https://example.test/" }, sessions: [entry("s2", 7, DAY1, { agents: [{ id: "x", name: "Review", used: total(3), before: null }] })], missing: [] });
  assert.equal(run("1.1.0", "--into", file("new.json"), "--after", file("old.json"), "--since", "2030-05-02T10:00:00+07:00").code, 0);
  assert.deepEqual(read("new.json").sessions.map((one) => [one.id, one.used.dollars, one.before.dollars]), [["s2", 7, 7], ["s1", 20, 20]]);
  assert.deepEqual(read("new.json").sessions[0].agents[0].before, total(3));
  assert.match(run("1.1.0", "--into", file("new.json"), "--after", file("old.json")).note, /only begins a record/);
});
