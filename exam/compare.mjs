#!/usr/bin/env node
// Makes one PDF for a phone from two built apps: each screen as a pair, the old build beside the new one, at
// phone width and at desk width. "Where the owner looks" in docs/design/0.2.0-sample-apps.md.
//
//   node exam/compare.mjs --old <built folder> --old-list <file> --new <built folder> --new-list <file> --out <file.pdf>
//
// A list of screens is written by hand for one build. exam/README.md says how. The PDF is private: it is never
// written inside this repository.
import { createRequire } from "node:module";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { APPS, today } from "./apps.mjs";
import { EXAM, REPO, args } from "./lib.mjs";
import { look, serve } from "./pictures.mjs";

export const SCREENS = JSON.parse(readFileSync(join(EXAM, "compare", "screens.json"), "utf8"));
const NOT_THERE = "not there";
const USAGE = "Usage: node exam/compare.mjs --old <built folder> --old-list <file> --new <built folder> --new-list <file> --out <file.pdf> [--day YYYY-MM-DD]";

/**
 * The two widths. `tallest` is how much of a long page is shown, so that a pair still fits on one page. The
 * desk is 1024 wide and not 1280: on a page as wide as a phone, every pixel more makes the words smaller.
 */
const WIDTHS = {
  phone: { label: "phone width", viewport: { width: 390, height: 844 }, scale: 2, tallest: 1500 },
  desk: { label: "desk width", viewport: { width: 1024, height: 700 }, scale: 1.5, tallest: 900 },
};

/** A reason to stop that is said in words, without a stack. */
export class Refusal extends Error {}

/** What is wrong in one list, as sentences. Nothing means it can be used. */
export function listProblems(list, { commit = false } = {}) {
  if (!list || typeof list !== "object" || Array.isArray(list)) return ["it is not a list: it has to be { \"app\": ..., \"version\": ..., \"screens\": { ... } }"];
  const wrong = [];
  for (const key of Object.keys(list)) if (!["app", "version", "commit", "screens"].includes(key)) wrong.push(`"${key}" is not known. A list has "app", "version", "commit" and "screens"`);
  if (!APPS.includes(list.app)) wrong.push(`"app" is one of ${APPS.join(", ")}, not ${JSON.stringify(list.app)}`);
  if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/.test(list.version ?? "")) wrong.push(`"version" is a version such as 0.1.1 or 0.2.0-rc.1, not ${JSON.stringify(list.version)}`);
  if ((commit || list.commit !== undefined) && !/^[0-9a-f]{7,40}$/.test(list.commit ?? "")) wrong.push(`"commit" is the commit the new build was made from, 7 to 40 of 0-9 and a-f, not ${JSON.stringify(list.commit)}`);
  if (!list.screens || typeof list.screens !== "object") return [...wrong, `"screens" is missing`];
  const names = Object.keys(SCREENS[list.app] ?? SCREENS.records);
  for (const name of Object.keys(list.screens)) if (!names.includes(name)) wrong.push(`"${name}" is not a screen of the intention. The screens are: ${names.join(", ")}`);
  for (const name of names) {
    const screen = list.screens[name];
    const say = (what) => wrong.push(`screen "${name}": ${what}`);
    if (screen === undefined) say(`has no entry. If the build does not have it, write "${name}": "${NOT_THERE}"`);
    else if (screen !== NOT_THERE) {
      if (!screen || typeof screen !== "object") say(`is { "address": "#/..." } or "${NOT_THERE}"`);
      else {
        for (const key of Object.keys(screen)) if (!["address", "steps", "phoneSteps"].includes(key)) say(`"${key}" is not known. A screen has "address", "steps" and "phoneSteps"`);
        if (typeof screen.address !== "string" || !/^(#.*)?$/.test(screen.address)) say(`"address" is what comes after the app's own address, "" or starting with #, not ${JSON.stringify(screen.address)}`);
        for (const key of ["steps", "phoneSteps"]) {
          if (screen[key] === undefined) continue;
          if (!Array.isArray(screen[key])) say(`"${key}" is a list`);
          else screen[key].forEach((step, i) => stepProblem(step) && say(`${key === "steps" ? "step" : "phone step"} ${i + 1} ${stepProblem(step)}`));
        }
      }
    }
  }
  return wrong;
}

function stepProblem(step) {
  const kinds = ["click", "hover", "fill", "press", "wait"].filter((kind) => step?.[kind] !== undefined);
  if (kinds.length !== 1) return `has one of "click", "hover", "fill", "press" or "wait"`;
  const [kind] = kinds;
  const extra = Object.keys(step).find((key) => ![kind, "name", ...(kind === "fill" ? ["text"] : [])].includes(key));
  if (extra) return `has "${extra}", which is not known`;
  if (kind === "press") return typeof step.press === "string" && step.press ? "" : `"press" is the name of a key, such as "Escape"`;
  if (kind === "wait") return Number.isFinite(step.wait) && step.wait > 0 && step.wait <= 10_000 ? "" : `"wait" is milliseconds, 1 to 10000`;
  const target = step[kind];
  if (!target?.role || typeof target.name !== "string" || !target.name) return `"${kind}" is { "role": "button", "name": "the words on it" }`;
  const strange = Object.keys(target).find((key) => !["role", "name", "within", "last"].includes(key));
  if (strange) return `"${kind}" has "${strange}", which is not known${strange === "text" ? `: "text" stands beside "fill", not in it` : ""}`;
  try {
    new RegExp(target.name, "i");
  } catch {
    return `"name" is read as a pattern, and ${JSON.stringify(target.name)} is not one: put \\\\ before brackets and ?`;
  }
  return kind === "fill" && typeof step.text !== "string" ? `"fill" needs the "text" to type` : "";
}

function readList(file, options) {
  let list;
  try {
    list = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    throw new Refusal(`The list ${basename(file)} cannot be read: ${error.code === "ENOENT" ? "there is no such file" : error.message}`);
  }
  const wrong = listProblems(list, options);
  if (wrong.length) throw new Refusal(`The list ${basename(file)} has to be repaired:\n${wrong.map((line) => `  - ${line}`).join("\n")}`);
  return list;
}

/** The path with every link followed, also when its last parts do not exist yet. */
function real(path) {
  return existsSync(path) ? realpathSync(path) : join(real(dirname(path)), basename(path));
}

/** Refuses a place inside any clone or worktree of this repository: the PDF is private. */
export function checkOut(out) {
  if (!out.endsWith(".pdf")) throw new Refusal(`--out is the PDF to write, and ends in .pdf`);
  for (let at = real(resolve(out)); at !== dirname(at); at = dirname(at)) {
    let name;
    try {
      name = JSON.parse(readFileSync(join(at, "package.json"), "utf8")).name;
    } catch {
      continue;
    }
    if (name === "8gn1") throw new Refusal(`The PDF is private and is not written inside a clone of the repository: ${out}`);
  }
}

/** The folder with index.html in it: `dist` of an app, or the folder itself. */
function built(folder, which) {
  const found = [join(folder, "dist"), folder].find((at) => existsSync(join(at, "index.html")));
  if (!found) throw new Refusal(`The ${which} build does not start: there is no index.html in ${folder} or in its dist folder.`);
  return resolve(found);
}

/** A timer of the app's that waits this long or longer is never run while the loading screen is taken. */
const HELD = 300;
const holdTimers = (page) =>
  page.addInitScript((held) => {
    const real = window.setTimeout.bind(window);
    window.setTimeout = (what, after, ...rest) => (after >= held ? 0 : real(what, after, ...rest));
  }, HELD);

/**
 * Waits until the page has not changed for `quiet`, nothing says it is busy and no skeleton is left. Returns
 * whether that came, and what the page then was.
 */
async function settled(page, { quiet, longest, busyCounts }) {
  const read = () =>
    page.evaluate(() => ({
      state: [document.body.innerHTML, ...[...document.querySelectorAll("input, textarea, select")].map((e) => `${e.value} ${e.checked}`), document.querySelectorAll(":popover-open").length].join(),
      busy: Boolean(document.querySelector('[aria-busy="true"], [data-8gn1-skeleton], .animate-pulse')),
    }));
  const start = Date.now();
  let before = await read();
  let since = start;
  while (Date.now() - start < longest) {
    await page.waitForTimeout(100);
    const now = await read();
    if (now.state !== before.state || (busyCounts && now.busy)) since = Date.now();
    before = now;
    if (Date.now() - since >= quiet) return { still: true, state: now.state };
  }
  return { still: false, state: before.state };
}

/**
 * The words in the content and in what is open over it, and whether there is anything to see at all. The
 * navigation around an empty page does not count.
 */
const content = (page) =>
  page.evaluate((bones) => {
    const found = [...document.querySelectorAll('main, [role="dialog"], [role="alertdialog"], dialog[open]')];
    const places = found.length ? found : [document.body];
    const words = places.map((e) => e.innerText.trim()).join("\n").trim();
    return { words, there: Boolean(words) || places.some((e) => e.querySelector(`img, svg, canvas, input, ${bones}`)), bones: document.querySelectorAll(bones).length };
  }, '[aria-busy="true"] *, [data-8gn1-skeleton], .animate-pulse');

/** An address no app has. What it shows there is its "not found", or its start. */
const NOWHERE = "#/8gn1-no-such-place/x1";

const within = (promise, ms) => {
  let timer;
  return Promise.race([promise, new Promise((_, no) => (timer = setTimeout(() => no(new Error("late")), ms)))]).finally(() => clearTimeout(timer));
};

/** One screen of one build at one width: a picture, or why there is none, and what else is to be said. */
async function take(browser, base, { screen, name, width, into, day, times, nowhere }) {
  if (screen === NOT_THERE) return { empty: NOT_THERE, notes: [] };
  const size = WIDTHS[width];
  const steps = ((width === "phone" && screen.phoneSteps) || screen.steps || []).map((step, i) => ({ name: `step ${i + 1}`, ...step }));
  let still = true;
  let first;
  const states = [];
  let result;
  try {
    result = await within(
      look(browser, `${base}${screen.address}`, {
        name: `${basename(into)}-${width}`,
        viewport: size.viewport,
        scale: size.scale,
        steps,
        into,
        today: day,
        patience: times.patience,
        before: name === "loading" ? holdTimers : undefined,
        ready: async (page) => {
          // A page that never gets quiet is not waited for in full again, or many steps would use up its whole time.
          const now = await settled(page, { ...times, ...(still ? {} : { longest: times.quiet * 2 }), busyCounts: name !== "loading" });
          still = now.still;
          first ??= (await content(page)).words;
          states.push(now.state);
        },
        picture: { quality: 80, tallest: size.tallest },
        last: content,
      }),
      times.answer,
    );
  } catch (error) {
    if (error.code === "ENOSPC") throw error;
    const why = error.message === "late" ? "the page does not answer" : "the page could not be opened";
    return { empty: why, problem: why, notes: [] };
  }
  const failed = result.steps.findIndex((step) => step.outcome !== "done");
  if (failed >= 0) {
    // The words of the browser's own error are not passed on: they can hold an address of this computer.
    const why = `step ${failed + 1} found nothing to press or type in`;
    return { empty: `not reached: ${why}`, problem: `${why} (${result.steps[failed].why})`, short: why, notes: [] };
  }
  if (!result.seen.there) return { empty: "shows nothing", problem: "the address shows nothing", short: "the address shows nothing", notes: [] };
  // What makes a picture not the screen its name says, though there is a picture. It is shown, and it is said.
  let at = 0;
  const doubts = result.steps.flatMap((step, i) => {
    if (steps[i].wait) return [];
    at++;
    return [step.places && `step ${i + 1} fits ${step.places} places, and the first was taken`, states[at] === states[at - 1] && `step ${i + 1} changed nothing`].filter(Boolean);
  });
  if (nowhere && first === nowhere) doubts.push("the same as at an address the app does not have");
  const errors = result.consoleErrors.length;
  return {
    file: join(into, result.pictures.at(-1)),
    words: result.seen.words,
    bones: result.seen.bones,
    first,
    doubts,
    notes: [
      ...doubts,
      !still && "still changing when the picture was taken",
      errors && `${errors} ${errors === 1 ? "error" : "errors"} in the browser`,
      result.sidewaysAt && "wider than the window",
      !result.styled && result.classes >= 10 && "the styles did not arrive",
      result.outside.length && "tried to load something from outside",
    ].filter(Boolean),
    cut: result.cut,
    errors: result.consoleErrors,
  };
}

/** What the first page says about moving inside an app. The mark of #519 takes this place. */
const PRESSED = "Each screen was opened by its own address. Whether an app stays whole when somebody moves inside it by pressing was not tried.";

const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const CSS = `
  @page { size: 390px 844px; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { width: 390px; background: #15171a; color: #f1f2f4; font: 15px/1.35 system-ui, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  section { width: 390px; height: 844px; padding: 8px 5px; overflow: hidden; break-after: page; }
  section:last-child { break-after: auto; }
  section.cover { height: auto; min-height: 844px; padding: 24px 18px; overflow: visible; }
  h1 { font-size: 26px; line-height: 1.2; margin-bottom: 16px; }
  h2 { font-size: 17px; line-height: 1.25; }
  h3 { font-size: 17px; margin: 24px 0 8px; }
  .width { color: #b4bac2; margin-bottom: 8px; }
  .cover p, .cover li { font-size: 16px; }
  .cover li { margin: 0 0 8px 18px; }
  .pair { display: flex; gap: 8px; align-items: flex-start; }
  .desk .pair { flex-direction: column; }
  figure { width: 186px; }
  .desk figure { width: 380px; }
  figcaption { font-weight: 700; margin-bottom: 4px; }
  img { display: block; width: 100%; outline: 1px solid #5a616b; }
  .empty { display: flex; align-items: center; justify-content: center; text-align: center; padding: 12px; border: 2px dashed #8a929d; font-size: 17px; font-weight: 700; height: 402px; }
  .desk .empty { height: 260px; }
  .note { font-size: 13px; color: #ffd479; margin-top: 4px; }
`;

function figure(version, taken) {
  const notes = [...(taken.cut ? ["cut here, the screen goes on"] : []), ...taken.notes];
  const picture = taken.file ? `<img src="data:image/jpeg;base64,${readFileSync(taken.file).toString("base64")}" alt="">` : `<div class="empty">${escape(taken.empty)}</div>`;
  return `<figure><figcaption>${escape(version)}</figcaption>${picture}${notes.map((note) => `<p class="note">${escape(note)}</p>`).join("")}</figure>`;
}

function pageOf({ app, lists, day, screens, findings }) {
  const [old, next] = lists;
  const title = `${app[0].toUpperCase()}${app.slice(1)} app: ${old.version} beside ${next.version}`;
  const cover = `<section class="cover"><h1>${escape(title)}</h1><p>Commit ${escape(next.commit)}</p><p>Made on ${escape(day)}</p>
    <p>${screens.length} screens. On every pair, ${escape(old.version)} comes first: on the left, or on top.</p>
    <p>Turn the phone on its side to read the words in the pictures.</p>
    <p>${PRESSED}</p>
    <h3>Look first</h3>${findings.length ? `<ul>${findings.map((line) => `<li>${escape(line)}</li>`).join("")}</ul>` : "<p>The script found nothing to point at.</p>"}</section>`;
  const pages = screens.flatMap(({ title: name, widths }) =>
    Object.entries(widths).map(([width, pair]) => `<section class="${width}"><h2>${escape(name)}</h2><p class="width">${WIDTHS[width].label}</p><div class="pair">${pair.map((taken, i) => figure(lists[i].version, taken)).join("")}</div></section>`),
  );
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>${escape(title)}</title><style>${CSS}</style><body>${cover}${pages.join("")}</body></html>`;
}

/**
 * Writes the PDF and returns { pairs, findings, problems, html, screens }. `problems` are what the writer of a
 * list or of an app has to look at; the PDF is written all the same. The times are in milliseconds, and are
 * given by the self-test only.
 */
export async function compare({ old, oldList, next, newList, out, day, quiet = 1500, longest = 8000, answer = 60_000, patience = 3000 }) {
  checkOut(out);
  const lists = [readList(oldList), readList(newList, { commit: true })];
  const app = lists[0].app;
  if (lists[1].app !== app) throw new Refusal(`The two lists are of two apps: ${app} and ${lists[1].app}.`);
  const builds = [built(old, "old"), built(next, "new")];
  if (real(builds[0]) === real(builds[1])) throw new Refusal(`The old and the new build are the same folder: ${builds[0]}`);
  const times = { quiet, longest, answer, patience };
  const stands = today(app);

  const { chromium } = createRequire(join(REPO, "packages", "ui", "package.json"))("@playwright/test");
  const work = mkdtempSync(join(tmpdir(), "8gn1-compare-"));
  const folder = "/served/from/a-folder/";
  const servers = [];
  let browser;
  try {
    for (const build of builds) servers.push(await serve(build, folder));
    const bases = servers.map((server) => `http://127.0.0.1:${server.address().port}${folder}`);
    browser = await chromium.launch();

    const starts = [];
    for (const [i, which] of ["old", "new"].entries()) {
      const start = await take(browser, bases[i], { screen: { address: "" }, name: "start", width: "phone", into: work, day: stands, times });
      starts.push(start.first);
      if (!start.file) throw new Refusal(`The ${which} build (${lists[i].version}) does not start: ${start.empty}.`);
    }

    const nowhere = [];
    for (const i of [0, 1]) nowhere.push((await take(browser, bases[i], { screen: { address: NOWHERE }, name: "nowhere", width: "phone", into: work, day: stands, times })).first);
    // An app may show its start at such an address. Then a screen that is the start cannot be told from a
    // mistake: the start's own address, the drawer, which opens anywhere, and in the records app the list.
    const elsewhere = (name, i) => {
      if (nowhere[i] !== starts[i]) return nowhere[i];
      const { address } = lists[i].screens[name];
      const isStart = address === "" || name === "drawer on a phone" || (app === "records" && address === lists[i].screens.list?.address);
      return isStart ? undefined : nowhere[i];
    };

    const screens = [];
    // What the first page points at. The same thing at both widths is one line.
    const absent = [];
    const seen = new Map();
    const problems = [];
    for (const [name, title] of Object.entries(SCREENS[app])) {
      // A drawer is what a phone has in place of the navigation beside the page.
      const widths = name === "drawer on a phone" ? ["phone"] : ["phone", "desk"];
      const taken = {};
      for (const width of widths) {
        taken[width] = [];
        for (const i of [0, 1]) {
          const into = join(work, `${screens.length}-${i}`);
          mkdirSync(into, { recursive: true });
          const one = await take(browser, bases[i], { screen: lists[i].screens[name], name, width, into, day: stands, times, nowhere: elsewhere(name, i) });
          if (name === "loading" && one.file) {
            // The same screen with nothing held, once it has loaded. If the two are alike, this is not the loading state.
            // Into a folder of its own, or its picture would take the place of the loading one.
            const apart = `${into}-loaded`;
            mkdirSync(apart, { recursive: true });
            const loaded = await take(browser, bases[i], { screen: lists[i].screens[name], name: "loaded", width, into: apart, day: stands, times });
            if (loaded.words === one.words && loaded.bones === one.bones) {
              const doubt = "looks the same as once loaded, so it may not be the loading state";
              one.doubts.push(doubt);
              one.notes.unshift(doubt);
            }
          }
          taken[width].push(one);
          const where = `${title}, ${lists[i].version}, ${WIDTHS[width].label}`;
          if (one.problem) {
            problems.push(`${where}: ${one.problem}`);
          }
          for (const doubt of one.doubts ?? []) problems.push(`${where}: ${doubt}`);
          for (const note of [...(one.problem ? [one.short ?? one.empty] : []), ...one.notes]) {
            const line = `${title}, ${lists[i].version}: ${note}`;
            seen.set(line, [...(seen.get(line) ?? []), width]);
          }
        }
      }
      const without = lists.filter((list) => list.screens[name] === NOT_THERE).map((list) => list.version);
      if (without.length) absent.push(`${title}: ${NOT_THERE} in ${without.join(" and in ")}`);
      screens.push({ title, widths: taken });
    }

    const findings = [...absent, ...[...seen].map(([line, widths]) => `${line} (${widths.length > 1 ? "both widths" : WIDTHS[widths[0]].label})`)];
    const html = pageOf({ app, lists, day, screens, findings });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.setContent(html, { waitUntil: "load" });
    mkdirSync(dirname(resolve(out)), { recursive: true });
    await page.pdf({ path: resolve(out), preferCSSPageSize: true, printBackground: true });
    return { pairs: screens.reduce((sum, screen) => sum + Object.keys(screen.widths).length, 0), findings, problems, html, screens };
  } finally {
    if (browser) await within(browser.close(), 5000).catch(() => {});
    for (const server of servers) {
      server.closeAllConnections();
      server.close();
    }
    rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const a = args();
    const need = ["old", "old-list", "new", "new-list", "out"];
    if (a._.length || need.some((name) => typeof a[name] !== "string")) throw new Refusal(USAGE);
    const now = new Date();
    const day = typeof a.day === "string" ? a.day : [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
    if (!/^\d{4}-\d\d-\d\d$/.test(day)) throw new Refusal(`--day is a day such as 2027-01-11, not "${day}".`);
    const out = resolve(a.out);
    const result = await compare({ old: a.old, oldList: a["old-list"], next: a.new, newList: a["new-list"], out, day });
    const size = readFileSync(out).length;
    console.log(`Written to ${out}: ${(size / 1024 / 1024).toFixed(1)} MB.`);
    for (const line of result.findings) console.log(`  ${line}`);
    if (size > 10 * 1024 * 1024) console.log("IT IS OVER 10 MB, which is much for a phone.");
    if (result.problems.length) {
      console.error(`\nTo look at before it is sent, in the list or in the app:\n${result.problems.map((line) => `  - ${line}`).join("\n")}`);
      process.exitCode = 1;
    }
  } catch (error) {
    console.error(error instanceof Refusal ? error.message : error);
    process.exitCode = 2;
  }
}
