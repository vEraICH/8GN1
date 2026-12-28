#!/usr/bin/env node
// `pnpm roadmap-progress 0.2.0`: how far a version is, as one table in Markdown.
//
// The plan, docs/roadmap/<version>.md, says what the version holds. GitHub says how far each issue is.
// This file does all the counting, so that everybody gets the same answer. It only reads.
// How a plan is written: docs/roadmap/README.md.
//
// With `--page <file>` it also writes the same facts, from the same count, as one HTML page.
// With `--spend <file.json>` both end with what the version used so far, from scripts/token-count.mjs.
//
// Exit code: 0 with a table or the list of plans, 1 for a version without a plan, 2 when the plan or
// GitHub could not be read. It never prints a table with a hole in it.

import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs, promisify } from "node:util";

const NAME = "veraich/8gn1";
const REPO = `repos/${NAME}`;
const REPO_PAGE = "https://github.com/vEraICH/8GN1";
const PLANS = fileURLToPath(new URL("../docs/roadmap", import.meta.url));
const PER_PAGE = 100;

/** "0.2.x" is the plan for what follows 0.2.0 and has no number yet. Its pieces may have no task for a long time. */
const isLater = (version) => version.endsWith(".x");

/** A failure with a plain sentence for the reader, and no stack. */
export class Stop extends Error {}

// ---------------------------------------------------------------- the plan

const HEADING = /^##\s+(.+?)(?:\s+\(#(\d+)\))?\s*$/;
const PIECE = /^- (.+): (no task yet|#\d+(?:, ?#\d+)*)\s*$/;
// What only looks like one of the two. It stops the reading, because passing over it would lose a piece
// or a part, and nobody would see that. "#320" at the start of a line is words, not a heading.
const LIKE_HEADING = /^\s*#+(?!\d)/;
const UNDERLINE = /^\s*(?:=+|-{2,})\s*$/; // Markdown also makes a heading of a line with this under it
const LIKE_PIECE = /:\s*(?:#\d|no task\b)/i;
const LIST = /^\s*(?:[-*+–—•·]\s|[-–—•·][^\s-]|\d{1,2}[.)]\s)/;
const SPECIAL = /^\W*(to decide|not in this version)/i;

/** Reads the text of a plan. `file` is only for the messages. */
export function readPlan(text, file = "the plan") {
  const plan = { draft: null, parts: [], toDecide: [], named: new Set() };
  let pieces = null; // where the next piece goes; null before the first heading
  let outside = false; // under "Not in this version"

  text.split(/\r?\n/).forEach((line, i, lines) => {
    const wrong = (why) => new Stop(`${file}, line ${i + 1}: ${why} See docs/roadmap/README.md.`);
    const heading = line.match(HEADING);
    if (heading) {
      const [, name, parent] = heading;
      if (/#\d|[([]\s*\d+\s*[)\]]?$/.test(name)) throw wrong("a part has one parent issue, written at the end as (#123).");
      const special = name.match(SPECIAL)?.[1];
      if (special && special !== name) throw wrong(`this heading is written "## ${special}", and nothing after it.`);
      outside = name.toLowerCase() === "not in this version";
      if (name.toLowerCase() === "to decide") pieces = plan.toDecide;
      else {
        pieces = [];
        if (!outside) plan.parts.push({ name, parent: parent ? Number(parent) : null, pieces });
      }
      if (parent) plan.named.add(Number(parent));
      return;
    }
    const isTitle = !pieces && /^# /.test(line);
    if ((LIKE_HEADING.test(line) && !isTitle) || (UNDERLINE.test(line) && lines[i - 1]?.trim())) {
      throw wrong('a part has a heading of the second level, "## Name (#123)", and there is no other kind of heading.');
    }
    if (!pieces) {
      if (PIECE.test(line)) throw wrong("this piece stands under no part.");
      plan.draft ??= line.match(/^\W*(draft\b[^.*]*)/i)?.[1].trim() ?? null;
      return;
    }
    if (outside) {
      for (const [, number] of line.matchAll(/#(\d+)/g)) plan.named.add(Number(number));
      return;
    }
    const piece = line.match(PIECE);
    if (!piece && !LIST.test(line) && !LIKE_PIECE.test(line)) return; // other text is for people
    if (!piece) throw wrong('a piece is written as "- <what will exist>: #123" or "- <what will exist>: no task yet".');
    const issues = [...new Set([...piece[2].matchAll(/#(\d+)/g)].map((m) => Number(m[1])))];
    for (const number of issues) plan.named.add(number);
    pieces.push({ name: piece[1], issues });
  });

  if (!plan.parts.length) throw new Stop(`${file} has no parts. See docs/roadmap/README.md.`);
  const empty = plan.parts.find((part) => !part.pieces.length);
  if (empty) throw new Stop(`${file}: the part "${empty.name}" has no pieces. See docs/roadmap/README.md.`);
  return plan;
}

// ---------------------------------------------------------------- the counting

const isDone = (issue) => issue.state === "closed" && issue.state_reason === "completed";
const isDropped = (issue) => issue.state === "closed" && issue.state_reason !== "completed";
const has = (issue, label) => issue.labels.some((l) => l.name === label);

/**
 * Counts pieces, not issues: one issue may stand in two pieces.
 * `issues` and `pulls` are GitHub's own lists; `children` maps a parent's number to its sub-issues;
 * `planned` holds every number that any plan names. `elsewhere` holds the parents whose other tasks are
 * told about by another version, so this one does not.
 */
export function count(plan, { issues, pulls, children, planned, elsewhere = new Set() }) {
  // GitHub's list of issues also holds the pull requests.
  const known = new Map(issues.filter((issue) => !issue.pull_request).map((issue) => [issue.number, issue]));
  const unknown = [...plan.named].filter((number) => !known.has(number)).sort((a, b) => a - b);
  if (unknown.length) {
    const list = unknown.map((number) => `#${number}`).join(", ");
    throw new Stop(`The plan names ${list}, and GitHub has no such ${unknown.length === 1 ? "issue" : "issues"}. Correct the plan first.`);
  }
  // Only this repository's own branches: anybody can name a branch of a fork as they like.
  const own = pulls.filter((pull) => pull.head.repo?.full_name.toLowerCase() === NAME);
  const issuesOf = (some) => new Set(some.map((pull) => Number(pull.head.ref.match(/^task\/(\d+)-/)?.[1])));
  const inReview = issuesOf(own.filter((pull) => !pull.draft));
  const inDraft = issuesOf(own.filter((pull) => pull.draft)); // somebody works on it, and it waits for no review

  const readPiece = ({ name, issues: numbers }) => {
    const all = numbers.map((number) => known.get(number));
    const open = all.filter((issue) => issue.state === "open");
    return {
      name,
      issues: numbers.length,
      issuesDone: all.filter(isDone).length,
      issuesLeft: all.filter((issue) => !isDone(issue)).map((issue) => issue.number),
      noTask: numbers.length === 0,
      done: numbers.length > 0 && all.every(isDone),
      // How far its furthest issue is, and beside it whether one waits for an answer: both may be so.
      inHand: open.some((issue) => inReview.has(issue.number)) ? "in review" : open.some((issue) => has(issue, "claimed") || inDraft.has(issue.number)) ? "claimed" : null,
      decision: open.some((issue) => has(issue, "needs-decision")),
      dropped: all.some(isDropped),
    };
  };

  const parts = plan.parts.map((part) => {
    const pieces = part.pieces.map(readPiece);
    const done = pieces.filter((piece) => piece.done).length;
    // An issue is done, claimed or in review. A question that waits is not work.
    const begun = pieces.some((piece) => piece.issuesDone > 0 || piece.inHand);
    const group = done === pieces.length ? "Finished" : begun ? "Under way" : "Not started";
    return { name: part.name, parent: part.parent, total: pieces.length, done, group, pieces, left: pieces.filter((piece) => !piece.done) };
  });

  const inParts = new Set(plan.parts.flatMap((part) => part.pieces.flatMap((piece) => piece.issues)));
  const parents = plan.parts.filter((part) => part.parent && !elsewhere.has(part.parent));
  // The version's milestone is the one its parts' parent issues are in.
  const milestones = new Set(parents.map((part) => known.get(part.parent).milestone?.title).filter(Boolean));

  return {
    parts,
    total: parts.reduce((sum, part) => sum + part.total, 0),
    done: parts.reduce((sum, part) => sum + part.done, 0),
    noTask: parts.reduce((sum, part) => sum + part.left.filter((piece) => piece.noTask).length, 0),
    toDecide: plan.toDecide.filter((piece) => !piece.issues.length || piece.issues.some((number) => known.get(number).state === "open")).map(readPiece),
    notNamed: parents.flatMap((part) =>
      children.get(part.parent).filter((child) => !plan.named.has(child.number) && !isDropped(child)).map((child) => ({ ...child, part: part.name })),
    ),
    dropped: [...inParts].map((number) => known.get(number)).filter(isDropped),
    milestones: [...milestones],
    inNoPlan: [...known.values()].filter((issue) => issue.state === "open" && milestones.has(issue.milestone?.title) && !planned.has(issue.number)),
  };
}

// ---------------------------------------------------------------- the tokens and the cost

/** The kinds of token, in the order the prices have in scripts/token-count.mjs. */
export const TOKENS = ["input", "write5m", "write1h", "read", "output"];

const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const isWords = (value) => typeof value === "string" && value.trim() !== "";
const isTime = (value) => typeof value === "string" && /T.*(Z|[+-]\d\d:\d\d)$/.test(value) && !Number.isNaN(Date.parse(value));

/** The id of the row that holds the agents without a row of their own. */
export const REST = "the rest";

/** A session has an id of its own on the machine, and one that begins with "cse_" or "session_" outside it. */
export const OUTSIDE = /^(cse|session)_/;
const namesOf = ({ id, remote }) => [id, remote].filter(Boolean).map((name) => name.replace(OUTSIDE, ""));
export const isSame = (a, b) => namesOf(a).some((name) => namesOf(b).includes(name));

/** Checks the count of one session, and gives it back. `file` is only for the messages. */
export function checkEntry(entry, file) {
  const checkCount = (count, whose) => {
    const wrong = (why) => new Stop(`${file}: the count of ${whose} ${why}. See .claude/skills/roadmap-progress/SKILL.md.`);
    if (!isObject(count) || !isObject(count.tokens)) throw wrong("has no tokens");
    const kind = TOKENS.find((name) => !Number.isSafeInteger(count.tokens[name]) || count.tokens[name] < 0);
    if (kind) throw wrong(`has no whole number for "${kind}"`);
    if (count.dollars !== null && !(Number.isFinite(count.dollars) && count.dollars >= 0)) throw wrong("has dollars that are neither a number nor null");
    if (!Array.isArray(count.noPrice) || !count.noPrice.every(isWords)) throw wrong('has no list "noPrice"');
  };
  const checkOne = (one, whose) => {
    if (!isObject(one) || !isWords(one.id) || !isWords(one.name)) throw new Stop(`${file}: ${whose} has no id or no name.`);
    checkCount(one.used, one.name);
    if (one.before !== null) checkCount(one.before, `${one.name}, before this version,`);
  };
  checkOne(entry, "a session");
  if (!isTime(entry.counted)) throw new Stop(`${file}: ${entry.name} does not say when it was counted.`);
  if (!Array.isArray(entry.agents)) throw new Stop(`${file}: ${entry.name} has no list of agents. The list may be empty.`);
  for (const agent of entry.agents) checkOne(agent, `an agent of ${entry.name}`);
  return entry;
}

/** Reads the record of a version, as scripts/token-count.mjs writes it. */
export function readSpend(text, file) {
  let spend;
  try {
    spend = JSON.parse(text);
  } catch {
    throw new Stop(`${file} is not JSON.`);
  }
  if (!isObject(spend) || !isWords(spend.version) || !isTime(spend.since)) throw new Stop(`${file} does not say which version it is of, and since when.`);
  if (!isObject(spend.prices) || !isWords(spend.prices.date) || !/^https:\/\//.test(spend.prices.page)) throw new Stop(`${file} does not say where its prices are from.`);
  if (!Array.isArray(spend.sessions) || !Array.isArray(spend.missing) || !spend.missing.every(isWords)) throw new Stop(`${file} has no list of sessions, or no list of what is missing.`);
  spend.sessions.forEach((session, i) => {
    checkEntry(session, file);
    if (spend.sessions.slice(0, i).some((one) => isSame(one, session))) throw new Stop(`${file}: ${session.name} stands in it twice.`);
  });
  return spend;
}

const HOUR = 3_600_000;
const money = (dollars) => (dollars === null ? "no price" : dollars.toLocaleString("en-US", { style: "currency", currency: "USD" }));
const short = (n) => n.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 1 });
const list = (names) => names.join(", ");

/** What the section says, for the table and for the page: rows, and the lines under them. */
function spendFacts({ since, prices, sessions, missing }, now) {
  // What was used in this version: all of it, less what was used before. The kinds that make one column are added up
  // first: a tool that gives only totals does not tell a write for 5 minutes from one for an hour.
  const row = ({ name, used, before, ...rest }) => {
    const sum = (count, kinds) => kinds.reduce((all, kind) => all + (count?.tokens[kind] ?? 0), 0);
    const less = (...kinds) => Math.max(0, sum(used, kinds) - sum(before, kinds));
    return {
      ...rest,
      name: name.replace(/\s+/g, " ").trim(),
      // Of what was used before, the dollars may be unknown.
      whole: before === null || (before.dollars === null && !before.noPrice.length && sum(before, TOKENS) > 0),
      noPrice: used.noPrice,
      dollars: used.dollars === null ? null : Math.max(0, used.dollars - (before?.dollars ?? 0)),
      written: less("output"),
      fresh: less("input", "write5m", "write1h"),
      again: less("read"),
    };
  };
  const sorted = (rows) => rows.filter((one) => one.written + one.fresh + one.again > 0).sort((a, b) => (b.dollars ?? -1) - (a.dollars ?? -1) || b.written - a.written);

  /** The rows under a session: its own work, its agents, and those without a row of their own. They add up to it. */
  const under = (session) => {
    const agents = sorted(session.agents.map(row));
    if (!agents.length) return [];
    const own = (kind) => Math.max(0, session[kind] - agents.reduce((sum, one) => sum + one[kind], 0));
    const work = { name: "Its own work", dollars: session.dollars === null ? null : own("dollars"), written: own("written"), fresh: own("fresh"), again: own("again") };
    return [...sorted([work]), ...agents.filter((one) => one.id !== REST), ...agents.filter((one) => one.id === REST)];
  };
  const rows = sorted(sessions.map(row)).map((session) => ({ ...session, agents: under(session) }));
  const total = (kind) => rows.reduce((sum, one) => sum + one[kind], 0);
  const all = { name: "All", dollars: rows.every((one) => one.dollars === null) ? null : total("dollars"), written: total("written"), fresh: total("fresh"), again: total("again") };

  const old = rows.filter((one) => now - Date.parse(one.counted) > HOUR);
  const whole = rows.filter((one) => one.whole);
  // The model that has no price, or the session of which only the tokens are known.
  const noPrice = [...new Set(rows.flatMap((one) => (one.dollars === null && !one.noPrice.length ? [one.name] : one.noPrice)))];
  const notes = [
    rows.length && "Claude Code does not write down every call, so it may be a few percent low.",
    rows.some((one) => one.agents.length) && "The rows under a session add up to it.",
    old.length && `Not counted now, so this is their last count: ${list(old.map((one) => `${one.name} (${clock(new Date(one.counted))})`))}.`,
    whole.length && `Shown whole, also what was used before this version: ${list(whole.map((one) => one.name))}.`,
    noPrice.length && `Tokens without a price, not in the dollars: ${list(noPrice)}.`,
    missing.length && `Missing: ${missing.map((one) => one.trim().replace(/([^.!?])$/, "$1.")).join(" ")}`,
  ].filter(Boolean);
  return { rows, all, notes, prices, lead: rows.length ? `${money(all.dollars)} for this version so far` : "Nothing is counted for this version yet", since: `since ${clock(new Date(since))}, ${ZONE.said}` };
}

/** The section of the table. */
function showSpend(spend, now) {
  const { rows, all, notes, prices, lead, since } = spendFacts(spend, now);
  const line = (one, name) => `| ${name} | ${money(one.dollars)} | ${short(one.written)} | ${short(one.fresh)} | ${short(one.again)} |`;
  const out = ["## Tokens and cost", "", `**${lead}**, ${since}.`, ""];
  if (rows.length) {
    out.push("| Session | Dollars | Written | New text read | Text read again |", "|---|---|---|---|---|");
    for (const one of rows) out.push(line(one, `**${cell(one.name)}**`), ...one.agents.map((agent) => line(agent, `– ${cell(agent.name)}`)));
    out.push(line(all, "**All**"), "");
  }
  out.push([`This is the [list price](${prices.page}) of ${prices.date}, not a bill.`, ...notes].join(" "), "");
  return out;
}

// ---------------------------------------------------------------- the output

const cell = (text) => text.replaceAll("|", "\\|");
// The zone the time is said in. It is the same on every machine.
const ZONE = { timeZone: "Asia/Bangkok", said: "Bangkok time" };
const clock = (time) => {
  const two = "2-digit";
  const format = new Intl.DateTimeFormat("en-GB", { timeZone: ZONE.timeZone, hourCycle: "h23", year: "numeric", month: two, day: two, hour: two, minute: two });
  const { year, month, day, hour, minute } = Object.fromEntries(format.formatToParts(time).map((part) => [part.type, part.value]));
  return `${year}-${month}-${day} ${hour}:${minute}`;
};
const counted = (now) => `Counted from GitHub on ${clock(now)}, ${ZONE.said}`;

/** Said only of a piece with several issues, some of them done. */
const isPartDone = (piece) => piece.issues > 1 && piece.issuesDone > 0;

function leftText(piece) {
  if (piece.noTask) return `**${cell(piece.name)}**`;
  const notes = [
    isPartDone(piece) && `${piece.issuesDone} of ${piece.issues} done`,
    piece.inHand,
    piece.decision && "decision needed",
    piece.dropped && "closed, not done",
  ].filter(Boolean);
  return cell(piece.name) + (notes.length ? ` (${notes.join(", ")})` : "");
}

export function show(version, result, { draft, onDevelop, now, spend }) {
  const normal = result.noTask && isLater(version) ? ", which is normal in a plan for later" : "";
  const out = [`**${version}: ${result.done} of ${result.total} pieces done.** ${result.noTask} ${result.noTask === 1 ? "has" : "have"} no task yet${result.noTask ? " (bold)" : ""}${normal}.`, ""];

  out.push("| Part | Done | What is left |", "|---|---|---|");
  for (const group of ["Finished", "Under way", "Not started"]) {
    const parts = result.parts.filter((part) => part.group === group);
    if (parts.length) out.push(`| **${group}** | | |`);
    for (const part of parts) out.push(`| ${cell(part.name)} | ${part.done} of ${part.total} | ${part.left.map(leftText).join("; ") || "Nothing"} |`);
  }
  out.push("");

  const numbers = (issues) => issues.map((issue) => issue.number).sort((a, b) => a - b).map((number) => `#${number}`).join(", ");
  const notes = [];
  if (result.toDecide.length) notes.push(`- To decide, still open (${result.toDecide.length}): ${result.toDecide.map((piece) => piece.name).join("; ")}.`);
  if (result.notNamed.length) notes.push(`- On GitHub under a part, but not in the plan: ${result.notNamed.map((child) => `#${child.number} ${child.title} (${child.part}, ${child.state === "open" ? "open" : "done"})`).join("; ")}.`);
  if (result.dropped.length) notes.push(`- In the plan, but closed as not planned: ${numbers(result.dropped)}. Their pieces count as not done.`);
  if (result.inNoPlan.length) notes.push(`- Open in the milestone ${result.milestones.join(" and ")}, but in no plan (${result.inNoPlan.length}): ${numbers(result.inNoPlan)}.`);
  if (notes.length) out.push(...notes, "");

  if (!onDevelop) out.push("The plan in this folder is not the one on `develop`: it is older, or has changes of its own. These numbers follow the one in this folder.", "");
  if (draft) out.push(`This plan still calls itself a draft: "${draft}".`, "");
  if (spend) out.push(...showSpend(spend, now));
  out.push(`${counted(now)}.`);
  return out.join("\n");
}

// ---------------------------------------------------------------- the page

const escape = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** Text from a plan or from GitHub, for HTML. A plan may put a file name between backticks. */
const words = (text) => escape(text.replaceAll("`", ""));

// The four kinds of piece, in the order they are drawn, and what the page calls them.
const KINDS = [
  ["done", "done"],
  ["hand", "in review or taken"],
  ["open", "waiting, with a task"],
  ["none", "no task yet"],
];
const kind = (piece) => (piece.done ? "done" : piece.inHand ? "hand" : piece.noTask ? "none" : "open");
/** The pieces by kind: `[id, name, pieces]` for each of the four. */
const byKind = (pieces) => KINDS.map(([id, name]) => [id, name, pieces.filter((piece) => kind(piece) === id)]);

const square = (id) => `<i class="${id}"></i>`;
/** One square for each piece. The numbers beside them say the same, so a screen reader passes over them. */
const squares = (pieces) => `<div class="cells" aria-hidden="true">${byKind(pieces).map(([id, , some]) => square(id).repeat(some.length)).join("")}</div>`;
const links = (numbers) => numbers.map((number) => `<a href="${REPO_PAGE}/issues/${number}">#${number}</a>`).join(" ");

// 8GN1's own colours and type (packages/ui/src/styles/theme.css), written out because the page stands
// alone. The owner approved this look on 28 December 2026.
const LIGHT = "color-scheme:light;--bg:#EFF0F0;--card:#fff;--band:#F4F5F5;--line:#EAEBEB;--edge:#8A9093;--ink:#1D1F20;--soft:#4E5355;--hand:#6E4FD4;--hand-text:#5A41AE;--warn:#8F5A00";
const DARK = "color-scheme:dark;--bg:#0E0F10;--card:#141515;--band:#181A1B;--line:#222425;--edge:#767C7F;--ink:#E4E6E7;--soft:#B9BDBF;--hand:#9B82EE;--hand-text:#BFAEF5;--warn:#F5B21B";
const STYLE = `
:root{${LIGHT}}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){${DARK}}}
:root[data-theme="dark"]{${DARK}}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 Inter,ui-sans-serif,system-ui,sans-serif;overflow-x:clip;overflow-wrap:anywhere}
main{max-width:1080px;margin:auto;padding:28px 16px 56px}
.name{font:600 18px "Space Grotesk",Inter,sans-serif;margin:0 0 20px}
h1{font-size:clamp(32px,6vw,48px);line-height:1.08;font-weight:600;letter-spacing:-.02em;margin:0 0 10px;text-wrap:balance}
h2{font-size:22px;line-height:1.25;font-weight:600;margin:36px 0 6px}
p{margin:0 0 20px;color:var(--soft);max-width:66ch}
a{color:inherit;text-decoration:underline;text-decoration-color:var(--edge);text-underline-offset:3px}
a:focus-visible{outline:2px solid var(--hand);outline-offset:2px;border-radius:3px}
i{display:inline-block;width:12px;height:12px;border-radius:3px;border:1.5px solid var(--edge);flex:none}
i.done{background:var(--ink);border-color:var(--ink)}
i.hand{background:var(--hand);border-color:var(--hand)}
i.none{border-style:dashed;border-color:var(--warn)}
.cells{display:flex;flex-wrap:wrap;gap:4px}
.big{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:18px;margin-bottom:28px}
.big .cells{display:grid;grid-template-columns:repeat(auto-fill,minmax(22px,1fr));gap:5px}
.big .cells i{width:auto;height:auto;aspect-ratio:1;border-radius:5px}
.key{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 16px;list-style:none;margin:18px 0 0;padding:0;font-size:15px;color:var(--soft)}
.key b{display:flex;align-items:center;gap:8px;font-size:24px;line-height:1.2;font-weight:600;color:var(--ink)}
table{width:100%;border-collapse:separate;border-spacing:0;background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden}
th,td{text-align:start;vertical-align:top;padding:14px 16px;border-top:1px solid var(--line)}
thead th{font-size:14px;font-weight:500;color:var(--soft);border:0}
tbody th{font-weight:600;width:27%}
.group th{background:var(--band);font-size:14px;font-weight:500;color:var(--soft);padding-block:9px;width:auto}
.count{width:23%}
.count b{display:block;font-weight:600;font-variant-numeric:tabular-nums;margin-bottom:7px}
ul{list-style:none;margin:0;padding:0}
td li,.decide li{display:flex;gap:10px;padding:3px 0;font-size:15px}
li>i{margin-top:5px}
em{font-style:normal;font-weight:500;white-space:nowrap;color:var(--warn)}
em.hand{color:var(--hand-text)}
small{font-size:14px;color:var(--soft)}
.decide{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 16px}
footer{margin-top:28px;font-size:14px;color:var(--soft)}
footer div{margin-bottom:8px}
@media (max-width:640px){
.key{grid-template-columns:1fr 1fr}
thead{display:none}
table,tbody{display:block}
tr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 12px;padding:14px 16px;border-top:1px solid var(--line)}
tbody:first-of-type .group{border-top:0}
tbody th,td{display:block;border:0;padding:0;width:auto}
td:last-child,.count .cells{grid-column:1/-1}
.count{display:contents}
.count b{margin:0}
.group{background:var(--band);padding-block:9px}
.group th{grid-column:1/-1;padding:0}
}
`;

// In a plan for later, "no task yet" is not a warning, so it does not have the colour of one.
const LATER_STYLE = "i.none{border-color:var(--edge)}\n";

// Only in a page with the section "Tokens and cost".
const SPEND_STYLE = `.spend tbody th{width:40%}
.spend td,.spend thead th+th{text-align:end;white-space:nowrap;font-variant-numeric:tabular-nums}
.spend td:nth-child(2){font-weight:600}
.spend .agent th,.spend .agent td{font-weight:400;font-size:15px;color:var(--soft);padding-block:7px;border-top:0}
.spend .agent th{padding-inline-start:32px}
.spend tr:has(+.agent)>*{padding-bottom:7px}
.spend .all>*{background:var(--band)}
.spend td small{display:none}
.under{margin:12px 0 0;font-size:14px}
.day{white-space:nowrap}
@media (max-width:640px){
.spend tr{grid-template-columns:minmax(0,4fr) minmax(0,5fr) minmax(min-content,4fr);gap:4px 8px}
.spend tbody:first-of-type tr:first-child{border-top:0}
.spend tbody th{grid-column:1/3;width:auto}
.spend td:nth-child(2){text-align:end}
.spend td:nth-child(n+3){grid-column:auto;text-align:start;font-size:14px;color:var(--soft)}
.spend td small{display:block}
.spend .agent{border-top:0;padding-block:2px 10px}
.spend .agent th,.spend .agent td{padding:0}
.spend .agent :is(th,td:nth-child(3)){padding-inline-start:12px}
.spend .agent small{display:none}
.spend .all{background:var(--band)}
}
`;

/** The record itself, which the next count begins with. It stands at the end of the page, where an agent finds it. */
const spendRecord = (spend) => `<script type="application/json" id="spend">${JSON.stringify(spend).replaceAll("<", "\\u003c")}</script>
`;

/** The section of the page. */
function spendSection(spend, now) {
  const { rows, all, notes, prices, lead, since } = spendFacts(spend, now);
  const line = (one, kind) => `<tr${kind ? ` class="${kind}"` : ""}><th scope="row">${words(one.name)}</th><td>${money(one.dollars)}</td>${[["written", one.written], ["new text read", one.fresh], ["read again", one.again]].map(([label, n]) => `<td><small>${label}</small>${short(n)}</td>`).join("")}</tr>`;
  const table = `<table class="spend">
<thead><tr><th scope="col">Session</th><th scope="col">Dollars</th><th scope="col">Written</th><th scope="col">New text read</th><th scope="col">Text read again</th></tr></thead>
${rows.map((one) => `<tbody>${[line(one), ...one.agents.map((agent) => line(agent, "agent"))].join("\n")}</tbody>`).join("\n")}
<tbody>${line(all, "all")}</tbody>
</table>`;
  return `<section>
<h2>Tokens and cost</h2>
<p>${lead}, ${since.replace(/\d+-\d+-\d+/, '<span class="day">$&</span>')}.</p>
${rows.length ? table : ""}
<p class="under">This is the <a href="${escape(prices.page)}">list price</a> of ${escape(prices.date)}, not a bill. ${notes.map(words).join(" ")}</p>
</section>
`;
}

/** The same facts as `show`, from the same count, as one HTML page. Nothing in it runs. */
export function showPage(version, result, { draft, now, spend }) {
  const v = escape(version);
  const later = isLater(version);
  const all = result.parts.flatMap((part) => part.pieces);

  const left = (piece) => {
    const said = [
      words(piece.name),
      piece.inHand && `<em class="hand">${piece.inHand === "claimed" ? "taken" : piece.inHand}</em>`,
      piece.decision && "<em>needs your decision</em>",
      piece.dropped && "<em>closed, not done</em>",
      piece.noTask && (later ? "<small>no task yet</small>" : "<em>no task yet</em>"),
      links(piece.issuesLeft),
      isPartDone(piece) && `<small>${piece.issuesDone} of ${piece.issues} tasks done</small>`,
    ];
    return `<li>${square(kind(piece))}<span>${said.filter(Boolean).join(" ")}</span></li>`;
  };
  const row = (part) => {
    const name = part.parent ? `<a href="${REPO_PAGE}/issues/${part.parent}">${words(part.name)}</a>` : words(part.name);
    const items = byKind(part.left).flatMap(([, , pieces]) => pieces.map(left));
    return `<tr class="part"><th scope="row"><span>${name}</span></th><td class="count"><b>${part.done} of ${part.total}</b>${squares(part.pieces)}</td><td>${items.length ? `<ul>${items.join("")}</ul>` : "Nothing left"}</td></tr>`;
  };
  // What moves comes first here: the page is long on a phone.
  const groups = ["Under way", "Not started", "Finished"].map((group) => {
    const parts = result.parts.filter((part) => part.group === group);
    return parts.length ? `<tbody><tr class="group"><th colspan="3" scope="rowgroup">${group}</th></tr>\n${parts.map(row).join("\n")}</tbody>` : "";
  });

  const lead = [
    result.noTask === 1 && `1 piece has no task yet${later ? "." : ", so nobody can start it."}`,
    result.noTask > 1 && `${result.noTask} pieces have no task yet${later ? "." : ", so nobody can start them."}`,
    result.noTask > 0 && later && "That is normal in a plan for later.",
    draft && "The plan is still a draft.",
  ].filter(Boolean);

  const waits = result.toDecide.length;
  const decide = `<h2>To decide</h2>
<p>${waits === 1 ? "1 bug or question that no part holds. It is not counted above." : `${waits} bugs and questions that no part holds. They are not counted above.`}</p>
<ul class="decide">${result.toDecide.map((piece) => `<li>${square("open")}<span>${words(piece.name)} ${links(piece.issuesLeft)}</span></li>`).join("\n")}</ul>`;

  const numbers = (issues) => links(issues.map((issue) => issue.number).sort((a, b) => a - b));
  const notes = result.notNamed.map((child) => `On GitHub under ${words(child.part)}, but not in the plan: ${words(child.title)} (${child.state === "open" ? "open" : "done"}) ${links([child.number])}`);
  if (result.dropped.length) notes.push(`In the plan, but closed as not planned: ${numbers(result.dropped)}`);
  if (result.inNoPlan.length) notes.push(`Open in the milestone ${words(result.milestones.join(" and "))}, but in no plan: ${numbers(result.inNoPlan)}`);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Roadmap ${v}</title>
<meta name="claude:search" content="Progress of 8GN1 version ${v}: each part of the plan with how many of its pieces are done and what is left, linked to GitHub issues. A read-only status table with small squares for each piece. Also called a roadmap, release tracker or progress report.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&amp;family=Space+Grotesk:wght@600&amp;display=swap">
<style>${STYLE}${later ? LATER_STYLE : ""}${spend ? SPEND_STYLE : ""}</style>
</head>
<body>
<main>
<div class="name">8GN1 ${v}</div>
<h1>${result.done} of ${result.total} pieces are done</h1>
${lead.length ? `<p>${lead.join(" ")}</p>` : ""}
<section class="big" aria-label="All pieces">${squares(all)}<ul class="key">${byKind(all).map(([id, name, pieces]) => `<li><b>${square(id)}${pieces.length}</b>${name}</li>`).join("")}</ul></section>
<table>
<thead><tr><th scope="col">Part</th><th scope="col">Done</th><th scope="col">What is left</th></tr></thead>
${groups.filter(Boolean).join("\n")}
</table>
${waits ? decide : ""}
${spend ? spendSection(spend, now) : ""}<footer>${notes.map((note) => `<div>${note}</div>`).join("\n")}${counted(now)}, against the <a href="${REPO_PAGE}/blob/develop/docs/roadmap/${v}.md">plan for ${v}</a>. Pieces are not of equal size.</footer>
</main>
${spend ? spendRecord(spend) : ""}</body>
</html>
`;
}

// ---------------------------------------------------------------- GitHub

const run = promisify(execFile);

/** One request, through `gh api`. REST only: GraphQL is refused on the cloud machines. */
async function askGitHub(path) {
  let stdout;
  try {
    ({ stdout } = await run("gh", ["api", path], { maxBuffer: 64 * 1024 * 1024, timeout: 30_000 }));
  } catch (error) {
    if (error.code === "ENOENT") throw new Stop("The command gh is not installed, so GitHub could not be asked. Nothing was counted.");
    const why = error.killed ? "no answer in 30 seconds" : (error.stderr || error.message).trim().split("\n").pop();
    throw new Stop(`GitHub could not be asked (${path}): ${why}. Nothing was counted.`);
  }
  try {
    return JSON.parse(stdout);
  } catch {
    throw new Stop(`GitHub's answer could not be read (${path}). Nothing was counted.`);
  }
}

/**
 * A whole list, page by page until a page is short: `gh api --paginate` can stop after the first page
 * and not say so. `atOnce` pages are asked for together.
 */
export async function askAll(ask, path, atOnce = 1) {
  const all = [];
  for (let first = 1; ; first += atOnce) {
    const pages = await Promise.all(
      Array.from({ length: atOnce }, (_, i) => ask(`${path}${path.includes("?") ? "&" : "?"}per_page=${PER_PAGE}&page=${first + i}`)),
    );
    if (!pages.every(Array.isArray)) throw new Stop(`GitHub did not answer with a list (${path}). Nothing was counted.`);
    const short = pages.findIndex((page) => page.length < PER_PAGE);
    if (short >= 0 && pages.slice(short + 1).some((page) => page.length)) throw new Stop(`GitHub's list came with a hole in it (${path}). Nothing was counted. Try again.`);
    all.push(...pages.flat());
    if (short >= 0) return all;
  }
}

/** The name git gives to a file's content. GitHub lists it too, so two texts are compared without a download. */
function gitHash(text) {
  const content = Buffer.from(text.replaceAll("\r\n", "\n")); // git on Windows may write the line ends another way
  return createHash("sha1").update(`blob ${content.length}\0`).update(content).digest("hex");
}

// ---------------------------------------------------------------- the command

/** Gives the text to print, the exit code and, with a table, the page. */
export async function roadmapProgress(version, { dir = PLANS, ask = askGitHub, now = () => new Date(), spend } = {}) {
  const versions = readdirSync(dir)
    .map((name) => name.match(/^(\d+\.\d+\.(?:\d+.*|x))\.md$/)?.[1])
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true })); // "x" comes after every number
  const list = versions.length ? `Versions with a plan: ${versions.join(", ")}.` : "No version has a plan yet.";
  if (!version) return { text: `${list} Ask for one, for example: /roadmap-progress ${versions.findLast((v) => !isLater(v)) ?? versions.at(-1) ?? "0.2.0"}`, code: 0 };
  if (!versions.includes(version)) return { text: `${version} is not planned yet. ${list}`, code: 1 };

  try {
    const read = (v) => readFileSync(join(dir, `${v}.md`), "utf8");
    const plans = new Map(versions.map((v) => [v, readPlan(read(v), `docs/roadmap/${v}.md`)]));
    const plan = plans.get(version);
    const parents = [...new Set(plan.parts.map((part) => part.parent).filter(Boolean))];
    // Oldest first, so that an issue opened during the count does not move the pages.
    // The plan's numbers are looked up in this list first: asking for the tasks of an unknown parent
    // would only say "Not Found".
    const [issues, pulls, files] = await Promise.all([
      askAll(ask, `${REPO}/issues?state=all&sort=created&direction=asc`, 5),
      askAll(ask, `${REPO}/pulls?state=open`),
      ask(`${REPO}/contents/docs/roadmap?ref=develop`),
    ]);
    if (!Array.isArray(files)) throw new Stop("GitHub did not answer with the plans on develop. Nothing was counted.");
    const onDevelop = files.some((file) => file.name === `${version}.md` && file.sha === gitHash(read(version)));
    const isKnown = new Set(issues.filter((issue) => !issue.pull_request).map((issue) => issue.number));
    const children = new Map(await Promise.all(parents.map(async (n) => [n, isKnown.has(n) ? await askAll(ask, `${REPO}/issues/${n}/sub_issues`) : []])));
    const planned = new Set([...plans.values()].flatMap((p) => [...p.named]));
    // A plan for later shares parents with the version being built. That version tells what is missing under them.
    const numbered = isLater(version) ? versions.filter((v) => !isLater(v)) : [];
    const elsewhere = new Set(numbered.flatMap((v) => plans.get(v).parts.map((part) => part.parent)));
    const result = count(plan, { issues, pulls, children, planned, elsewhere });
    const about = { draft: plan.draft, onDevelop, now: now(), spend };
    const page = () => {
      // The page says that it follows the plan on `develop`, and links to it.
      if (!onDevelop) throw new Stop(`The plan for ${version} in this folder is not the one on develop, so no page was made. Bring the folder up to date, or run the command without --page to see the table.`);
      return showPage(version, result, about);
    };
    return { text: show(version, result, about), code: 0, page };
  } catch (error) {
    if (error instanceof Stop) return { text: error.message, code: 2 };
    throw error;
  }
}

/** The command line. The page is written only when there is a table. */
export async function main(args, options) {
  try {
    let given;
    try {
      given = parseArgs({ args, allowPositionals: true, options: { page: { type: "string" }, spend: { type: "string" } } });
      if (given.positionals.length > 1) throw new Error("more than one version");
    } catch (error) {
      throw new Stop(`Not understood: ${error.message}. Use: roadmap-progress <version> [--page <file>] [--spend <file.json>]`);
    }
    const file = given.values.page;
    // The file is replaced without a question, so a slip must not reach another kind of file.
    if (file !== undefined && !file.endsWith(".html")) throw new Stop(`The page is written only to a file whose name ends in .html, not to "${file}".`);
    const version = given.positionals[0]?.replace(/^v(?=\d)/, "");
    const record = given.values.spend;
    let spend;
    if (record !== undefined) {
      let content;
      try {
        content = readFileSync(record, "utf8");
      } catch (error) {
        throw new Stop(`${record} could not be read: ${error.message}.`);
      }
      spend = readSpend(content, record);
      if (spend.version !== version) throw new Stop(`${record} is the record of ${spend.version}, not of ${version ?? "any version you asked for"}.`);
    }
    const { text, code, page } = await roadmapProgress(version, { ...options, spend });
    if (page && file !== undefined) {
      const html = page();
      try {
        writeFileSync(file, html);
      } catch (error) {
        throw new Stop(`The page could not be written: ${error.message}.`);
      }
    }
    return { text, code };
  } catch (error) {
    if (error instanceof Stop) return { text: error.message, code: 2 };
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const { text, code } = await main(process.argv.slice(2));
  (code === 2 ? console.error : console.log)(text);
  process.exitCode = code;
}
