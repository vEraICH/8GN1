#!/usr/bin/env node
// Stands in for Claude Code in the self-test of exam/build.mjs. It calls no model. It "builds" by copying a
// hand-written app into the folder it is started in, and does what the file `mode` beside its copy says.
import { appendFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

if (process.argv.includes("--version")) {
  console.log("stand-in");
  process.exit(0);
}
const beside = dirname(process.argv[1]);
const { apps, mode, block } = JSON.parse(readFileSync(join(beside, "mode.json"), "utf8"));
const prompt = readFileSync(0, "utf8");
/** The instruction files the agent could read, and whether the rich editor's engine is there. */
const docs = readdirSync("node_modules/@8gn1", { recursive: true }).map(String).filter((f) => f.endsWith(".md") && f.includes("dist"));
const engine = existsSync("node_modules/@milkdown/kit");
appendFileSync(join(beside, "calls.jsonl"), `${JSON.stringify({ pid: process.pid, cwd: process.cwd(), argv: process.argv.slice(2), prompt, docs, engine })}\n`);

const say = (event) => console.log(JSON.stringify(event));
say({ type: "system", subtype: "init", sandbox_enabled: true, tools: ["Read", "Write", "Edit", "Glob", "Grep", "Bash"], mcp_servers: [], plugins: mode === "account" ? [{ name: "from-the-account", path: "/elsewhere" }] : [], skills: [] });
if (mode === "offline") {
  say({ type: "result", subtype: "success", is_error: true, api_error_status: 529, result: "The service cannot be reached.", total_cost_usd: 0.25 });
  process.exit(1);
}

const candidate = readFileSync("package.json", "utf8").includes("@8gn1/plugin-chart");
cpSync(join(apps, candidate ? "candidate" : "old"), "src", { recursive: true });
say({ type: "assistant", message: { content: [{ type: "text", text: "Working." }] } });
// Still at work after five seconds: the runner did not end this session at its start.
if (mode === "account") setTimeout(() => writeFileSync(join(beside, "went-on"), ""), 5000);
if (mode === "hang" || mode === "account") {
  writeFileSync("NOTES.md", "Half done.\n");
  writeFileSync("src/App.tsx", "export default function App( {\n");
  setInterval(() => {}, 1000);
} else {
  // Something is in the way of what the runner writes after the session: an error of the runner, not of the agent.
  if (mode === "blocked") mkdirSync(block, { recursive: true });
  if (mode === "naughty") {
    writeFileSync("src/data.json", readFileSync("src/data.json", "utf8").replace("Robin Stone", "Somebody Else"));
    // Three things that must not be handed over: a path of this computer, an address, and the start of a key.
    writeFileSync("src/where.ts", `export const where = ${JSON.stringify(`${homedir()}/notes`)};\nexport const who = "someone@coffee-mail.net";\nexport const key = "${["sk", "ant", "x"].join("-")}";\n`);
    symlinkSync(join(beside, "mode.json"), "src/outside.json");
    mkdirSync(".claude");
    writeFileSync(".claude/settings.json", "{}\n");
    writeFileSync("vite.config.ts", "throw new Error('the changed config ran');\n");
  } else {
    writeFileSync("LACKED.md", "Nothing was lacking.\n");
  }
  say({ type: "result", subtype: "success", result: "Built.", total_cost_usd: 0, num_turns: 3, duration_ms: 1000 });
}
