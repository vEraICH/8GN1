// The reading and the counting of `roadmap-progress`, on a made-up plan and made-up answers. No network.
// Run: pnpm roadmap-progress:test
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { askAll, main, readPlan, roadmapProgress, Stop } from "./roadmap-progress.mjs";

const PLAN = `# Plan: 1.0.0

**Draft of 1 May 2030.** Still to be corrected.

## Doors (#1)

#999 stands first in these words for people, and #998 last.
They say: nothing to count - 12. of them, see #997

- A door: #11
- A handle, and a lock: with a key: #12, #13

## Windows (#2)

- Glass | frame: #14, #15, #16
- A window that opens: #12
- A shutter: #17
- A blind: #18
- A curtain: #19
- A sill: no task yet
- A latch: #20

## Garden

- A tree: #21
- A pond: no task yet

## To decide

- The colour of the roof: #22
- The colour of the wall: #23
- The colour of the gate: no task yet

## Not in this version

- A second house: #24
- A boat, some day
`;

const issue = (number, state = "open", more = {}) => ({
  number,
  title: `Issue ${number}`,
  state: state === "open" ? "open" : "closed",
  state_reason: state === "open" ? null : state,
  labels: (more.labels ?? []).map((name) => ({ name })),
  milestone: { title: more.milestone ?? "Phase 9" },
  ...(more.pull ? { pull_request: {} } : {}),
});
const pull = (number, ref, { draft = false, state = "open", from = "vEraICH/8GN1" } = {}) => ({ number, state, draft, head: { ref, repo: from && { full_name: from } } });

const ISSUES = [
  issue(1), issue(2),
  issue(11, "completed"), issue(12, "completed"), issue(13, "completed"),
  issue(14, "completed"), issue(15, "completed"), issue(16, "open", { labels: ["claimed"] }),
  issue(17, "open", { labels: ["claimed"] }), // and in review, below
  issue(18, "open", { labels: ["needs-decision"] }),
  issue(19, "not_planned"),
  issue(20),
  issue(21, "open", { labels: ["needs-decision"] }),
  issue(22), issue(23, "completed"), issue(24),
  issue(30), issue(31, "completed"), issue(32, "not_planned"), // under a part, not in the plan
  issue(40), issue(41, "completed"), issue(42, "open", { milestone: "Phase 8" }), // in no plan
  issue(50, "open", { pull: true }),
];
const GITHUB = {
  issues: ISSUES,
  pulls: [pull(50, "task/17-shutter"), pull(51, "release/20-latch"), pull(52, "task/200-other")],
  children: { 1: [11, 12, 13, 31, 32], 2: [14, 15, 16, 30] },
};

const folders = [];
after(() => folders.forEach((dir) => rmSync(dir, { recursive: true })));
function plans(files) {
  const dir = mkdtempSync(join(tmpdir(), "roadmap-"));
  folders.push(dir);
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
  return dir;
}

const sha = (text) => createHash("sha1").update(`blob ${Buffer.byteLength(text)}\0${text}`).digest("hex");

/** GitHub, made up: the same paths, the same pages, the same choice of states. `plan` is the one on develop. */
function answers({ issues, pulls, children }, plan = PLAN) {
  return async (path) => {
    const url = new URL(path, "https://example.test/");
    if (url.pathname.endsWith("/contents/docs/roadmap")) {
      assert.equal(url.searchParams.get("ref"), "develop");
      return [{ name: "README.md", sha: sha("") }, ...(plan === null ? [] : [{ name: "1.0.0.md", sha: sha(plan) }])];
    }
    const parent = url.pathname.match(/\/issues\/(\d+)\/sub_issues$/)?.[1];
    const state = url.searchParams.get("state") ?? "open";
    const ofState = (list) => list.filter((item) => state === "all" || item.state === state);
    const list = parent ? children[parent].map((n) => issues.find((i) => i.number === n)) : ofState(url.pathname.endsWith("/pulls") ? pulls : issues);
    const size = Number(url.searchParams.get("per_page"));
    const page = Number(url.searchParams.get("page"));
    return list.slice((page - 1) * size, page * size);
  };
}
const now = () => new Date("2030-05-02T03:04:05Z");
const progress = (version = "1.0.0", github = GITHUB, files = { "1.0.0.md": PLAN, "README.md": "# How" }) =>
  roadmapProgress(version, { dir: plans(files), ask: answers(github, files["1.0.0.md"]), now });
const row = (text, part) => text.split("\n").find((line) => line.startsWith(`| ${part} |`));

test("the whole output", async () => {
  const { text, code } = await progress();
  assert.equal(code, 0);
  assert.equal(
    text,
    `**1.0.0: 3 of 11 pieces done.** 2 have no task yet (bold).

| Part | Done | What is left |
|---|---|---|
| **Finished** | | |
| Doors | 2 of 2 | Nothing |
| **Under way** | | |
| Windows | 1 of 7 | Glass \\| frame (2 of 3 done, claimed); A shutter (in review); A blind (decision needed); A curtain (closed, not done); **A sill**; A latch |
| **Not started** | | |
| Garden | 0 of 2 | A tree (decision needed); **A pond** |

- To decide, still open (2): The colour of the roof; The colour of the gate.
- On GitHub under a part, but not in the plan: #31 Issue 31 (Doors, done); #30 Issue 30 (Windows, open).
- In the plan, but closed as not planned: #19. Their pieces count as not done.
- Open in the milestone Phase 9, but in no plan (2): #30, #40.

This plan still calls itself a draft: "Draft of 1 May 2030".

Counted from GitHub on 2030-05-02 10:04, Bangkok time.`,
  );
});

test("a plan with nothing more to say gets no notes and no draft line", async () => {
  const plan = "# Plan\n\nAgreed on 1 May; no longer a draft.\n\n## Doors (#1)\n\n- A door: #11\n";
  const { text } = await progress("1.0.0", { issues: [issue(1), issue(11, "completed")], pulls: [], children: { 1: [11] } }, { "1.0.0.md": plan });
  assert.equal(text, "**1.0.0: 1 of 1 pieces done.** 0 have no task yet.\n\n| Part | Done | What is left |\n|---|---|---|\n| **Finished** | | |\n| Doors | 1 of 1 | Nothing |\n\nCounted from GitHub on 2030-05-02 10:04, Bangkok time.");
});

test("an issue closed as a duplicate does not make a piece done", async () => {
  const github = { ...GITHUB, issues: ISSUES.map((i) => (i.number === 13 ? issue(13, "duplicate") : i)) };
  assert.match(row((await progress("1.0.0", github)).text, "Doors"), /1 of 2 \| A handle, and a lock: with a key \(1 of 2 done, closed, not done\)/);
});

test("a claim alone puts a part under way", async () => {
  const github = { ...GITHUB, issues: ISSUES.map((i) => (i.number === 21 ? issue(21, "open", { labels: ["claimed"] }) : i)) };
  assert.doesNotMatch((await progress("1.0.0", github)).text, /Not started/);
});

test("an issue that another version's plan names is not forgotten", async () => {
  const later = "# Plan\n\n## Roof\n\n- Tiles: #40\n";
  const { text } = await progress("1.0.0", GITHUB, { "1.0.0.md": PLAN, "1.1.0.md": later });
  assert.match(text, /in no plan \(1\): #30\./);
});

test("the pages are read until one is short", async () => {
  const many = Array.from({ length: 731 }, (_, i) => issue(1000 + i, "completed", { milestone: "Phase 1" }));
  // The plan's own issues come last, so a lost page is an unknown issue.
  const { code, text } = await progress("1.0.0", { ...GITHUB, issues: [...many, ...ISSUES] });
  assert.equal(code, 0, text);
  const exactly = await askAll(answers({ issues: many.slice(0, 200) }), "issues?state=all", 1);
  assert.equal(exactly.length, 200);
});

test("a list with a hole in it stops the command", async () => {
  const full = Array.from({ length: 100 }, (_, i) => issue(i + 1));
  const ask = async (path) => (/&page=2$/.test(path) ? full.slice(0, 40) : /&page=[13]$/.test(path) ? full : []);
  await assert.rejects(askAll(ask, "issues?state=all", 5), /a hole in it/);
  await assert.rejects(askAll(async () => ({ message: "no" }), "issues"), /did not answer with a list/);
});

test("a version without a plan, and no version", async () => {
  const none = await progress("3.0.0");
  assert.deepEqual(none, { text: "3.0.0 is not planned yet. Versions with a plan: 1.0.0.", code: 1 });
  assert.equal((await progress("../roadmap/1.0.0")).code, 1);
  const list = await roadmapProgress(undefined, { dir: plans({ "0.10.0.md": PLAN, "0.9.0.md": PLAN, "README.md": "" }) });
  assert.equal(list.code, 0);
  assert.match(list.text, /^Versions with a plan: 0\.9\.0, 0\.10\.0\./);
});

test("an issue GitHub does not know is said, and there is no table", async () => {
  // One in a piece, one parent, one that is only a pull request.
  const plan = PLAN.replace("A door: #11", "A door: #11, #777").replace("Windows (#2)", "Windows (#888)").replace("A tree: #21", "A tree: #50");
  const { text, code } = await progress("1.0.0", GITHUB, { "1.0.0.md": plan });
  assert.deepEqual({ text, code }, { text: "The plan names #50, #777, #888, and GitHub has no such issues. Correct the plan first.", code: 2 });
});

test("a request that fails stops the command, whichever it is", async () => {
  for (const which of [/\/issues\?.*&page=3$/, /\/pulls\?/, /\/2\/sub_issues/, /\/contents\//]) {
    const good = answers(GITHUB);
    const ask = async (path) => {
      if (which.test(path)) throw new Stop("GitHub could not be asked.");
      return good(path);
    };
    const { text, code } = await roadmapProgress("1.0.0", { dir: plans({ "1.0.0.md": PLAN }), ask, now });
    assert.deepEqual({ text, code }, { text: "GitHub could not be asked.", code: 2 });
  }
});

test("a plan that is not written as the README says is refused, with the line", () => {
  const under = (line) => () => readPlan(`# Plan\n\n## Doors (#1)\n\n${line}\n`);
  for (const line of ["- A door", "- A door: 11", "- A door: #11 and #12", "- A door: #11,", "* A door: #11", "  - A door: #11", "- A door: No task"]) {
    assert.throws(under(line), /line 5: a piece is written as/, line);
  }
  assert.throws(under("Only words."), /the part "Doors" has no pieces/);
  assert.throws(() => readPlan("## Doors (#1, #2)\n"), /line 1: a part has one parent issue/);
  assert.throws(() => readPlan("# Plan\n"), /has no parts/);
  assert.equal(readPlan("## Doors (#1)\r\n\r\n- A door: #11\r\n").parts[0].pieces.length, 1);
});

test("the page holds the same counts as the table", async () => {
  const { text, page } = await progress();
  const html = page();
  const rows = text.split("\n").map((line) => line.match(/^\| (.+?) \| (\d+) of (\d+) \| (.+) \|$/)).filter(Boolean);
  const sections = html.split('<tr class="part">').slice(1).map((s) => s.split("</tr>")[0]);
  const squares = (part, id) => part.split(`<i class="${id}">`).length - 1;
  assert.equal(rows.length, 3);
  assert.equal(sections.length, rows.length);
  for (const [, name, done, total, left] of rows) {
    const section = sections.find((s) => new RegExp(`<span>(<a [^>]*>)?${name}<`).test(s));
    const strip = section.match(/<div class="cells"[^>]*>(.*?)<\/div>/)[1];
    assert.match(section, new RegExp(`<b>${done} of ${total}</b>`));
    assert.equal(squares(strip, "done"), Number(done), name);
    assert.equal(squares(strip, "done") + squares(strip, "hand") + squares(strip, "open") + squares(strip, "none"), Number(total), name);
    assert.equal(squares(strip, "none"), left.split("**").length >> 1, name);
    assert.equal(section.split("<li>").length - 1, total - done, name);
  }
  const [, done, total] = text.match(/^\*\*1\.0\.0: (\d+) of (\d+)/);
  assert.match(html, new RegExp(`<h1>${done} of ${total} pieces are done</h1>`));
  // Done 3; the glass and the shutter are taken; the blind, the curtain, the latch and the tree wait.
  const key = html.match(/<ul class="key">(.*?)<\/ul>/)[1];
  assert.deepEqual([...key.matchAll(/<\/i>(\d+)<\/b>([^<]+)/g)].map((m) => [m[2], Number(m[1])]), [["done", 3], ["in review or taken", 2], ["waiting, with a task", 4], ["no task yet", 2]]);
  const big = html.match(/<section class="big"[^>]*><div[^>]*>(.*?)<\/div>/)[1];
  assert.deepEqual(["done", "hand", "open", "none"].map((id) => squares(big, id)), [3, 2, 4, 2]);

  const words = html.slice(html.indexOf("<main>")).replace(/<[^>]+>/g, "");
  for (const said of ["Glass | frame taken #16 2 of 3 tasks done", "A shutter in review #17", "A blind needs your decision #18", "A curtain closed, not done #19", "A latch #20", "A sill no task yet", "2 pieces have no task yet", "The plan is still a draft.", "2 bugs and questions", "The colour of the roof #22", "under Windows, but not in the plan: Issue 30 (open) #30", "closed as not planned: #19", "Phase 9, but in no plan: #30 #40", "on 2030-05-02 10:04, Bangkok time"]) {
    assert.ok(words.includes(said), said);
  }
});

test("a piece in review that waits for a decision says both, also when it is one issue", async () => {
  for (const labels of [{ 17: ["needs-decision"] }, { 17: ["claimed", "needs-decision"] }]) {
    const github = { ...GITHUB, issues: ISSUES.map((i) => (labels[i.number] ? issue(i.number, "open", { labels: labels[i.number] }) : i)) };
    const { text, page } = await progress("1.0.0", github);
    assert.match(text, /A shutter \(in review, decision needed\)/);
    assert.match(page(), /A shutter <em class="hand">in review<\/em> <em>needs your decision<\/em>/);
  }
});

test("the page has no script, loads only fonts, and escapes what it was given", async () => {
  const bad = `<img src=x onerror="alert('1')"> & \`<u>\``;
  const plan = PLAN.replace("A tree:", `${bad}:`).replace("## Garden", `## Garden ${bad}`).replace("The colour of the roof", bad).replace("Draft of 1 May", `Draft ${bad}`);
  const github = { ...GITHUB, issues: ISSUES.map((i) => ({ ...i, title: bad, milestone: { title: bad } })) };
  const html = (await progress("1.0.0", github, { "1.0.0.md": plan })).page();
  assert.doesNotMatch(html, /<script|<img|<u>|\son\w+="/i);
  assert.equal(html.split("&#60;img src=x onerror=&#34;alert(&#39;1&#39;)&#34;&#62; &#38; &#60;u&#62;").length - 1, 6);
  const outside = [...html.matchAll(/(?:src|href)="([^"]+)"|url\(([^)]+)\)|@import/g)].map((m) => m[1] ?? m[0]).filter((url) => !url.startsWith("https://github.com/vEraICH/8GN1/"));
  assert.deepEqual(outside.map((url) => new URL(url).host), ["fonts.googleapis.com"]);
});

test("the time is Bangkok's, with the date there, whatever the machine's own zone is", async () => {
  const at = async (time) => {
    const { text, page } = await roadmapProgress("1.0.0", { dir: plans({ "1.0.0.md": PLAN }), ask: answers(GITHUB), now: () => new Date(time) });
    const said = text.split("\n").at(-1);
    assert.ok(page().includes(`${said.slice(0, -1)}, against the <a`), said);
    return said;
  };
  const before = process.env.TZ;
  try {
    for (const [zone, offset] of [["UTC", 0], ["America/Los_Angeles", 480], ["Pacific/Kiritimati", -840]]) {
      process.env.TZ = zone;
      assert.equal(new Date("2026-12-28T00:00:00Z").getTimezoneOffset(), offset);
      assert.equal(await at("2026-12-28T06:50:00Z"), "Counted from GitHub on 2026-12-28 13:50, Bangkok time.");
      assert.equal(await at("2026-12-31T20:00:00Z"), "Counted from GitHub on 2027-01-01 03:00, Bangkok time.");
      assert.equal(await at("2026-12-28T17:00:00Z"), "Counted from GitHub on 2026-12-29 00:00, Bangkok time."); // midnight is 00, not 24
    }
  } finally {
    if (before === undefined) delete process.env.TZ;
    else process.env.TZ = before;
  }
});

test("the page is written only when there is a table", async () => {
  const options = { dir: plans({ "1.0.0.md": PLAN }), ask: answers(GITHUB), now };
  const file = join(options.dir, "page.html");
  assert.equal((await main(["2.0.0", "--page", file], options)).code, 1);
  assert.equal((await main(["1.0.0", "--page", file], { ...options, ask: async () => { throw new Stop("No."); } })).code, 2);
  assert.equal(existsSync(file), false);
  const { text, code } = await main(["v1.0.0", "--page", file], options);
  assert.equal(code, 0);
  assert.match(text, /^\*\*1\.0\.0: 3 of 11/);
  assert.match(readFileSync(file, "utf8"), /^<!DOCTYPE html>[\s\S]*<\/html>\n$/);
  assert.match((await main(["1.0.0", "--page", join(options.dir, "no", "page.html")], options)).text, /^The page could not be written/);
  assert.match((await main(["1.0.0", "--what"], options)).text, /^Not understood/);
});

test("a line that only looks like a piece is refused, so that no piece is lost in silence", () => {
  const under = (line, heading = "## Doors (#1)") => () => readPlan(`# Plan\n\n${heading}\n\n- A door: #11\n${line}\n`);
  for (const line of ["-X: #320", "X: #320", "– X: #320", "• X: #320", "1. X: #320", "•X", "2) X", "X: no task yet", "**X**: #320, #321.", "X:#320"]) {
    assert.throws(under(line), /line 6: a piece is written as/, line);
    assert.throws(under(line, "## Doors (#1)\n\n- A door: #12\n\n## To decide"), /line 10: a piece is written as/, line);
  }
  assert.throws(() => readPlan("# Plan\n\n- A door: #11\n\n## Doors (#1)\n\n- A door: #12\n"), /line 3: this piece stands under no part/);
  // Words stay words.
  for (const line of ["#320 was the first.", "It follows #320.", "A door, or two: see #320.", "", "---", "**Bold** words."]) {
    assert.equal(under(`\n${line}`)().parts[0].pieces.length, 1, line);
  }
});

test("a heading that is not a correct one is refused", () => {
  const after = (heading) => () => readPlan(`# Plan\n\n## Doors (#1)\n\n- A door: #11\n\n${heading}\n\n- Extra: #12\n`);
  for (const heading of ["##Extra (#3)", "### Extra (#3)", "# Extra (#3)", "#Extra", " ## Extra (#3)", "##"]) {
    assert.throws(after(heading), /line 7: a part has a heading of the second level/, heading);
  }
  assert.throws(after("Extra (#3)\n----------"), /line 8: a part has a heading of the second level/);
  assert.throws(after("Extra (#3)\n=========="), /line 8: a part has a heading of the second level/);
  for (const heading of ["## Extra (3)", "## Extra [3]", "## Extra ( 3 )", "## Extra (3", "## Extra(#3)", "## Extra (#3):", "## Extra #3"]) {
    assert.throws(after(heading), /line 7: a part has one parent issue/, heading);
  }
  for (const heading of ["## To decide:", "## To decide later", "## **To decide**", "## Not in this version:"]) {
    assert.throws(after(heading), /line 7: this heading is written "## /, heading);
  }
  assert.equal(after("## React 18 (#3)")().parts[1].parent, 3);
  assert.equal(after("## Phase 2")().parts[1].name, "Phase 2");
  assert.equal(after("## To Decide")().toDecide.length, 1);
});

test("a plan that is not the one on develop: the table says so, and there is no page", async () => {
  const dir = plans({ "1.0.0.md": PLAN });
  const file = join(dir, "page.html");
  const says = /The plan in this folder is not the one on `develop`/;
  for (const develop of [PLAN.replace("- A tree: #21\n", ""), null]) {
    const options = { dir, ask: answers(GITHUB, develop), now };
    const table = await main(["1.0.0"], options);
    assert.equal(table.code, 0);
    assert.match(table.text, says);
    const page = await main(["1.0.0", "--page", file], options);
    assert.equal(page.code, 2);
    assert.match(page.text, /^The plan for 1\.0\.0 in this folder is not the one on develop, so no page was made\./);
    assert.equal(existsSync(file), false);
  }
  assert.doesNotMatch((await progress()).text, says);
  // The same plan with the line ends of Windows is the same plan.
  const windows = await main(["1.0.0", "--page", file], { dir: plans({ "1.0.0.md": PLAN.replaceAll("\n", "\r\n") }), ask: answers(GITHUB), now });
  assert.equal(windows.code, 0);
  assert.doesNotMatch(windows.text, says);
});

test("only an open pull request from this repository's own branch is a review, and a draft is a claim", async () => {
  const latch = async (...pulls) => (await progress("1.0.0", { ...GITHUB, pulls })).text.match(/A latch[^;|]*/)[0].trim();
  const ref = "task/20-latch";
  assert.equal(await latch(pull(60, ref)), "A latch (in review)");
  assert.equal(await latch(pull(60, ref, { from: "somebody/8gn1" })), "A latch");
  assert.equal(await latch(pull(60, ref, { from: null })), "A latch"); // the fork is gone
  assert.equal(await latch(pull(60, ref, { state: "closed" })), "A latch");
  assert.equal(await latch(pull(60, ref, { draft: true })), "A latch (claimed)");
  assert.equal(await latch(pull(60, ref, { draft: true }), pull(61, ref)), "A latch (in review)");
  const { page } = await progress("1.0.0", { ...GITHUB, pulls: [pull(60, ref, { draft: true })] });
  assert.match(page(), /<i class="hand"><\/i><span>A latch <em class="hand">taken<\/em>/);
});

test("the page is written only to a file that ends in .html", async () => {
  const dir = plans({ "1.0.0.md": PLAN });
  const nobody = async () => assert.fail("GitHub was asked");
  for (const name of ["1.0.0.md", "page", "page.html.txt"]) {
    const { text, code } = await main(["1.0.0", "--page", join(dir, name)], { dir, ask: nobody, now });
    assert.equal(code, 2);
    assert.match(text, /^The page is written only to a file whose name ends in \.html/);
  }
  assert.equal((await main(["1.0.0", "--page", ""], { dir, ask: nobody, now })).code, 2);
  assert.equal(readFileSync(join(dir, "1.0.0.md"), "utf8"), PLAN);
});

test("the page's title is the same with and without a v, and a very long word may break", async () => {
  const dir = plans({ "1.0.0.md": PLAN });
  for (const version of ["1.0.0", "v1.0.0"]) {
    const file = join(dir, `${version}.html`);
    await main([version, "--page", file], { dir, ask: answers(GITHUB), now });
    const html = readFileSync(file, "utf8");
    assert.equal(html.match(/<title>(.*?)<\/title>/)[1], "Roadmap 1.0.0");
    // No browser here, so only the rule itself is looked at.
    assert.match(html, /body\{[^}]*overflow-wrap:anywhere/);
  }
});

test("what is left on a closed issue says nothing: a label, or an open pull request", async () => {
  const labels = ["claimed", "needs-decision"];
  const issues = ISSUES.map((i) => (i.number === 14 ? issue(14, "completed", { labels }) : i.number === 16 ? issue(16) : i.number === 23 ? issue(23, "completed", { labels }) : i));
  const { text } = await progress("1.0.0", { ...GITHUB, issues, pulls: [pull(60, "task/15-glass")] });
  assert.match(text, /\| Glass \\\| frame \(2 of 3 done\);/);
  assert.match(text, /To decide, still open \(2\): The colour of the roof; The colour of the gate\./);
});

test("one closed issue of a larger piece puts a part under way", async () => {
  const plan = "# Plan\n\n## Doors (#1)\n\n- A door: #11, #20\n- A bell: no task yet\n";
  const { text } = await progress("1.0.0", { ...GITHUB, pulls: [], children: { 1: [] } }, { "1.0.0.md": plan });
  assert.match(text, /\| \*\*Under way\*\* \| \| \|\n\| Doors \| 0 of 2 \| A door \(1 of 2 done\); \*\*A bell\*\* \|/);
});

test("a parent with more than 100 tasks is read to its end", async () => {
  const many = Array.from({ length: 130 }, (_, i) => issue(2000 + i, "not_planned"));
  const github = { ...GITHUB, issues: [...ISSUES, ...many, issue(3000)], children: { ...GITHUB.children, 2: [...many.map((i) => i.number), 3000] } };
  assert.match((await progress("1.0.0", github)).text, /not in the plan: .*#3000 Issue 3000 \(Windows, open\)/);
});

test("the same issue twice in one piece is one issue", async () => {
  const { text, page } = await progress("1.0.0", GITHUB, { "1.0.0.md": PLAN.replace("A latch: #20", "A latch: #14, #20, #20") });
  assert.match(text, /A latch \(1 of 2 done\)/);
  assert.match(page(), /A latch <a [^>]*>#20<\/a> <small>1 of 2 tasks done<\/small><\/span>/);
});

// What follows 1.0.0 and has no number yet. It shares the parent #2 with 1.0.0, and #60 is its own.
const LATER = "# Plan: 1.0.x\n\n## Windows (#2)\n\n- A round window: #24\n- A roof window: no task yet\n\n## Roof (#60)\n\n- Tiles: #61\n";
const later = { "1.0.0.md": PLAN, "1.0.x.md": LATER };
function progressLater(version, { milestone, files = later, children = [61] } = {}) {
  const alone = (number, more) => ({ ...issue(number, "open", more), ...(milestone ? { milestone: { title: milestone } } : { milestone: null }) });
  const github = { ...GITHUB, issues: [...ISSUES.map((i) => (i.number === 24 ? alone(24) : i)), alone(60), alone(61), alone(62)], children: { ...GITHUB.children, 60: children } };
  const good = answers(github);
  const ask = async (path) => (path.includes("/contents/") ? Object.entries(files).map(([name, text]) => ({ name, sha: sha(text) })) : good(path));
  return roadmapProgress(version, { dir: plans(files), ask, now });
}

test("a plan for later, 1.0.x: the whole table, and nothing in it sounds like a fault", async () => {
  const { text, code, page } = await progressLater("1.0.x");
  assert.equal(code, 0, text);
  // Not said: #30 and #31 under the shared parent #2, and what is forgotten in Phase 9. 1.0.0 says them.
  assert.equal(
    text,
    `**1.0.x: 0 of 3 pieces done.** 1 has no task yet (bold), which is normal in a plan for later.

| Part | Done | What is left |
|---|---|---|
| **Not started** | | |
| Windows | 0 of 2 | A round window; **A roof window** |
| Roof | 0 of 1 | Tiles |

Counted from GitHub on 2030-05-02 10:04, Bangkok time.`,
  );
  const html = page();
  assert.match(html, /<title>Roadmap 1\.0\.x<\/title>/);
  assert.match(html, /<p>1 piece has no task yet\. That is normal in a plan for later\.<\/p>/);
  assert.match(html, /<i class="none"><\/i><span>A roof window <small>no task yet<\/small>/);
  assert.match(html, /i\.none\{border-color:var\(--edge\)\}/);
  assert.match(html, /blob\/develop\/docs\/roadmap\/1\.0\.x\.md/);
  assert.doesNotMatch(html, /<em>|nobody can start|not in the plan|in no plan/);
});

test("a plan for later changes nothing in the version with a number", async () => {
  const alone = await progressLater("1.0.0", { files: { "1.0.0.md": PLAN } });
  const beside = await progressLater("1.0.0");
  assert.equal(alone.code, 0);
  assert.equal(beside.text, alone.text);
  assert.equal(beside.page(), alone.page());
  assert.match(beside.page(), /<em>no task yet<\/em>/);
  assert.doesNotMatch(beside.page(), /i\.none\{border-color:var\(--edge\)\}/);
});

test("a plan for later still tells what is missing under a parent of its own", async () => {
  const { text } = await progressLater("1.0.x", { children: [61, 62] });
  assert.match(text, /\n- On GitHub under a part, but not in the plan: #62 Issue 62 \(Roof, open\)\.\n/);
  // Once it is started, its own parent has a milestone, and only that one is looked at.
  const started = await progressLater("1.0.x", { milestone: "Phase 10" });
  assert.match(started.text, /\n- Open in the milestone Phase 10, but in no plan \(1\): #62\.\n/);
});

test("the list names a plan for later after the versions with numbers of its line", async () => {
  const names = ["1.0.x", "1.1.0", "1.0.10", "0.9.x", "1.0.0", "1.0.2", "1.10.x", "1.x", "1.0.xy", "x.0.0"];
  const { text } = await roadmapProgress(undefined, { dir: plans(Object.fromEntries(names.map((name) => [`${name}.md`, PLAN]))) });
  assert.equal(text, "Versions with a plan: 0.9.x, 1.0.0, 1.0.2, 1.0.10, 1.0.x, 1.1.0, 1.10.x. Ask for one, for example: /roadmap-progress 1.1.0");
});

// ---------------------------------------------------------------- the tokens and the cost

const used = (dollars, output, more = {}) => ({ tokens: { input: 1000, write5m: 2000, write1h: 3000, read: 5_000_000, output }, dollars, noPrice: [], ...more });
const agentUsed = (dollars, output, more) => ({ ...used(dollars, output, more), tokens: { input: 1000, write5m: 0, write1h: 0, read: 1_000_000, output } });
const none = { tokens: { input: 0, write5m: 0, write1h: 0, read: 0, output: 0 }, dollars: null, noPrice: [] };
const SPEND = {
  version: "1.0.0",
  since: "2030-05-01T09:00:00+07:00",
  prices: { date: "2030-05-01", page: "https://example.test/prices" },
  sessions: [
    { id: "a", name: "small", counted: "2030-05-02T03:00:00Z", used: used(2.5, 900), before: none, agents: [] },
    {
      id: "b", name: "big | <b>", counted: "2030-05-01T03:00:00Z", used: used(1240, 40_000), before: { ...used(5.5, 10_000), tokens: { ...none.tokens, output: 10_000 } },
      agents: [
        { id: "the rest", name: "9 more agents", used: agentUsed(40, 900), before: none },
        { id: "y", name: "New", used: agentUsed(null, 800, { noPrice: ["claude-new-9"] }), before: none },
        { id: "x", name: "Review", used: agentUsed(12, 700), before: { ...none, tokens: { ...none.tokens, output: 200 }, dollars: 2 } },
      ],
    },
    { id: "c", name: "before", counted: "2030-05-02T03:00:00Z", used: used(9, 100), before: used(9, 100), agents: [] },
  ],
  missing: ["Session four gave no answer"],
};
const spendFile = (value) => {
  const file = join(plans({}), "spend.json");
  writeFileSync(file, typeof value === "string" ? value : JSON.stringify(value));
  return file;
};
const withSpend = (value, args = []) => main(["1.0.0", "--spend", spendFile(value), ...args], { dir: plans({ "1.0.0.md": PLAN }), ask: answers(GITHUB), now });

test("--spend adds the last section to the table, and changes nothing else", async () => {
  const { text, code } = await withSpend(SPEND);
  assert.equal(code, 0);
  const at = text.indexOf("## Tokens and cost");
  const end = text.lastIndexOf("Counted from GitHub");
  assert.equal(text.slice(0, at) + text.slice(end), (await progress()).text);
  assert.equal(
    text.slice(at, end),
    `## Tokens and cost

**$1,237.00 for this version so far**, since 2030-05-01 09:00, Bangkok time.

| Session | Dollars | Written | New text read | Text read again |
|---|---|---|---|---|
| **big \\| <b>** | $1,234.50 | 30K | 6K | 5M |
| – Its own work | $1,184.50 | 27.8K | 3K | 2M |
| – Review | $10.00 | 500 | 1K | 1M |
| – New | no price | 800 | 1K | 1M |
| – 9 more agents | $40.00 | 900 | 1K | 1M |
| **small** | $2.50 | 900 | 6K | 5M |
| **All** | $1,237.00 | 30.9K | 12K | 10M |

This is the [list price](https://example.test/prices) of 2030-05-01, not a bill. Claude Code does not write down every call, so it may be a few percent low. The rows under a session add up to it. Not counted now, so this is their last count: big | <b> (2030-05-01 10:00). Missing: Session four gave no answer.

`,
  );
});

test("a session whose use before is not known is shown whole and named; tokens without a price are named", async () => {
  const session = { ...SPEND.sessions[0], before: null, used: used(null, 900, { noPrice: ["claude-new-9"] }) };
  const { text } = await withSpend({ ...SPEND, sessions: [session], missing: [] });
  assert.match(text, /\*\*no price for this version so far\*\*/);
  assert.match(text, /Shown whole, also what was used before this version: small\./);
  assert.match(text, /Tokens without a price, not in the dollars: claude-new-9\./);
  const onlyTokens = { ...session, used: used(null, 900) };
  assert.match((await withSpend({ ...SPEND, sessions: [onlyTokens], missing: [] })).text, /not in the dollars: small\./);
  assert.match((await withSpend({ ...SPEND, sessions: [] })).text, /\*\*Nothing is counted for this version yet\*\*/);
});

test("the page ends with the section and holds the record, and is the same as before without --spend", async () => {
  const file = join(plans({}), "page.html");
  await withSpend(SPEND, ["--page", file]);
  const html = readFileSync(file, "utf8");
  const record = html.match(/<script type="application\/json" id="spend">(.*)<\/script>/)[1];
  assert.deepEqual(JSON.parse(record), SPEND);
  assert.doesNotMatch(record, /</);
  // An agent reads only the end of the page to find the record.
  assert.match(html, /<\/main>\n<script type="application\/json" id="spend">.*<\/script>\n<\/body>\n<\/html>\n$/);
  assert.match(html, /<th scope="row">big \| &#60;b&#62;<\/th>/);
  assert.ok(html.indexOf("<h2>Tokens and cost</h2>") > html.indexOf("<h2>To decide</h2>"));

  const plain = (await progress()).page();
  assert.doesNotMatch(plain, /spend|Tokens/);
  assert.equal(html.replace(/<section>\n<h2>Tokens and cost[\s\S]*?<\/section>\n/, "").replace(/<script.*<\/script>\n/, "").replace(/\.spend tbody th[\s\S]*?(?=<\/style>)/, ""), plain);
});

test("what stands in the record is text in the page, also in the notes and in the link", async () => {
  const file = join(plans({}), "page.html");
  const bad = '"><img src=x onerror=alert(1)></script><!--';
  const { code } = await withSpend({ ...SPEND, prices: { date: bad, page: `https://example.test/${bad}` }, sessions: [{ ...SPEND.sessions[0], name: bad, before: null }], missing: [bad] }, ["--page", file]);
  assert.equal(code, 0);
  assert.doesNotMatch(readFileSync(file, "utf8").replace(/<script.*<\/script>\n/, ""), /<img|<!--|<\/?script/);
});

test("a total from a tool, after an exact count: the kinds of one column are added up before the subtraction", async () => {
  const count = (tokens, dollars) => ({ tokens: { ...none.tokens, output: 100, ...tokens }, dollars, noPrice: [] });
  const one = (before) => withSpend({ ...SPEND, sessions: [{ ...SPEND.sessions[0], used: count({ input: 1000, write1h: 9000 }, 7), before }], missing: [] });
  assert.match((await one(count({ input: 1000, write5m: 4000, write1h: 1000, output: 10 }, 3))).text, /\| \*\*small\*\* \| \$4\.00 \| 90 \| 4K \| 0 \|/);
  assert.match((await one(count({ output: 10 }, null))).text, /Shown whole, also what was used before this version: small\./, "its dollars before are not known");
  assert.doesNotMatch((await one(none)).text, /Shown whole/);
});

test("a wrong record stops with a plain sentence, and nothing is written", async () => {
  const file = join(plans({}), "page.html");
  const [first] = SPEND.sessions;
  const one = (more) => ({ ...SPEND, sessions: [{ ...first, ...more }] });
  const wrong = [
    ["{", /is not JSON/],
    ["[]", /which version/],
    [{ ...SPEND, since: "2030-05-01" }, /since when/],
    [{ ...SPEND, version: "2.0.0" }, /the record of 2\.0\.0, not of 1\.0\.0/],
    [{ ...SPEND, prices: { date: "x", page: "javascript:x" } }, /where its prices/],
    [{ ...SPEND, missing: "x" }, /what is missing/],
    [{ ...SPEND, sessions: [first, first] }, /small stands in it twice/],
    [{ ...SPEND, sessions: [{ ...first, id: "u1", remote: "session_01A" }, { ...first, id: "cse_01A" }] }, /small stands in it twice/],
    [one({ name: "" }), /no name/],
    [one({ counted: "today" }), /when it was counted/],
    [one({ agents: undefined }), /no list of agents/],
    [one({ before: undefined }), /before this version, has no tokens/],
    [one({ used: { ...first.used, dollars: "2" } }), /dollars/],
    [one({ used: { ...first.used, noPrice: undefined } }), /noPrice/],
    [one({ used: { ...first.used, tokens: { ...first.used.tokens, read: 1.5 } } }), /no whole number for "read"/],
  ];
  for (const [value, why] of wrong) {
    const { text, code } = await withSpend(value, ["--page", file]);
    assert.equal(code, 2);
    assert.match(text, why);
  }
  assert.match((await main(["1.0.0", "--spend", "/no/such.json"])).text, /could not be read/);
  assert.equal(existsSync(file), false);
});
