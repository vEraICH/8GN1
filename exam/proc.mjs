// What the two runners share: programs started in their own process group, and where agents may work.
// No model is called from here.
import { spawn } from "node:child_process";
import { createWriteStream, existsSync, realpathSync } from "node:fs";
import { basename, dirname, join } from "node:path";

export const children = new Set();

export function stop(child, signal = "SIGTERM") {
  try {
    process.kill(-child.pid, signal);
  } catch {
    // Already gone.
  }
}

/**
 * Run a program without blocking the other runs. Its whole process group is stopped when time is up. `heard` gets
 * what it has printed so far, and a way to end it.
 */
export function start(file, argv, { cwd, env, input, to, minutes, began: told, heard }) {
  return new Promise((done) => {
    const began = Date.now();
    const child = spawn(file, argv, { cwd, env, detached: true, stdio: ["pipe", "pipe", "pipe"] });
    children.add(child);
    told?.(child);
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    let writeError = "";
    let killer;
    const record = to && createWriteStream(to);
    /** Asked to go; killed if it has not gone a little later. */
    const end = () => {
      stop(child);
      killer ??= setTimeout(() => stop(child, "SIGKILL"), 10_000);
    };
    // A session whose record cannot be kept is stopped: nothing could be shown for what it costs.
    record?.on("error", (error) => {
      writeError ||= error.message;
      end();
    });
    child.stdout.setEncoding("utf8").on("data", (text) => {
      stdout += text;
      heard?.(stdout, end);
      if (!writeError) record?.write(text);
    });
    child.stderr.setEncoding("utf8").on("data", (text) => (stderr += text));
    child.stdin.on("error", () => {});
    child.stdin.end(input ?? "");
    const timer = setTimeout(() => {
      timedOut = true;
      end();
    }, minutes * 60_000);
    let over = false;
    const finish = (code, problem = "") => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      clearTimeout(killer);
      children.delete(child);
      const result = { code: code ?? 1, stdout, stderr: stderr + problem, timedOut, writeError, ms: Date.now() - began };
      if (record && !writeError) record.end(() => done(result));
      else done(result);
    };
    child.on("error", (error) => finish(1, error.message));
    child.on("close", (code) => finish(code));
  });
}

/** The folder nearest to `dir` that exists, with links resolved. */
export function real(dir) {
  return existsSync(dir) ? realpathSync(dir) : join(real(dirname(dir)), basename(dir));
}

export function above(dir) {
  const list = [dir];
  while (dirname(list.at(-1)) !== list.at(-1)) list.push(dirname(list.at(-1)));
  return list;
}

/** What would reach an agent working under `temp`: an instruction file or a clone above it. "" if nothing would. */
export function notFresh(temp) {
  // Claude Code reads no instruction file in a folder of this name, and says so only in its own log.
  if (/\/(scratchpad|\.artifact-work)(\/|$)/.test(temp)) return `Agents work under ${temp}, and Claude Code does not read the project note in a scratchpad. Set TMPDIR to another folder.`;
  for (const dir of above(temp)) {
    for (const name of [".git", "CLAUDE.md", "CLAUDE.local.md", "AGENTS.md", ".claude"]) {
      if (existsSync(join(dir, name))) return `Agents work under ${temp}, and ${join(dir, name)} exists. An agent would not start fresh. Set TMPDIR to another folder.`;
    }
  }
  return "";
}

/** The line of an error that says something: not blank, and not Node's own trace. */
export const gist = (text) => text.split("\n").find((line) => /^(?!node:)\S/.test(line)) ?? text.slice(0, 200);

export const dollars = (value) => `$${value.toFixed(2)}`;
