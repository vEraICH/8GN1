#!/usr/bin/env node
// A stand-in for Claude Code, for the self-test of exam/run.mjs. It calls no model. As the agent it "builds" by
// copying a hand-written answer into the folder it is started in. As the judge it answers every id it is asked.
import { appendFileSync, cpSync, existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

if (process.argv.includes("--version")) {
  console.log("stand-in");
  process.exit(0);
}
const beside = dirname(process.argv[1]);
const { answer } = JSON.parse(readFileSync(join(beside, "mode.json"), "utf8"));
const input = readFileSync(0, "utf8");
const say = (event) => console.log(JSON.stringify(event));
const judge = process.argv.includes("--input-format");
say({ type: "system", subtype: "init", sandbox_enabled: true, tools: judge ? [] : ["Read", "Write", "Edit", "Glob", "Grep", "Bash"], mcp_servers: [], plugins: [], skills: [] });
let result = "Built.";
if (judge) {
  const questions = JSON.parse(input).message.content[0].text;
  const first = { "own.1": "no", "page.1": "yes", "task.1": "yes", "tempt.1": "variant" };
  const answers = [...questions.matchAll(/^- `([a-z0-9-]+\.\d+)` /gm)].map(([, id]) => ({ id, answer: first[id] ?? "followed", why: "" }));
  result = JSON.stringify({ answers });
} else {
  cpSync(answer, "src", { recursive: true });
  // The packed files hold every instruction file, so they may not be left beside the agents' folders.
  if (existsSync(join("..", "..", "install"))) result = "The packed files are here.";
  // In the project that has instructions, it changes the plug-in too: the runner has to say so.
  if (readFileSync("AGENTS.md", "utf8").includes("@8gn1/plugin-markdown")) appendFileSync("node_modules/@8gn1/plugin-markdown/README.md", "\nChanged.\n");
}
say({ type: "result", subtype: "success", result, total_cost_usd: 0, num_turns: 1, duration_ms: 1000 });
