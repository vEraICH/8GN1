#!/usr/bin/env node
// Gives one result the marks a script can give: 1 (it type-checks), 2 (the checker) and the script's half
// of 4 (the page is built, opened and photographed). The judge looks at the pictures afterwards.
//
//   node exam/mark.mjs <result folder> --task N1 [--out <folder>]
//
// Writes marks.json and pictures/ into --out (default: <result folder>/.exam).
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { REPO, args, fail, files, run, task as readTask } from "./lib.mjs";

/** Below this share of class names with a style rule, the page is reported as unstyled. */
const STYLED_SHARE = 0.6;

const a = args();
const dir = a._[0] && resolve(a._[0]);
if (!dir || !a.task) fail("Usage: node exam/mark.mjs <result folder> --task <id> [--out <folder>]");
if (!existsSync(join(dir, "node_modules"))) fail(`${dir} has no node_modules. Is it a project made by exam/setup.mjs?`);
const task = readTask(String(a.task));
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
function serve(root) {
  const server = createServer((request, response) => {
    const path = join(root, decodeURIComponent(new URL(request.url, "http://x").pathname));
    const file = existsSync(path) && statSync(path).isFile() ? path : join(root, "index.html");
    response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    response.end(readFileSync(file));
  });
  return new Promise((done) => server.listen(0, "127.0.0.1", () => done(server)));
}

/** What the page looks like to a script: is there anything on it, and did the styles arrive? */
const measure = () => {
  let css = "";
  for (const sheet of document.styleSheets) {
    try {
      for (const rule of sheet.cssRules) css += rule.cssText;
    } catch {
      // A sheet from another origin cannot be read.
    }
  }
  const classes = new Set();
  for (const element of document.querySelectorAll("[class]")) for (const name of element.classList) classes.add(name);
  let withRule = 0;
  for (const name of classes) if (css.includes(`.${CSS.escape(name)}`)) withRule++;
  return {
    textLength: document.body.innerText.trim().length,
    elements: document.querySelectorAll("body *").length,
    classes: classes.size,
    classesWithRule: withRule,
    overflowsSideways: document.documentElement.scrollWidth > window.innerWidth + 1,
  };
};

async function doStep(page, step) {
  if (step.wait) return page.waitForTimeout(step.wait);
  if (step.press) return page.keyboard.press(step.press);
  const target = step.click ?? step.hover;
  const scope = target.within ? page.getByRole(target.within).last() : page;
  const found = scope.getByRole(target.role, { name: new RegExp(target.name, "i") });
  const one = target.last ? found.last() : found.first();
  return step.hover ? one.hover({ timeout: 3000 }) : one.click({ timeout: 3000 });
}

async function look(browser, url, name, viewport, steps) {
  const page = await browser.newPage({ viewport });
  const consoleErrors = [];
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text().slice(0, 300)));
  page.on("pageerror", (error) => consoleErrors.push(String(error).slice(0, 300)));
  const pictures = [];
  const shot = async (label) => {
    const file = `${name}-${pictures.length}-${label}.png`;
    await page.screenshot({ path: join(out, "pictures", file), fullPage: true });
    pictures.push(file);
  };
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const measured = await page.evaluate(measure);
  await shot("start");
  const done = [];
  for (const [i, step] of steps.entries()) {
    try {
      await doStep(page, step);
      await page.waitForTimeout(500);
      done.push({ name: step.name, done: true });
    } catch (error) {
      done.push({ name: step.name, done: false, error: String(error).split("\n")[0].slice(0, 200) });
    }
    await shot(`step${i + 1}`);
  }
  await page.close();
  const share = measured.classes ? measured.classesWithRule / measured.classes : 0;
  return { ...measured, styledShare: Number(share.toFixed(2)), styled: share >= STYLED_SHARE, consoleErrors, steps: done, pictures };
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
    const desktop = await look(browser, url, "desktop", { width: 1280, height: 800 }, task.steps);
    const phone = await look(browser, url, "phone", { width: 390, height: 844 }, []);
    return { built: true, cssBytes, desktop, phone };
  } finally {
    await browser.close();
    server.close();
  }
}

const marks = { task: task.id, typecheck: typecheck(), checker: checker(), page: await page() };
writeFileSync(join(out, "marks.json"), `${JSON.stringify(marks, null, 2)}\n`);

const p = marks.page;
console.log(
  [
    `${task.id}  ${relative(process.cwd(), dir) || "."}`,
    `1 type-check   ${marks.typecheck.pass ? "pass" : `FAIL, ${marks.typecheck.errors} errors`}`,
    marks.checker.ran
      ? `2 checker      ${marks.checker.reports} reports, ${marks.checker.doors.length} doors (${marks.checker.doorsWithoutReason} with no reason), ${marks.checker.wideDisables.length} wide switch-offs`
      : "2 checker      DID NOT RUN",
    p.built
      ? `4 page         built, ${p.cssBytes} bytes of styles, ${p.desktop.styled ? "styled" : "UNSTYLED"} (${p.desktop.styledShare}), ${p.desktop.consoleErrors.length} errors, steps ${p.desktop.steps.filter((s) => s.done).length}/${p.desktop.steps.length}${p.phone.overflowsSideways ? ", phone page scrolls sideways" : ""}`
      : "4 page         DID NOT BUILD",
    `  pictures: ${join(relative(process.cwd(), out), "pictures")}`,
  ].join("\n"),
);
