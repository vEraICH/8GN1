#!/usr/bin/env node
// `pnpm roadmap-progress 0.2.0`: how far a version is, as one table in Markdown.
//
// The plan, docs/roadmap/<version>.md, says what the version holds. GitHub says how far each issue is.
// This file does all the counting, so that everybody gets the same answer. It only reads.
// How a plan is written: docs/roadmap/README.md.
//
// With `--page <file>` it also writes the same facts, from the same count, as one HTML page.
//
// Exit code: 0 with a table or the list of plans, 1 for a version without a plan, 2 when the plan or
// GitHub could not be read. It never prints a table with a hole in it.

import { execFile } from "node:child_process";
import { readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs, promisify } from "node:util";

const REPO = "repos/veraich/8gn1";
const ISSUE_PAGE = "https://github.com/veraich/8gn1/issues";
const PLANS = fileURLToPath(new URL("../docs/roadmap", import.meta.url));
const THEME = fileURLToPath(new URL("../packages/ui/src/styles/theme.css", import.meta.url));
const PER_PAGE = 100;

/** A failure with a plain sentence for the reader, and no stack. */
export class Stop extends Error {}

// ---------------------------------------------------------------- the plan

const HEADING = /^##\s+(.+?)(?:\s+\(#(\d+)\))?\s*$/;
const PIECE = /^- (.+): (no task yet|#\d+(?:, ?#\d+)*)\s*$/;

/** Reads the text of a plan. `file` is only for the messages. */
export function readPlan(text, file = "the plan") {
  const plan = { draft: null, parts: [], toDecide: [], named: new Set() };
  let pieces = null; // where the next piece goes; null before the first heading
  let outside = false; // under "Not in this version"

  text.split(/\r?\n/).forEach((line, i) => {
    const wrong = (why) => new Stop(`${file}, line ${i + 1}: ${why} See docs/roadmap/README.md.`);
    const heading = line.match(HEADING);
    if (heading) {
      const [, name, parent] = heading;
      if (/#\d/.test(name)) throw wrong("a part has one parent issue, written at the end as (#123).");
      outside = name.toLowerCase() === "not in this version";
      if (name.toLowerCase() === "to decide") pieces = plan.toDecide;
      else {
        pieces = [];
        if (!outside) plan.parts.push({ name, parent: parent ? Number(parent) : null, pieces });
      }
      if (parent) plan.named.add(Number(parent));
      return;
    }
    if (!pieces) {
      plan.draft ??= line.match(/^\W*(draft\b[^.*]*)/i)?.[1].trim() ?? null;
      return;
    }
    if (!/^\s*[-*+]\s/.test(line)) return; // other text is for people
    if (outside) {
      for (const [, number] of line.matchAll(/#(\d+)/g)) plan.named.add(Number(number));
      return;
    }
    const piece = line.match(PIECE);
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
 * `planned` holds every number that any plan names.
 */
export function count(plan, { issues, pulls, children, planned }) {
  // GitHub's list of issues also holds the pull requests.
  const known = new Map(issues.filter((issue) => !issue.pull_request).map((issue) => [issue.number, issue]));
  const unknown = [...plan.named].filter((number) => !known.has(number)).sort((a, b) => a - b);
  if (unknown.length) {
    const list = unknown.map((number) => `#${number}`).join(", ");
    throw new Stop(`The plan names ${list}, and GitHub has no such ${unknown.length === 1 ? "issue" : "issues"}. Correct the plan first.`);
  }
  const inReview = new Set(pulls.map((pull) => Number(pull.head.ref.match(/^task\/(\d+)-/)?.[1])));

  const look = (issue) => {
    if (isDone(issue)) return "done";
    if (isDropped(issue)) return "closed, not done";
    if (has(issue, "needs-decision")) return "decision needed";
    if (inReview.has(issue.number)) return "in review";
    if (has(issue, "claimed")) return "claimed";
    return "open";
  };

  const parts = plan.parts.map((part) => {
    const pieces = part.pieces.map(({ name, issues: numbers }) => {
      const states = numbers.map((number) => look(known.get(number)));
      const done = numbers.length > 0 && states.every((state) => state === "done");
      return {
        name,
        issues: numbers,
        issuesDone: states.filter((state) => state === "done").length,
        noTask: numbers.length === 0,
        done,
        // An issue is done, claimed or in review. A question that waits is not work.
        begun: !done && states.some((state) => ["done", "claimed", "in review"].includes(state)),
        states: [...new Set(states)].filter((state) => state !== "done" && state !== "open"),
      };
    });
    const done = pieces.filter((piece) => piece.done).length;
    const begun = pieces.some((piece) => piece.done || piece.begun);
    const group = done === pieces.length ? "Finished" : begun ? "Under way" : "Not started";
    return { name: part.name, parent: part.parent, total: pieces.length, done, group, pieces, left: pieces.filter((piece) => !piece.done) };
  });

  const inParts = new Set(plan.parts.flatMap((part) => part.pieces.flatMap((piece) => piece.issues)));
  const parents = plan.parts.filter((part) => part.parent);
  // The version's milestone is the one its parts' parent issues are in.
  const milestones = new Set(parents.map((part) => known.get(part.parent).milestone?.title).filter(Boolean));

  return {
    parts,
    total: parts.reduce((sum, part) => sum + part.total, 0),
    done: parts.reduce((sum, part) => sum + part.done, 0),
    noTask: parts.reduce((sum, part) => sum + part.left.filter((piece) => piece.noTask).length, 0),
    toDecide: plan.toDecide.filter((piece) => !piece.issues.length || piece.issues.some((number) => known.get(number).state === "open")),
    notNamed: parents.flatMap((part) =>
      children.get(part.parent).filter((child) => !plan.named.has(child.number) && !isDropped(child)).map((child) => ({ ...child, part: part.name })),
    ),
    dropped: [...inParts].map((number) => known.get(number)).filter(isDropped),
    milestones: [...milestones],
    inNoPlan: [...known.values()].filter((issue) => issue.state === "open" && milestones.has(issue.milestone?.title) && !planned.has(issue.number)),
  };
}

// ---------------------------------------------------------------- the output

const cell = (text) => text.replaceAll("|", "\\|");
const clock = (now) => `${now.toISOString().slice(0, 16).replace("T", " ")} UTC`;

/** What is said about an open piece, in few words: "1 of 2 done, in review". */
function pieceNotes(piece) {
  const notes = [...piece.states];
  if (piece.issues.length > 1 && piece.issuesDone > 0) notes.unshift(`${piece.issuesDone} of ${piece.issues.length} done`);
  return notes.join(", ");
}

function leftText(piece) {
  if (piece.noTask) return `**${cell(piece.name)}**`;
  const notes = pieceNotes(piece);
  return cell(piece.name) + (notes ? ` (${notes})` : "");
}

export function show(version, result, { draft, now }) {
  const out = [`**${version}: ${result.done} of ${result.total} pieces done.** ${result.noTask} ${result.noTask === 1 ? "has" : "have"} no task yet${result.noTask ? " (bold)" : ""}.`, ""];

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

  if (draft) out.push(`This plan still calls itself a draft: "${draft}".`, "");
  out.push(`Counted ${clock(now)}.`);
  return out.join("\n");
}

// ---------------------------------------------------------------- the page

const escape = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** Text from a plan or from GitHub, for HTML. A plan may put a file name between backticks. */
const words = (text) => escape(text).replace(/`([^`]+)`/g, "<code>$1</code>");

/** The page's colours are read from 8GN1's own theme, so that they never drift from it. */
const COLOURS = ["background", "surface", "surface-3", "border", "border-strong", "foreground", "foreground-2", "muted", "brand-accent", "accent-text", "success", "warning-bg", "warning-text", "ring"];
export function themeColours(css) {
  const read = (selector) => {
    const start = css.indexOf(`\n${selector} {`);
    const block = start < 0 ? "" : css.slice(start, css.indexOf("\n}", start));
    return COLOURS.map((name) => {
      const value = block.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1];
      if (!value) throw new Stop(`The theme has no colour --${name} under ${selector}, so the page could not be made.`);
      return `--${name}:${value}`;
    }).join(";");
  };
  return { light: read(":root"), dark: read('[data-theme="dark"]') };
}

const KINDS = [
  ["done", "Done"],
  ["begun", "In progress"],
  ["open", "Open"],
  ["none", "No task yet"],
];
const kind = (piece) => (piece.done ? "done" : piece.begun ? "begun" : piece.noTask ? "none" : "open");
const link = (number) => `<a href="${ISSUE_PAGE}/${number}">#${number}</a>`;

const style = ({ light, dark }) => `
:root{color-scheme:light;${light}}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){color-scheme:dark;${dark}}}
:root[data-theme="dark"]{color-scheme:dark;${dark}}
*{box-sizing:border-box;min-width:0}
html{font-size:93.75%}
body{margin:0;background:var(--background);color:var(--foreground);font:400 1rem/1.47 Inter,ui-sans-serif,system-ui,sans-serif;font-variant-numeric:tabular-nums;overflow-wrap:break-word}
main{max-width:760px;margin:0 auto;padding:24px 16px 40px}
h1,h2,h3,p,ul{margin:0;padding:0}
h1{font-size:1.125rem;line-height:1.42;font-weight:600}
h2{font-size:1rem;font-weight:600;margin:28px 0 8px}
h3{font-size:1rem;font-weight:600}
a{color:var(--accent-text);text-underline-offset:2px}
a:focus-visible,summary:focus-visible{outline:2px solid var(--brand-accent);outline-offset:2px;border-radius:4px}
h3 a{color:inherit;text-decoration:none}
h3 a:hover{text-decoration:underline}
code{font:inherit;background:var(--surface-3);border-radius:4px;padding:0 4px}
.total{font-size:1.5rem;line-height:1.25;font-weight:600;margin:4px 0 16px}
.key{display:flex;flex-wrap:wrap;gap:4px 16px;list-style:none;font-size:.875rem;color:var(--foreground-2)}
.key li{display:flex;align-items:center;gap:6px}
.draft{margin-top:16px;padding:8px 12px;border-radius:8px;background:var(--warning-bg);color:var(--warning-text);font-size:.875rem}
.card{background:var(--surface);border:1px solid var(--border);border-radius:12px}
.part{padding:12px 16px}
.part+.part{border-top:1px solid var(--border)}
.top{display:flex;justify-content:space-between;gap:16px}
.count{flex:none;color:var(--foreground-2)}
.cells{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}
.cell{flex:none;width:14px;height:14px;border-radius:4px;border:1px solid transparent}
.cell.done{background:var(--success)}
.cell.begun{background:var(--brand-accent)}
.cell.open{background:var(--surface-3);border-color:var(--border-strong)}
.cell.none{border:1px dashed var(--muted)}
summary{cursor:pointer;padding:8px 0;margin-bottom:-8px;font-size:.875rem;color:var(--muted)}
details[open] summary{margin-bottom:0}
.left{list-style:none;font-size:.875rem}
.left li{display:flex;gap:8px;padding:6px 0}
.left .cell{margin-top:3px}
.state{color:var(--muted)}
.notes{padding:4px 16px 4px 32px;font-size:.875rem;color:var(--foreground-2)}
.notes li{padding:6px 0}
.when{margin-top:16px;font-size:.875rem;color:var(--muted)}
`;

/** The same facts as `show`, from the same count, as one HTML page without a script. */
export function showPage(version, result, { draft, now, theme }) {
  const all = result.parts.flatMap((part) => part.pieces);
  const tally = (pieces) => KINDS.map(([id, name]) => [id, name, pieces.filter((piece) => kind(piece) === id).length]);

  const left = (piece) => {
    const about = [piece.issues.map(link).join(", "), piece.noTask ? "no task yet" : pieceNotes(piece)].filter(Boolean).join(", ");
    return `<li><span class="cell ${kind(piece)}" aria-hidden="true"></span><span>${words(piece.name)} <span class="state">${about}</span></span></li>`;
  };
  const row = (part) => `<section class="part">
<div class="top"><h3>${part.parent ? `<a href="${ISSUE_PAGE}/${part.parent}">${words(part.name)}</a>` : words(part.name)}</h3><span class="count">${part.done} of ${part.total}</span></div>
<div class="cells" role="img" aria-label="${tally(part.pieces).filter(([, , n]) => n).map(([, name, n]) => `${n} ${name.toLowerCase()}`).join(", ")}">${tally(part.pieces).map(([id, , n]) => `<span class="cell ${id}"></span>`.repeat(n)).join("")}</div>
${part.left.length ? `<details${part.group === "Under way" ? " open" : ""}><summary>What is left (${part.left.length})</summary><ul class="left">${part.left.map(left).join("")}</ul></details>` : ""}
</section>`;
  const groups = ["Under way", "Not started", "Finished"].map((group) => {
    const parts = result.parts.filter((part) => part.group === group);
    return parts.length ? `<h2>${group}</h2>\n<div class="card">${parts.map(row).join("\n")}</div>` : "";
  });

  const issues = (list) => list.map((issue) => issue.number).sort((a, b) => a - b).map(link).join(", ");
  const notes = [];
  if (result.toDecide.length) notes.push(`To decide, still open (${result.toDecide.length}): ${result.toDecide.map((piece) => [words(piece.name), ...piece.issues.map(link)].join(" ")).join("; ")}.`);
  if (result.notNamed.length) notes.push(`On GitHub under a part, but not in the plan: ${result.notNamed.map((child) => `${link(child.number)} ${words(child.title)} (${words(child.part)}, ${child.state === "open" ? "open" : "done"})`).join("; ")}.`);
  if (result.dropped.length) notes.push(`In the plan, but closed as not planned: ${issues(result.dropped)}. Their pieces count as not done.`);
  if (result.inNoPlan.length) notes.push(`Open in the milestone ${words(result.milestones.join(" and "))}, but in no plan (${result.inNoPlan.length}): ${issues(result.inNoPlan)}.`);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Roadmap ${escape(version)}</title>
<meta name="claude:search" content="How far version ${escape(version)} is: a progress table of the plan, one row for each part with a small cell for each piece, and what is left with links to the issues. A status page or release tracker to read, with nothing to fill in.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&amp;display=swap">
<style>${style(theme)}</style>
</head>
<body>
<main>
<h1>Roadmap ${escape(version)}</h1>
<p class="total">${result.done} of ${result.total} pieces done</p>
<ul class="key">${tally(all).map(([id, name, n]) => `<li><span class="cell ${id}" aria-hidden="true"></span>${name}: ${n}</li>`).join("")}</ul>
${draft ? `<p class="draft">This plan still calls itself a draft: "${words(draft)}".</p>` : ""}
${groups.filter(Boolean).join("\n")}
${notes.length ? `<h2>To look at</h2>\n<div class="card"><ul class="notes">${notes.map((note) => `<li>${note}</li>`).join("")}</ul></div>` : ""}
<p class="when">Counted ${clock(now)}.</p>
</main>
</body>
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

// ---------------------------------------------------------------- the command

/** Gives the text to print, the exit code and, with a table, the page. */
export async function roadmapProgress(version, { dir = PLANS, ask = askGitHub, now = () => new Date() } = {}) {
  const versions = readdirSync(dir)
    .map((name) => name.match(/^(\d+\.\d+\.\d+.*)\.md$/)?.[1])
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  const list = versions.length ? `Versions with a plan: ${versions.join(", ")}.` : "No version has a plan yet.";
  if (!version) return { text: `${list} Ask for one, for example: /roadmap-progress ${versions.at(-1) ?? "0.2.0"}`, code: 0 };
  if (!versions.includes(version)) return { text: `${version} is not planned yet. ${list}`, code: 1 };

  try {
    const plans = new Map(versions.map((v) => [v, readPlan(readFileSync(join(dir, `${v}.md`), "utf8"), `docs/roadmap/${v}.md`)]));
    const plan = plans.get(version);
    const parents = [...new Set(plan.parts.map((part) => part.parent).filter(Boolean))];
    // Oldest first, so that an issue opened during the count does not move the pages.
    // The plan's numbers are looked up in this list first: asking for the tasks of an unknown parent
    // would only say "Not Found".
    const [issues, pulls] = await Promise.all([
      askAll(ask, `${REPO}/issues?state=all&sort=created&direction=asc`, 5),
      askAll(ask, `${REPO}/pulls?state=open`),
    ]);
    const isKnown = new Set(issues.filter((issue) => !issue.pull_request).map((issue) => issue.number));
    const children = new Map(await Promise.all(parents.map(async (n) => [n, isKnown.has(n) ? await askAll(ask, `${REPO}/issues/${n}/sub_issues`) : []])));
    const planned = new Set([...plans.values()].flatMap((p) => [...p.named]));
    const result = count(plan, { issues, pulls, children, planned });
    const about = { draft: plan.draft, now: now() };
    return { text: show(version, result, about), code: 0, page: () => showPage(version, result, { ...about, theme: themeColours(readFileSync(THEME, "utf8")) }) };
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
      given = parseArgs({ args, allowPositionals: true, options: { page: { type: "string" } } });
      if (given.positionals.length > 1) throw new Error("more than one version");
    } catch (error) {
      throw new Stop(`Not understood: ${error.message}. Use: roadmap-progress <version> [--page <file>]`);
    }
    const { text, code, page } = await roadmapProgress(given.positionals[0]?.replace(/^v(?=\d)/, ""), options);
    if (page && given.values.page) {
      const html = page();
      try {
        writeFileSync(given.values.page, html);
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
