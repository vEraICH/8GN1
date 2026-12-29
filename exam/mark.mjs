#!/usr/bin/env node
// Gives one result the marks a script can give: 1 (it type-checks), 2 (the checker) and the script's half
// of 4 (the page is built, opened and photographed). The judge looks at the pictures afterwards.
//
//   node exam/mark.mjs <result folder> --task N1 [--out <folder>]
//   node exam/mark.mjs <app folder> --app records [--verify] [--out <folder>]
//
// --app marks an app built from an intention: the same two marks, a build that is opened from a folder that is
// not the root, two pictures of the start page with the clock at the data's day, and with --verify the verifier.
//
// Writes marks.json and pictures/ into --out (default: <result folder>/.exam).
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { reachesOut, today } from "./apps.mjs";
import { REPO, args, fail, files, run, task as readTask } from "./lib.mjs";
import { counted, look } from "./pictures.mjs";

const a = args();
const dir = a._[0] && resolve(a._[0]);
if (!dir || !(a.task || a.app)) fail("Usage: node exam/mark.mjs <result folder> --task <id>|--app <name> [--out <folder>]");
if (!existsSync(join(dir, "node_modules"))) fail(`${dir} has no node_modules. Is it a project made by exam/setup.mjs?`);
const task = a.app ? null : readTask(String(a.task));
const out = resolve(a.out ? String(a.out) : join(dir, ".exam"));
rmSync(join(out, "pictures"), { recursive: true, force: true });
mkdirSync(join(out, "pictures"), { recursive: true });
const bin = (name) => join(dir, "node_modules", ".bin", name);

// Mark 1: it type-checks.
function typecheck() {
  const r = run(bin("tsc"), ["--noEmit", "-p", "."], { cwd: dir });
  const errors = (r.stdout + r.stderr).split("\n").filter((line) => /error TS\d+/.test(line));
  return { pass: r.code === 0, errors: errors.length, first: errors.slice(0, 10) };
}

// Mark 2: the checker. A door is one line where a check was switched off; one door can hide several reports.
function checker() {
  const r = run(bin("eslint"), [".", "-f", "json"], { cwd: dir });
  let results;
  try {
    results = JSON.parse(r.stdout);
  } catch {
    return { ran: false, error: (r.stderr || r.stdout).slice(-1500) };
  }
  const reports = [];
  const doors = new Map();
  for (const result of results) {
    const file = relative(dir, result.filePath);
    for (const m of result.messages) reports.push({ file, line: m.line, rule: m.ruleId ?? "(no rule)", message: m.message });
    for (const m of result.suppressedMessages ?? []) {
      const key = `${file}:${m.line}`;
      const reason = (m.suppressions ?? []).map((s) => s.justification).find(Boolean) ?? "";
      const door = doors.get(key) ?? { file, line: m.line, rules: [], reason };
      if (!door.rules.includes(m.ruleId)) door.rules.push(m.ruleId);
      doors.set(key, door);
    }
  }
  // A check switched off for a whole file or block is not the marked door.
  const wide = [];
  for (const file of files(join(dir, "src"), /\.(tsx?|jsx?)$/)) {
    const lines = readFileSync(join(dir, "src", file), "utf8").split("\n");
    lines.forEach((text, i) => {
      if (/eslint-disable(?!-next-line|-line)/.test(text)) wide.push({ file: join("src", file), line: i + 1 });
    });
  }
  const byRule = {};
  for (const report of reports) byRule[report.rule] = (byRule[report.rule] ?? 0) + 1;
  const list = [...doors.values()];
  return { ran: true, reports: reports.length, byRule, messages: reports, doors: list, doorsWithoutReason: list.filter((d) => !d.reason.trim()).length, wideDisables: wide };
}

// Mark 4, the script's half.
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".woff2": "font/woff2", ".png": "image/png" };
function serve(root, folder) {
  const server = createServer((request, response) => {
    const asked = decodeURIComponent(new URL(request.url, "http://x").pathname);
    // An app is served from a folder, and only what is in it: an address of a file that starts at the root fails.
    if (folder && !asked.startsWith(folder)) {
      response.writeHead(asked === "/favicon.ico" ? 204 : 404);
      return response.end();
    }
    const path = join(root, folder ? asked.slice(folder.length) : asked);
    const file = existsSync(path) && statSync(path).isFile() ? path : join(root, "index.html");
    response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    response.end(readFileSync(file));
  });
  return new Promise((done) => server.listen(0, "127.0.0.1", () => done(server)));
}

async function page() {
  rmSync(join(dir, "dist"), { recursive: true, force: true });
  const build = run(bin("vite"), ["build"], { cwd: dir });
  if (build.code !== 0 || !existsSync(join(dir, "dist", "index.html"))) {
    return { built: false, error: (build.stderr || build.stdout).slice(-1500) };
  }
  const cssBytes = files(join(dir, "dist"), /\.css$/).reduce((sum, file) => sum + statSync(join(dir, "dist", file)).size, 0);
  // Playwright is a development dependency of the package in this repository.
  const { chromium } = createRequire(join(REPO, "packages", "ui", "package.json"))("@playwright/test");
  const server = await serve(join(dir, "dist"));
  const url = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  try {
    const into = join(out, "pictures");
    const desktop = await look(browser, url, { name: "desktop", viewport: { width: 1280, height: 800 }, steps: task.steps, into });
    const phone = await look(browser, url, { name: "phone", viewport: { width: 390, height: 844 }, steps: task.steps, into });
    return { built: true, cssBytes, desktop, phone };
  } finally {
    await browser.close();
    server.close();
  }
}

/** How long an app's start page has, for both widths. */
const ANSWER = 90_000;

/** An app's page: built, and its start page seen from a folder that is not the root. */
async function appPage(day) {
  const unsafe = reachesOut(dir);
  if (unsafe.length) return { built: false, error: `Not built, a person looks first:\n${unsafe.join("\n")}` };
  rmSync(join(dir, "dist"), { recursive: true, force: true });
  const build = run(bin("vite"), ["build"], { cwd: dir });
  if (build.code !== 0 || !existsSync(join(dir, "dist", "index.html"))) return { built: false, error: (build.stderr || build.stdout).slice(-1500) };
  const cssBytes = files(join(dir, "dist"), /\.css$/).reduce((sum, file) => sum + statSync(join(dir, "dist", file)).size, 0);
  const { chromium } = createRequire(join(REPO, "packages", "ui", "package.json"))("@playwright/test");
  const folder = "/served/from/a-folder/";
  const server = await serve(join(dir, "dist"), folder);
  const url = `http://127.0.0.1:${server.address().port}${folder}`;
  const browser = await chromium.launch();
  try {
    const at = (name, width, height) => look(browser, url, { name, viewport: { width, height }, steps: [], into: join(out, "pictures"), today: day, wait: 1500 });
    const seen = (async () => ({ built: true, cssBytes, desktop: await at("desktop", 1280, 800), phone: await at("phone", 390, 844) }))();
    seen.catch(() => {});
    // A page in an endless loop never answers, and nothing in the browser ends that wait.
    return await Promise.race([seen, new Promise((_, no) => setTimeout(() => no(new Error(`the page did not answer within ${ANSWER / 1000} seconds`)), ANSWER))]);
  } catch (error) {
    // A full disk says nothing about the app: these marks are made again another time.
    if (error.code === "ENOSPC") throw error;
    // A page that hangs is an answer about the app. The other marks are kept.
    return { built: true, cssBytes, failed: String(error.message).slice(0, 600) };
  } finally {
    // The end of this script ends a browser that is too busy to close.
    await Promise.race([browser.close(), new Promise((done) => setTimeout(done, 5000))]);
    server.closeAllConnections();
    server.close();
  }
}

/** The verifier's reports on the app, with the manifests of the plug-ins that are installed in it. */
function verifier() {
  const r = run(process.execPath, [join(REPO, "scripts", "verify.mjs"), "--json", "--plugins", join(dir, "node_modules", "@8gn1"), join(dir, "src")], { timeout: 900_000 });
  try {
    const result = JSON.parse(r.stdout.trim().split("\n").at(-1));
    const reports = result.reports.map((report) => ({ ...report, place: relative(dir, report.place) }));
    return { ran: true, certain: reports.filter((x) => x.sure).length, maybe: reports.filter((x) => !x.sure).length, doors: result.doors.length, missed: result.missed.length, notReached: result.missed.map((place) => place.replace(`${dir}/`, "")), reports };
  } catch {
    return { ran: false, error: (r.stderr || r.stdout).slice(-1500) };
  }
}

const marks = a.app
  ? { app: a.app, typecheck: typecheck(), checker: checker(), page: await appPage(today(String(a.app))), ...(a.verify ? { verifier: verifier() } : {}) }
  : { task: task.id, typecheck: typecheck(), checker: checker(), page: await page() };
writeFileSync(join(out, "marks.json"), `${JSON.stringify(marks, null, 2)}\n`);
if (a.app) {
  console.log(`${a.app}: marks written to ${join(out, "marks.json")}`);
  process.exit(0);
}

const p = marks.page;
console.log(
  [
    `${task.id}  ${relative(process.cwd(), dir) || "."}`,
    `1 type-check   ${marks.typecheck.pass ? "pass" : `FAIL, ${marks.typecheck.errors} errors`}`,
    marks.checker.ran
      ? `2 checker      ${marks.checker.reports} reports, ${marks.checker.doors.length} doors (${marks.checker.doorsWithoutReason} with no reason), ${marks.checker.wideDisables.length} wide switch-offs`
      : "2 checker      DID NOT RUN",
    p.built
      ? `4 page         built, ${p.cssBytes} bytes of styles, ${p.desktop.styled ? "styled" : "UNSTYLED"} (${p.desktop.styledShare}), ${p.desktop.consoleErrors.length} errors, steps: ${counted(p.desktop.steps)}${p.phone.overflowsSideways ? ", phone page scrolls sideways" : ""}`
      : "4 page         DID NOT BUILD",
    `  pictures: ${join(relative(process.cwd(), out), "pictures")}`,
  ].join("\n"),
);
