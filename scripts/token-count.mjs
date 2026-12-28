#!/usr/bin/env node
// The tokens and the dollars of the Claude Code session this runs in, as JSON.
//
// It reads the records Claude Code keeps on the machine: ~/.claude/projects/<folder>/<session>.jsonl and,
// beside it, <session>/subagents/. It takes numbers, the model, the time and names, never the text of a message.
//
//   node scripts/token-count.mjs [--session <id>] [--since <time>]
//     prints the count of one session.
//   node scripts/token-count.mjs <version> --into <file.json> [--since <time> | --after <file.json>]
//                                [--put <file.json>]... [--missing <sentence>]...
//     puts the count into the record of a version, which `roadmap-progress --spend` draws.
//
// The numbers are private and this repository is public: never commit what this prints.
// How it goes together: .claude/skills/roadmap-progress/SKILL.md.
//
// Exit code: 0 with a count or a record, 2 when there is none.

import { existsSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

import { checkEntry, isSame, OUTSIDE, readSpend, REST, Stop, TOKENS } from "./roadmap-progress.mjs";

const FOLDER = join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude"), "projects");

/**
 * Dollars for one million tokens, in the order of TOKENS: input, cache write for 5 minutes, cache write
 * for 1 hour, cache read, output. Read them again on the page before changing the date.
 */
export const PRICES = {
  date: "2026-12-28",
  page: "https://platform.claude.com/docs/en/about-claude/pricing",
  models: {
    "claude-fable-5-2": { each: [8, 10, 16, 0.2, 40], fast: 2 },
    "claude-opus-5-6": { each: [4, 5, 8, 0.2, 20], fast: 2 },
    "claude-sonnet-5-6": { each: [2, 2.5, 4, 0.1, 10] },
    // A question longer than 100,000 tokens costs more.
    "claude-haiku-5-5": { each: [0.1, 0.125, 0.2, 0.01, 0.5], long: [0.5, 0.625, 1, 0.05, 2.5] },
  },
};
const LONG = 100_000;
const US_ONLY = 1.1; // for an answer that had to be made in the United States

/** The most expensive agents have a row of their own. An agent copies the record from page to page, so it stays short. */
const AGENTS_NAMED = 5;

/** The dollars of one answer, or null when the table cannot say. */
function dollarsOf({ model, speed, place, tokens }) {
  const price = PRICES.models[model.replace(/\[1m\]$/, "").replace(/-\d{8}$/, "")];
  const factor = speed === "fast" ? price?.fast : speed === "standard" ? 1 : undefined;
  if (!price || !factor) return null;
  const [input, write5m, write1h, read] = tokens;
  const each = price.long && input + write5m + write1h + read > LONG ? price.long : price.each;
  return (tokens.reduce((sum, n, i) => sum + n * each[i], 0) / 1e6) * factor * (place === "us" ? US_ONLY : 1);
}

/** The five numbers of one `usage`, in the order of TOKENS. */
function tokensOf(usage) {
  const written = usage.cache_creation_input_tokens ?? 0;
  const hour = usage.cache_creation?.ephemeral_1h_input_tokens ?? 0;
  return [usage.input_tokens ?? 0, usage.cache_creation?.ephemeral_5m_input_tokens ?? written - hour, hour, usage.cache_read_input_tokens ?? 0, usage.output_tokens ?? 0];
}

/** Adds answers up. `dollars` is null when no answer had a price. */
function sum(answers) {
  const total = { tokens: Object.fromEntries(TOKENS.map((kind) => [kind, 0])), dollars: null, noPrice: [] };
  for (const answer of answers) {
    TOKENS.forEach((kind, i) => (total.tokens[kind] += answer.tokens[i]));
    const dollars = dollarsOf(answer);
    if (dollars !== null) total.dollars = (total.dollars ?? 0) + dollars;
    else if (!total.noPrice.includes(answer.model)) total.noPrice.push(answer.model);
  }
  if (total.dollars !== null) total.dollars = Number(total.dollars.toFixed(6));
  return total;
}

/**
 * Reads one file of records into `answers`, a Map that the whole session shares: an answer stands on
 * several lines, and a copy of an agent's parent may stand in the agent's file. Gives the session's name,
 * if the file holds one, and how many lines could not be read.
 */
function readRecords(file, owner, answers) {
  let name;
  let broken = 0;
  const parents = new Map(); // of the calls that made a summary: the line before, or the model
  const add = (key, time, model, usage, tokens) => {
    if (!tokens.some(Boolean)) return;
    const had = answers.get(key);
    if (had) had.tokens = had.tokens.map((n, i) => Math.max(n, tokens[i]));
    else answers.set(key, { owner, time: Date.parse(time), model, speed: usage.speed ?? "standard", place: usage.inference_geo, tokens });
  };
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((text, i) => {
    if (!text.trim()) return;
    let line;
    try {
      line = JSON.parse(text);
    } catch {
      if (i < lines.length - 1) broken += 1; // the last line may still be being written
      return;
    }
    if (line.type === "custom-title") name = line.customTitle;
    if (line.type === "agent-name") name ??= line.agentName;

    // The call that makes a summary of a long session stands in a record of its own, with its model on
    // an earlier line.
    const { sent, came } = line.attachment ?? {};
    parents.set(line.uuid, sent?.model ? { model: sent.model } : { before: line.parentUuid });
    let from = parents.get(line.parentUuid);
    while (from?.before) from = parents.get(from.before);

    const usage = line.message?.usage ?? came?.usage;
    if (!usage) return;
    const model = line.message?.model ?? from?.model ?? "unknown model";
    const key = line.message?.id ?? came?.requestId ?? line.uuid;
    add(key, line.timestamp, model, usage, tokensOf(usage));
    // The tokens of a second model that was asked for advice are not in the numbers above.
    (usage.iterations ?? []).forEach((part, n) => {
      if (part.type === "advisor_message") add(`${key} ${n}`, line.timestamp, part.model ?? "unknown model", {}, tokensOf(part));
    });
  });
  return { name, broken };
}

const filesUnder = (dir) => (existsSync(dir) ? readdirSync(dir, { recursive: true }).map((file) => join(dir, file)) : []);

/** Counts one session. With `since`, it also says what the session had used before that time. */
export function countSession(id, { folder = FOLDER, since, now = new Date(), remote } = {}) {
  if (!id) throw new Stop("Which session this is could not be told. Give it with --session <id>.");
  const homes = existsSync(folder) ? readdirSync(folder).map((dir) => join(folder, dir)).filter((dir) => existsSync(join(dir, `${id}.jsonl`))) : [];
  if (!homes.length) throw new Stop(`There is no record of the session ${id} on this machine.`);

  const answers = new Map();
  const agents = new Map();
  let name;
  let broken = 0;
  const read = (file, owner) => {
    const found = readRecords(file, owner, answers);
    broken += found.broken;
    return found.name;
  };
  for (const home of homes) name = read(join(home, `${id}.jsonl`), null) ?? name;
  for (const file of homes.flatMap((home) => filesUnder(join(home, id, "subagents")))) {
    const agent = basename(file).match(/^agent-(.+)\.jsonl$/)?.[1];
    if (agent) {
      const about = file.replace(/\.jsonl$/, ".meta.json");
      let meta = {};
      try {
        meta = JSON.parse(readFileSync(about, "utf8"));
      } catch {
        // An agent without a name is still counted.
      }
      agents.set(agent, meta.description || meta.agentType || "An agent");
      read(file, agent);
    } else if (file.includes(`${sep}model-calls${sep}`) && /\.(jsonl|record)$/.test(file)) read(file, null);
  }

  const all = [...answers.values()];
  const count = (some) => ({ used: sum(some), before: since ? sum(some.filter((answer) => answer.time < since)) : null });
  const used = ({ used, before }) => (used.dollars ?? 0) - (before?.dollars ?? 0);
  const rows = [...agents]
    .map(([agent, called]) => ({ id: agent, name: called, ...count(all.filter((answer) => answer.owner === agent)) }))
    .filter((agent) => TOKENS.some((kind) => agent.used.tokens[kind]))
    .sort((a, b) => used(b) - used(a));
  // One more row for a single agent would save nothing.
  const rest = rows.length > AGENTS_NAMED + 1 ? new Set(rows.splice(AGENTS_NAMED).map((agent) => agent.id)) : null;
  if (rest) rows.push({ id: REST, name: `${rest.size} more agents`, ...count(all.filter((answer) => rest.has(answer.owner))) });
  const entry = {
    id,
    ...(remote && { remote }),
    name: name || "A session without a name",
    counted: now.toISOString(),
    ...count(all),
    agents: rows,
  };
  return { entry, broken };
}

// ---------------------------------------------------------------- the record of a version

/**
 * One count out of several of the same session. The newest wins, but one without dollars never replaces one with them.
 * What only another one knows is kept: the second id, what was used before this version, and the agents.
 */
function best(counts) {
  const has = (count) => count.used.dollars !== null;
  const sorted = counts.toSorted((a, b) => has(b) - has(a) || Date.parse(b.counted) - Date.parse(a.counted));
  const ids = sorted.flatMap(({ id, remote }) => [id, remote]).filter(Boolean);
  const inside = ids.find((id) => !OUTSIDE.test(id));
  const outside = ids.find((id) => OUTSIDE.test(id));
  return {
    ...sorted[0],
    id: inside ?? outside,
    ...(inside && outside && { remote: outside }),
    before: sorted.find((count) => count.before)?.before ?? null,
    agents: sorted.find((count) => count.agents.length)?.agents ?? [],
  };
}

/** Puts counts into the list. A session stands there once, and nothing is added up. */
export function merge(sessions, counts) {
  let list = [...sessions];
  for (const given of counts) {
    const at = list.findIndex((one) => isSame(one, given));
    if (at < 0) list.push(given);
    // It may stand there twice, once under each of its ids, when this count is the first that knows both.
    else {
      const one = best([given, ...list.filter((other) => isSame(other, given))]);
      list = list.flatMap((other, i) => (i === at ? [one] : isSame(other, given) ? [] : [other]));
    }
  }
  return list;
}

/** The first record of the next version: all that was used until now was used before it. */
const nextOf = ({ sessions }) =>
  sessions.map((session) => ({ ...session, before: session.used, agents: session.agents.map((agent) => ({ ...agent, before: agent.used })) }));

// ---------------------------------------------------------------- the command

const readFile = (file) => {
  try {
    return readFileSync(file, "utf8");
  } catch (error) {
    throw new Stop(`${file} could not be read: ${error.message}.`);
  }
};
const readTime = (text) => {
  // Without a zone the same words would be another moment on another machine.
  if (!/T.*(Z|[+-]\d\d:\d\d)$/.test(text) || Number.isNaN(Date.parse(text))) throw new Stop(`"${text}" is not a time with its zone, such as 2030-05-01T09:00:00+07:00.`);
  return Date.parse(text);
};

/** The command line. Gives the text to print, what to say beside it, and the exit code. */
export function main(args, { folder = FOLDER, env = process.env, now = new Date() } = {}) {
  try {
    let given;
    try {
      const text = { type: "string" };
      const many = { type: "string", multiple: true, default: [] };
      given = parseArgs({ args, allowPositionals: true, options: { session: text, since: text, into: text, after: text, put: many, missing: many } });
      const { into, after, put, missing } = given.values;
      if (given.positionals.length !== (into ? 1 : 0)) throw new Error(into ? "--into needs one version" : "a version needs --into");
      if (!into && (after || put.length || missing.length)) throw new Error("--after, --put and --missing need --into");
      if (into && !into.endsWith(".json")) throw new Error("the record's name ends in .json");
    } catch (error) {
      throw new Stop(`Not understood: ${error.message}. Use: token-count [--session <id>] [--since <time>], or token-count <version> --into <file.json>`);
    }
    const { session, since, into, after, put } = given.values;
    const id = session ?? env.CLAUDE_CODE_SESSION_ID;
    const remote = !session || session === env.CLAUDE_CODE_SESSION_ID ? (env.CLAUDE_CODE_REMOTE_SESSION_ID ?? env.CLAUDE_CODE_BRIDGE_SESSION_ID) : undefined;
    const json = (value) => JSON.stringify(value, null, 2);
    const lost = (count, name) => `${count} ${count === 1 ? "line" : "lines"} of ${name} could not be read, so its count may be too low.`;

    if (!into) {
      const { entry, broken } = countSession(id, { folder, now, remote, since: since && readTime(since) });
      return { text: json(entry), note: broken ? lost(broken, entry.name) : "", code: 0 };
    }

    const version = given.positionals[0].replace(/^v(?=\d)/, "");
    const old = existsSync(into) ? readSpend(readFile(into), into) : null;
    if (old && old.version !== version) throw new Stop(`${into} is the record of ${old.version}, not of ${version}.`);
    if (old && after) throw new Stop(`${into} is there already. --after only begins a record.`);
    const start = old?.since ?? since;
    if (!start) throw new Stop(`${into} is not there yet. Say when ${version} began, with --since.`);
    if (old && since && readTime(since) !== readTime(old.since)) throw new Stop(`${into} says that ${version} began at ${old.since}, not at ${since}.`);
    const from = readTime(start);

    const missing = [...given.values.missing];
    const counts = put.map((file) => {
      let entry;
      try {
        entry = JSON.parse(readFile(file));
      } catch (error) {
        if (error instanceof Stop) throw error;
        throw new Stop(`${file} is not JSON.`);
      }
      return checkEntry(entry, file);
    });
    try {
      const { entry, broken } = countSession(id, { folder, now, remote, since: from });
      counts.push(entry);
      if (broken) missing.push(lost(broken, entry.name));
    } catch (error) {
      if (!(error instanceof Stop)) throw error;
      missing.push(error.message);
    }
    const before = after ? nextOf(readSpend(readFile(after), after)) : (old?.sessions ?? []);
    const record = { version, since: start, prices: { date: PRICES.date, page: PRICES.page }, sessions: merge(before, counts), missing };
    const text = json(record);
    readSpend(text, into);
    writeFileSync(into, `${text}\n`);
    return { text: `The record of ${version} holds ${record.sessions.length} ${record.sessions.length === 1 ? "session" : "sessions"}.`, note: missing.join("\n"), code: 0 };
  } catch (error) {
    if (error instanceof Stop) return { text: "", note: error.message, code: 2 };
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const { text, note, code } = main(process.argv.slice(2));
  if (text) console.log(text);
  if (note) console.error(note);
  process.exitCode = code;
}
