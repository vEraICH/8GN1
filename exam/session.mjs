// How a session of Claude Code is started for the exam, and how its record is read. Starts nothing itself.
import { homedir } from "node:os";
import { join } from "node:path";

const TOOLS = ["Read", "Write", "Edit", "Glob", "Grep", "Bash"];

const SCRIPTS = ["typecheck", "lint", "build"];
/** The type-check, the checker and the build, in the ways agents write them. Joined commands are checked part by part. */
const COMMANDS = SCRIPTS.flatMap((name) => [`npm run ${name}`, `npm run ${name} *`, `npm run -s ${name}`, `npm run --silent ${name}`]);
for (const tool of ["tsc", "eslint", "vite build"]) {
  for (const by of ["npx ", "npx --no-install ", "./node_modules/.bin/", "node_modules/.bin/"]) COMMANDS.push(`${by}${tool}`, `${by}${tool} *`);
}

/**
 * The same scripts by `npm --prefix`, for the agent's own project and no other folder. There is no `*` after them:
 * a second `--prefix` there would choose another folder.
 */
function byPrefix(work) {
  return [work, `"${work}"`, `'${work}'`].flatMap((dir) => SCRIPTS.flatMap((name) => ["", "-s ", "--silent "].map((quiet) => `npm --prefix ${dir} run ${quiet}${name}`)));
}

/**
 * Only what a session needs is passed on. The variables of a session this runs inside would reach the agent
 * otherwise, and so would any secret in the shell. The CLAUDE_ and ANTHROPIC_ names are ways to sign in.
 */
export function childEnv(work, from = process.env) {
  const env = {};
  const keep = ["PATH", "HOME", "USER", "LOGNAME", "SHELL", "LANG", "LC_ALL", "TMPDIR", "ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "ANTHROPIC_BASE_URL", "CLAUDE_CONFIG_DIR", "CLAUDE_CODE_OAUTH_TOKEN"];
  for (const name of keep) if (from[name] !== undefined) env[name] = from[name];
  return {
    ...env,
    CLAUDE_CODE_DISABLE_AUTO_MEMORY: "1",
    // npm would write to the home folder, which the agent's commands cannot reach.
    npm_config_cache: join(work, "node_modules", ".npm-cache"),
    npm_config_userconfig: "/dev/null",
    npm_config_update_notifier: "false",
    npm_config_logs_max: "0",
  };
}

/** No plugins, skills, settings or connected servers of the person who runs the exam. */
const FRESH = ["--strict-mcp-config", "--no-session-persistence", "--disable-slash-commands", "--no-chrome"];

/**
 * `closed`: folders the agent must not read. Its own folder may be inside one of them. `deny`: what its tools may
 * not write, and `shut`: what the code it runs may not write either. Both are paths in its folder.
 */
export function agentArgs({ model, budget, work, closed, deny = [], shut = [] }) {
  const settings = {
    sandbox: {
      enabled: true,
      failIfUnavailable: true,
      autoAllowBashIfSandboxed: false,
      allowUnsandboxedCommands: false,
      // The rules below hold for the agent's own tools. Code it runs in a build is held by the sandbox only.
      filesystem: { denyRead: [homedir(), ...closed], allowRead: [work], ...(shut.length ? { denyWrite: shut.map((path) => join(work, path)) } : {}) },
      network: { allowedDomains: [] },
    },
  };
  return [
    "-p",
    ...["--model", model],
    ...["--output-format", "stream-json", "--verbose"],
    ...FRESH,
    // "project" is what lets the agent find the project note.
    ...["--setting-sources", "project"],
    ...["--permission-mode", "dontAsk"],
    ...["--tools", TOOLS.join(",")],
    // Whole paths ("//"): "./" would mean the folder the agent has moved to, and it could no longer write its own page.
    ...["--allowedTools", [`Read(/${work}/**)`, `Edit(/${work}/**)`, ...[...COMMANDS, ...byPrefix(work)].map((c) => `Bash(${c})`)].join(",")],
    ...["--disallowedTools", [`Edit(/${work}/node_modules/**)`, ...deny.map((path) => `Edit(/${work}/${path})`)].join(",")],
    ...["--settings", JSON.stringify(settings)],
    ...["--max-budget-usd", String(budget)],
  ];
}

export function judgeArgs({ model, budget }) {
  return [
    "-p",
    ...["--model", model],
    ...["--input-format", "stream-json", "--output-format", "stream-json", "--verbose"],
    ...FRESH,
    ...["--setting-sources", "project"],
    ...["--tools", ""],
    ...["--system-prompt", "You mark answers in an exam. Follow the instructions in the message exactly."],
    ...["--max-budget-usd", String(budget)],
  ];
}

/** The questions, then each picture with its name before it. */
export function judgeInput(questions, pictures) {
  const content = [{ type: "text", text: questions }];
  for (const { name, data } of pictures) {
    content.push({ type: "text", text: `Picture \`${name}\`:` });
    content.push({ type: "image", source: { type: "base64", media_type: "image/png", data: data.toString("base64") } });
  }
  return `${JSON.stringify({ type: "user", message: { role: "user", content } })}\n`;
}

/** A session's record, one JSON object a line. */
export function readStream(text) {
  const events = [];
  for (const line of text.split("\n")) {
    try {
      if (line.trim()) events.push(JSON.parse(line));
    } catch {
      // The last line of a session that was stopped may be cut.
    }
  }
  return { events, init: events.find((e) => e.type === "system" && e.subtype === "init"), result: events.findLast((e) => e.type === "result") };
}

/** What a session took, by its own record. */
export const spent = (stream) => ({
  model: Object.keys(stream.result?.modelUsage ?? {}).join(", "),
  seconds: Math.round((stream.result?.duration_ms ?? 0) / 1000),
  turns: stream.result?.num_turns ?? 0,
  outputTokens: stream.result?.usage?.output_tokens ?? 0,
  costUsd: stream.result?.total_cost_usd ?? 0,
});

/** No answer to mark: not signed in, out of allowance, or the service failed. The agent is not at fault. */
export function noSession(r, stream) {
  if (r.writeError) return `the session's record could not be written: ${r.writeError}`;
  if (r.timedOut) return null;
  if (!stream.result) return `no result (exit ${r.code}): ${r.stderr.trim().slice(-500)}`;
  if (stream.result.api_error_status || (stream.result.is_error && stream.result.subtype === "success")) return String(stream.result.result ?? stream.result.api_error_status).slice(0, 500);
  return null;
}

const blocks = (event) => (Array.isArray(event.message?.content) ? event.message.content : []);

const LINT = /\bnpm (?:--prefix (?:"[^"]*"|'[^']*'|\S+) )?run (?:-s |--silent )?lint\b|(?:npx (?:--no-install )?|\.bin\/)eslint\b/;

/**
 * npm saying that it did not start the checker: the folder has no such script or no package, or npx has no eslint.
 * Any line of its complaint counts, because agents cut the output with "tail" and the line with the reason goes first.
 */
const NOT_STARTED = /^npm (?:error|ERR!)/m;

/** What the agent saw the first time the checker ran for it, or null if it never ran. */
export function firstCheckerReport(stream) {
  const refused = new Set((stream.result?.permission_denials ?? []).map((d) => d.tool_use_id));
  const commands = new Map();
  for (const event of stream.events) {
    for (const block of blocks(event)) {
      if (block.type === "tool_use" && block.name === "Bash" && !refused.has(block.id)) commands.set(block.id, String(block.input?.command ?? ""));
      if (block.type !== "tool_result" || !commands.has(block.tool_use_id)) continue;
      const command = commands.get(block.tool_use_id);
      if (!LINT.test(command)) continue;
      const output = typeof block.content === "string" ? block.content : (block.content ?? []).map((c) => c.text ?? "").join("\n");
      const problems = output.match(/✖ (\d+) problems?/);
      const byRule = {};
      for (const m of output.matchAll(/^\s+\d+:\d+\s+(?:error|warning)\s.*?\s{2,}(\S+)\s*$/gm)) byRule[m[1]] = (byRule[m[1]] ?? 0) + 1;
      if (problems || Object.keys(byRule).length) {
        const reports = problems ? Number(problems[1]) : Object.values(byRule).reduce((x, y) => x + y, 0);
        return { state: "reports", reports, byRule, command, output };
      }
      // npm prints "> eslint ." when it starts the checker. Without that line the checker may never have run:
      // an earlier part of a joined command failed, or npm had a complaint of its own. Read the next one.
      if (!/^> eslint/m.test(output)) {
        if (/error TS\d+/.test(output) || NOT_STARTED.test(output)) continue;
        // `npm run -s` keeps its complaint to itself. A checker that fails says something.
        if (block.is_error && !output.replace(/^Exit code \d+$/m, "").trim()) continue;
      }
      return { state: block.is_error ? "unclear" : "clean", reports: block.is_error ? null : 0, byRule, command, output };
    }
  }
  return null;
}

/** What the session had, by its own record, and anything that should not have been there. */
export function isolation(stream, text, closed) {
  const { tools = [], mcp_servers = [], plugins = [], skills = [], memory_paths } = stream.init ?? {};
  const own = plugins.filter((p) => p.path !== "builtin").map((p) => p.name);
  const problems = [];
  if (!stream.init) problems.push("The session's record does not say what it started with.");
  const more = tools.filter((t) => !TOOLS.includes(t));
  if (more.length) problems.push(`It had more tools: ${more.join(", ")}.`);
  if (stream.init && stream.init.sandbox_enabled !== true) problems.push("Its commands did not run in the sandbox.");
  if (mcp_servers.length) problems.push(`It had connected servers: ${mcp_servers.map((s) => s.name).join(", ")}.`);
  if (own.length) problems.push(`It had plugins: ${own.join(", ")}.`);
  if (skills.length) problems.push(`It had skills: ${skills.join(", ")}.`);
  if (memory_paths && Object.keys(memory_paths).length) problems.push("It had a memory folder.");
  for (const dir of closed) if (text.includes(dir)) problems.push(`Its record names ${dir}.`);
  return { problems, builtInPlugins: plugins.length - own.length };
}
