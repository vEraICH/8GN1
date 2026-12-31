// The second reader: draws pages in a browser, reads them as trees with a place and a size on each node, and hands them to
// the same rules as the code reader. Our samples are walked through their key frames: see steps.mjs.
//
//   node research/verifier/drawn/draw.mjs                       our samples, those of every plug-in, and the trial's own broken pages
//   node research/verifier/drawn/draw.mjs --exam <folder>       the kept screens of an exam (they are only read)
//   … --out FILE   also keep what was read        … --json   print the verifier's JSON
//   … --only NAME  one component or one screen, such as dialog, button/withIcon or N1-with-1
//   … --cost       what the names add to the size of a page
//   … --compare    with --exam: how far each page is from the exam's own picture of it
//
// Needs `pnpm install` and a release build of the verifier. Works in a temporary folder and removes it.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, extname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { nameThings, OPENS } from "./inside.mjs";
import { marks, promiseMarks, walkMarks } from "./marks.mjs";
import { CAMERAS, open, walk as steps } from "./steps.mjs";
import { walk } from "./walk.mjs";

const here = dirname(fileURLToPath(import.meta.url)), verifier = join(here, ".."), repo = join(verifier, "../..");
const ui = join(repo, "packages/ui");
const args = process.argv.slice(2);
const after = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const exam = after("--exam"), only = after("--only"), started = performance.now(), times = {};
const lap = (name, since) => (times[name] = Math.round(performance.now() - since));

const require = createRequire(join(ui, "package.json"));
const load = async (name) => import(pathToFileURL(require.resolve(name)).href);
const { build } = await load("vite");
const react = (await load("@vitejs/plugin-react")).default, tailwind = (await load("@tailwindcss/vite")).default;
const { chromium } = require("@playwright/test");

const table = JSON.parse(readFileSync(join(verifier, "table.json"), "utf8"));
// Our plug-ins: every folder packages/plugin-* with a manifest, which says of its components what the table says of ours.
const packages = join(repo, "packages");
const plugins = exam ? [] : readdirSync(packages).filter((name) => name.startsWith("plugin-") && existsSync(join(packages, name, "manifest.json"))).sort();
const facts = [table, ...plugins.map((name) => JSON.parse(readFileSync(join(packages, name, "manifest.json"), "utf8")))].flatMap((from) => Object.entries(from.components));
const writes = Object.fromEntries(facts.filter(([, f]) => f.writes).map(([n, f]) => [n, Object.entries(f.writes).map(([name, d]) => ({ name, default: d ?? undefined }))]));
const seenAt = Object.fromEntries(facts.filter(([, f]) => f.seen_at).map(([n, f]) => [n, f.seen_at]));
const drawsNothing = facts.filter(([, f]) => f.draws_nothing).map(([n]) => n);
// What opens by pointing: the elements that carry these components' names, for each kind.
const attribute = (name) => `[data-8gn1-${name.replace(/(?<=[a-z0-9])(?=[A-Z])/g, "-").toLowerCase()}]`;
const pointed = Object.fromEntries(Object.entries(table.pointed).map(([kind, names]) => [kind, names.map(attribute).join(", ")]));

const temp = realpathSync(mkdtempSync(join(tmpdir(), "verifier-")));
process.on("exit", () => rmSync(temp, { recursive: true, force: true }));

// ---- Build. The only change to a page is the step that writes the names: see jsx-runtime.js and register.js.
const settings = (root, outDir, alias, input) => ({
  root, configFile: false, logLevel: "error", base: "./",
  plugins: [
    react(), tailwind(),
    { name: "writes", resolveId: (id) => (id === "virtual:writes" ? "\0writes" : null), load: (id) => (id === "\0writes" ? `export default ${JSON.stringify(writes)}` : null) },
    { name: "plugins", resolveId: (id) => (id === "virtual:plugins" ? "\0plugins" : null), load: (id) => (id === "\0plugins" ? `${plugins.map((name, i) => `import * as p${i} from "@8gn1/${name}";`).join("\n")}\nexport default [${plugins.map((_, i) => `p${i}`).join(", ")}]` : null) },
    { name: "register", transformIndexHtml: { order: "pre", handler: (html) => html.replace("<script type=\"module\"", `<script type="module" src="/register-first.js"></script><script type="module"`) },
      resolveId: { order: "pre", handler: (id) => (id.endsWith("/register-first.js") ? join(temp, "step/register.js") : null) } },
  ],
  resolve: { alias: [
    { find: /^react\/jsx(-dev)?-runtime$/, replacement: join(temp, "step/jsx-runtime.js") },
    { find: "real-jsx-runtime", replacement: require.resolve("react/jsx-runtime") },
    ...alias,
  ] },
  build: { outDir, emptyOutDir: true, minify: false, reportCompressedSize: false, chunkSizeWarningLimit: 1e5, rollupOptions: { input } },
});
async function each(list, many, work) {
  const left = list.map((item, i) => [item, i]), out = [];
  await Promise.all(Array.from({ length: many }, async () => { for (let next = left.shift(); next; next = left.shift()) out[next[1]] = await work(next[0]); }));
  return out;
}

/** What to draw: a name, an address, and what to press. */
const screens = [];
let since = performance.now();
// The trial has no packages of its own: it borrows the ones @8gn1/ui is developed with.
mkdirSync(join(temp, "node_modules/@8gn1"), { recursive: true });
mkdirSync(join(temp, "step"));
for (const name of ["register.js", "jsx-runtime.js"]) cpSync(join(here, name), join(temp, "step", name));
for (const name of readdirSync(join(ui, "node_modules")).filter((n) => n !== "@8gn1" && !n.startsWith("."))) symlinkSync(join(ui, "node_modules", name), join(temp, "node_modules", name));
if (exam) {
  cpSync(join(exam, "package/package"), join(temp, "node_modules/@8gn1/ui"), { recursive: true });
  const runs = readdirSync(join(exam, "runs")).filter((r) => existsSync(join(exam, "runs", r, "project/src")) && (!only || r === only)).sort();
  for (const run of runs) {
    cpSync(join(exam, "runs", run, "project/src"), join(temp, "runs", run, "src"), { recursive: true });
    writeFileSync(join(temp, "runs", run, "index.html"), readFileSync(join(exam, "runs", run, "project/index.html"), "utf8").replace('"/src/', '"./src/'));
    const picture = join(exam, "runs", run, "pictures/desktop-0-start.png");
    screens.push({ name: run, url: `${run}/index.html`, page: true, steps: JSON.parse(readFileSync(join(repo, "exam/tasks", `${run.slice(0, 2)}.json`), "utf8")).steps, pictures: dirname(picture), day: existsSync(picture) ? statSync(picture).mtime : new Date() });
  }
  // One build of all of them, so that the library is built once.
  await build(settings(join(temp, "runs"), join(temp, "out"), [], runs.map((run) => join(temp, "runs", run, "index.html"))));
} else {
  const inside = (folder, of = "") => readdirSync(join(packages, folder), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => [join(packages, folder, d.name, `${d.name}.samples.tsx`), of + d.name]);
  const own_ = ["broken-drawn", "broken-walk", "broken-promises", "broken-steps"];
  const from = [...inside("ui/src/components"), ...plugins.flatMap((name) => inside(`${name}/src`, `${name}/`)), ...own_.map((name) => [join(verifier, `${name}.tsx`), name])].filter(([f]) => existsSync(f));
  for (const [file, of] of from) for (const [, name] of readFileSync(file, "utf8").matchAll(/^export (?:const|function) (\w+)/gm)) {
    if (only && ![`${of}/${name}`, of, of.split("/").at(-1)].includes(only)) continue;
    const own = own_.includes(of), sample = of !== "broken-drawn";
    screens.push({ name: `${of}/${name}`, url: `pages/index.html?of=${own ? file.split("/").at(-1) : relative(packages, file)}&name=${name}${own ? "&bare" : ""}`, page: !sample, steps: [], sample, day: new Date() });
  }
  mkdirSync(join(temp, "pages"));
  for (const name of ["index.html", "pages.tsx", "pages.css"]) writeFileSync(join(temp, "pages", name), readFileSync(join(here, name), "utf8").replaceAll("../../../packages", relative(join(temp, "pages"), packages)));
  for (const name of own_) cpSync(join(verifier, `${name}.tsx`), join(temp, `${name}.tsx`));
  await build(settings(join(temp, "pages"), join(temp, "out/pages"), [{ find: /^@8gn1\/ui$/, replacement: join(ui, "src/index.ts") }, { find: /^@8gn1\/ui\/plugin$/, replacement: join(ui, "src/plugin.ts") }, { find: /^@8gn1\/(plugin-[a-z0-9-]+)$/, replacement: `${packages}/$1/src/index.ts` }]));
}
lap("build", since);

// ---- Draw and read.
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png" };
const server = createServer((request, response) => {
  const path = join(temp, "out", decodeURIComponent(new URL(request.url, "http://x").pathname));
  if (!path.startsWith(temp) || !existsSync(path)) return response.writeHead(404).end();
  response.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream" }).end(readFileSync(path));
});
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
const address = `http://127.0.0.1:${server.address().port}`;
since = performance.now();
const browser = await chromium.launch();
lap("start the browser", since);
since = performance.now();

const DESK = { width: 1280, height: 800 }, PHONE = { width: 390, height: 844 };
const byHand = new Set(), problems = [];
/** Reads the page as it stands, on a desk and on a phone. The same element has the same key in both. */
async function read(page, name, states) {
  for (const [width, size] of [["desk", DESK], ["phone", PHONE]]) {
    await page.setViewportSize(size);
    // Two drawn frames, so that what listens to the width has answered.
    await page.waitForTimeout(60);
    (await page.evaluate((nothing) => globalThis.__nameTheRest(nothing), drawsNothing)).forEach((n) => byHand.add(n));
    const shown = await page.evaluate(() => ({ width: innerWidth, height: innerHeight, x: scrollX, y: scrollY }));
    states.push({ name, camera: width, window: shown, nodes: await page.evaluate(walk, { seenAt }) });
  }
  await page.setViewportSize(DESK);
}
/** From exam/mark.mjs. */
async function press(page, step) {
  if (step.wait) return page.waitForTimeout(step.wait);
  if (step.press) return page.keyboard.press(step.press);
  const target = step.click ?? step.hover;
  const found = (target.within ? page.getByRole(target.within).last() : page).getByRole(target.role, { name: new RegExp(target.name, "i") });
  const one = target.last ? found.last() : found.first();
  return step.hover ? one.hover({ timeout: 3000 }) : one.click({ timeout: 3000 });
}
const waiting = (page) => page.evaluate(() => [...document.querySelectorAll("[data-8gn1-skeleton]")].some((e) => e.checkVisibility()));
/** A part whose code comes later, such as the editor, is there when no file is on its way. React then shows it after a moment. */
async function arrived(page) {
  do await page.waitForTimeout(100); while (page.onItsWay > 0);
  await page.clock.runFor(1000);
}
/** A sample is walked, through each camera on a page of its own. */
const said = [];
async function walked(screen) {
  const states = [];
  let body = "";
  for (const camera of CAMERAS) {
    const page = await open(browser, camera);
    page.on("pageerror", (e) => problems.push(`${screen.name}: ${String(e).slice(0, 200)}`));
    // What the walk writes on the page is not a change of the page.
    const name = async (p) => (await p.evaluate((nothing) => window.__tree.quietly(() => globalThis.__nameTheRest(nothing)), drawsNothing)).forEach((n) => byHand.add(n));
    try {
      const got = await steps({ page, url: `${address}/${screen.url}`, camera, seenAt, pointed, name });
      states.push(...got.states);
      said.push(...got.said.map((line) => ({ screen: screen.name, ...line })));
      if (camera.name === "desk" && args.includes("--cost")) body = await page.content();
    } catch (error) {
      problems.push(`${screen.name} · ${camera.name}: the walk stopped: ${String(error).split("\n")[0].slice(0, 200)}`);
      process.exitCode = 1;
    }
    await page.close();
  }
  if (args.includes("--cost")) html.push(body);
  return { name: screen.name, page: screen.page, sample: true, states };
}
async function draw(screen) {
  if (screen.sample) return walked(screen);
  const page = await browser.newPage({ viewport: DESK, reducedMotion: "reduce" });
  page.on("pageerror", (e) => problems.push(`${screen.name}: ${String(e).slice(0, 200)}`));
  await page.addInitScript(nameThings, OPENS);
  page.onItsWay = 0;
  page.on("request", () => page.onItsWay++);
  for (const end of ["requestfinished", "requestfailed"]) page.on(end, () => page.onItsWay--);
  let body = "";
  const states = [], day = screen.day.getTime();
  // Time stands still while the page starts, so what it shows while it waits can be read before the wait is over.
  if (screen.page) { await page.clock.install({ time: day - 3.6e6 }); await page.clock.pauseAt(day); }
  await page.goto(`${address}/${screen.url}`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  {
    const loading = await waiting(page);
    if (screen.pictures && args.includes("--compare")) await compare(page, screen, loading);
    if (loading) await read(page, "loading", states);
    await page.clock.runFor(6000);
    await arrived(page);
    await read(page, "start", states);
    body = await page.content();
    await page.clock.resume();
    for (const [i, step] of screen.steps.entries()) {
      if (step.wait) continue;
      try { await press(page, step); } catch { problems.push(`${screen.name}: could not "${step.name}"`); continue; }
      await page.waitForTimeout(300);
      await read(page, `step${i + 1}`, states);
    }
  }
  if (args.includes("--cost")) html.push(body);
  await page.close();
  return { name: screen.name, page: screen.page, sample: false, states };
}

const far = [];
/** How many pixels of a page differ from the exam's picture of it. */
async function compare(page, screen, loading) {
  if (!loading) { await page.clock.runFor(400); await arrived(page); }
  for (const [name, size] of [["desktop", DESK], ["phone", PHONE]]) {
    await page.setViewportSize(size);
    await page.waitForTimeout(60);
    const pictures = [readFileSync(join(screen.pictures, `${name}-0-start.png`)), await page.screenshot({ fullPage: true })].map((p) => `data:image/png;base64,${p.toString("base64")}`);
    const other = await browser.newPage();
    far.push({ name: `${screen.name} ${name}`, ...(await other.evaluate(async (urls) => {
      const [a, b] = await Promise.all(urls.map(async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = new OffscreenCanvas(i.width, i.height).getContext("2d"); c.drawImage(i, 0, 0); return { w: i.width, h: i.height, d: c.getImageData(0, 0, i.width, i.height).data }; }));
      if (a.w !== b.w || a.h !== b.h) return { size: `${a.w}×${a.h} and ${b.w}×${b.h}` };
      let n = 0;
      for (let i = 0; i < a.d.length; i += 4) if (Math.abs(a.d[i] - b.d[i]) + Math.abs(a.d[i + 1] - b.d[i + 1]) + Math.abs(a.d[i + 2] - b.d[i + 2]) > 12) n++;
      return { pixels: n };
    }, pictures)) });
    await other.close();
  }
  await page.setViewportSize(DESK);
}

const html = [];
const read_ = await each(screens, 6, draw);
lap("draw and read", since);
await browser.close();
server.close();

// ---- Hand over to the rules.
const file = after("--out") ?? join(temp, "drawn.json");
const ofWalk = (screen) => screen.name.startsWith("broken-walk/");
/** The files that hold pages of the promises, each with its marks. */
const PROMISE_PAGES = ["broken-promises", "broken-steps"];
const ofPromises = (screen) => PROMISE_PAGES.includes(screen.name.split("/")[0]);
writeFileSync(file, JSON.stringify(read_.filter((screen) => !ofWalk(screen))));
since = performance.now();
const binary = join(verifier, "target/release/verifier");
const out = execFileSync(binary, ["--drawn", file, ...(args.includes("--json") ? ["--json"] : [])], { encoding: "utf8", maxBuffer: 1 << 28 });
lap("rules, with reading the file", since);
process.stdout.write(out);
const say = args.includes("--json") ? console.error : console.log;
say(`\n${screens.length} screens. Named by hand, because they pass no attributes on: ${[...byHand].sort().join(", ") || "none"}`);
if (!exam && !only) {
  const json = args.includes("--json") ? out : execFileSync(binary, ["--drawn", file, "--json"], { encoding: "utf8", maxBuffer: 1 << 28 });
  const { pages, wrong } = marks(join(verifier, "broken-drawn.tsx"), JSON.parse(json).reports);
  say(`The trial's own pages: ${pages - wrong.length} of ${pages} are reported as marked.${wrong.map((w) => `\n  ${w}`).join("")}`);
  if (wrong.length) process.exitCode = 1;
}
// The promises' own pages, on a full run and when one of them is asked for.
if (!exam && read_.some(ofPromises)) {
  const json = JSON.parse(args.includes("--json") ? out : execFileSync(binary, ["--drawn", file, "--json"], { encoding: "utf8", maxBuffer: 1 << 28 }));
  let count = 0;
  const wrong = [];
  for (const file of PROMISE_PAGES) {
    const tried = read_.filter((screen) => screen.name.startsWith(`${file}/`)).map((screen) => screen.name.split("/")[1]);
    count += tried.length;
    wrong.push(...promiseMarks(join(verifier, `${file}.tsx`), file, json.reports, tried).wrong);
  }
  say(`The promises' own pages: ${count} tried, ${wrong.length} differ from their marks.${wrong.map((w) => `\n  ${w}`).join("")}`);
  if (wrong.length) process.exitCode = 1;
}
// The walk's own pages, on a full run and when one of them is asked for.
if (!exam && read_.some(ofWalk)) {
  const { pages, wrong } = walkMarks(join(verifier, "broken-walk.tsx"), read_, said);
  const asked_ = only ? wrong.filter((w) => read_.some((screen) => w.startsWith(`${screen.name.split("/")[1]} `))) : wrong;
  say(`The walk's own pages: ${only ? read_.filter(ofWalk).length : pages} tried, ${asked_.length} differ from their marks.${asked_.map((w) => `\n  ${w}`).join("")}`);
  if (asked_.length) process.exitCode = 1;
}
// A sample that marks its trigger and was not opened is a screen that nobody looked at. That must not look like "clean".
const marked = (state) => state.nodes.some((node) => node.props?.["data-sample-trigger"]);
const shut = read_.filter((screen) => screen.sample && !ofWalk(screen) && screen.states.some(marked) && !screen.states.some((state) => state.marked));
if (shut.length) {
  say(`Marked, and not opened: ${shut.map((screen) => screen.name).join(", ")}`);
  process.exitCode = 1;
}
if (html.length) {
  // The page as a server would send it, without names and with three ways to write them.
  const NAME = / data-8gn1-([a-z-]+)="([^"]*)"/g, camel = (n) => n.replace(/(?:^|-)(\w)/g, (_, c) => c.toUpperCase());
  const usual = (n, o) => { const [option, value] = o.split("="); return String(writes[camel(n)]?.find((w) => w.name === option)?.default) === value; };
  const ways = {
    "without names": (h) => h.replace(NAME, ""),
    "one attribute for each component, every option": (h) => h,
    "the same, without options that have their usual value": (h) => h.replace(NAME, (_, n, v) => ` data-8gn1-${n}="${v.split(" ").filter((o) => o && !usual(n, o)).join(" ")}"`),
    "one shared attribute for the name, one for the options": (h) => h.replace(NAME, (_, n, v) => ` data-ui="${camel(n)}"${v ? ` data-ui-options="${v}"` : ""}`),
  };
  const plain = html.map(ways["without names"]), size = (list, f) => list.reduce((sum, h) => sum + f(h), 0) / list.length;
  const raw = (h) => Buffer.byteLength(h), small = (h) => gzipSync(h).length;
  say(`Size of a page (its elements only), the mean of ${html.length}; ${Math.round(size(html, (h) => [...h.matchAll(NAME)].length) * 10) / 10} names on a page:`);
  for (const [name, way] of Object.entries(ways)) {
    const list = html.map(way), a = size(list, raw), b = size(list, small);
    say(`  ${name}: ${Math.round(a)} bytes (+${(100 * a / size(plain, raw) - 100).toFixed(1)}%), compressed ${Math.round(b)} (+${Math.round(b - size(plain, small))}, +${(100 * b / size(plain, small) - 100).toFixed(1)}%)`);
  }
}
if (problems.length) say(`Problems:\n  ${problems.join("\n  ")}`);
if (far.length) say(`Beside the exam's own pictures: ${far.filter((f) => f.pixels === 0).length} of ${far.length} are the same.\n${far.filter((f) => f.pixels !== 0).map((f) => `  ${f.name}: ${f.size ?? `${f.pixels} pixels differ`}`).join("\n")}`);
// ---- What the walk did.
const frames = read_.filter((screen) => screen.sample && !ofWalk(screen) && !ofPromises(screen)).flatMap((screen) => screen.states);
if (frames.length) {
  const count = (key) => Object.entries(Object.groupBy(frames, (f) => f[key])).map(([name, list]) => `${name} ${list.length}`).join(", ");
  say(`\nThe walk: ${frames.length} frames. By camera: ${count("camera")}. By kind: ${count("frame")}.`);
  const ofSamples = said.filter((line) => !line.screen.startsWith("broken-"));
  const lines = ofSamples.filter((line) => line.what !== "not pointed at");
  for (const [what, list] of Object.entries(Object.groupBy(lines, (line) => line.what))) {
    // The same step through several cameras is one line.
    const byStep = Object.groupBy(list, (line) => `${line.screen} · ${line.frame}${line.more ? ` (${line.more})` : ""}`);
    say(`${what}: ${list.length}, on ${Object.keys(byStep).length} steps\n${Object.entries(byStep).map(([step, at]) => `  ${step} · ${at.map((l) => l.camera).join(", ")}`).sort().join("\n")}`);
  }
}
// What opens by pointing is counted, not listed: a sample marks what is walked. Cameras see the same things, so each sample
// counts with the camera that sees the most.
if (frames.length) {
  const most = {};
  for (const [, ofScreen] of Object.entries(Object.groupBy(said.filter((line) => line.what === "not pointed at" && !line.screen.startsWith("broken-")), (line) => line.screen))) {
    for (const kind of Object.keys(table.pointed)) {
      const counts = CAMERAS.map((camera) => ofScreen.filter((line) => line.camera === camera.name && line.frame.startsWith(`${kind}: `)).length);
      if (Math.max(...counts)) most[kind] = (most[kind] ?? 0) + Math.max(...counts);
    }
  }
  say(`Not pointed at, and so not walked (a sample marks what is): ${Object.keys(table.pointed).map((kind) => `${kind} ${most[kind] ?? 0}`).join(", ")}.`);
}
say(`Took ${Math.round(performance.now() - started)} ms: ${Object.entries(times).map(([n, t]) => `${n} ${t}`).join(", ")}.`);
