#!/usr/bin/env node
// Builds the page on which the owner rates pictures, blind: look/out/rating.html, one file, pictures inside.
// The order is fixed by the seed below, so the same page can be built again; repeats are kept far from their twins.
import { spawn } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const ui = join(here, "../../packages/ui");
const req = createRequire(join(ui, "package.json"));
const { chromium } = req("@playwright/test");
const set = JSON.parse(readFileSync(join(here, "set.json"), "utf8"));
// node look/rating/build.mjs <id> <id> …  builds a short page with only those pictures and no repeats.
const only = process.argv.slice(2);
if (only.length) { set.pictures = only; set.repeats = []; }
const index = readFileSync(join(ui, "src/components/index.md"), "utf8");
const purpose = Object.fromEntries([...index.matchAll(/^\| (.+?) \| (.+?) \| \[.+?\]\(([a-z-]+)\//gm)].map((m) => [m[3], { title: m[1], purpose: m[2] }]));
// A component of a plug-in keeps the name it is rated under. Its sample and its purpose are in the plug-in's own folder.
const packages = join(here, "../../packages"), pluginOf = {};
for (const folder of readdirSync(packages).filter((name) => name.startsWith("plugin-"))) {
  for (const part of readdirSync(join(packages, folder, "src"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)) {
    const text = readFileSync(join(packages, folder, "src", part, `${part}.md`), "utf8");
    pluginOf[part] = folder.slice("plugin-".length);
    purpose[part] = { title: /^# (.+)$/m.exec(text)[1], purpose: /## Purpose\s+([^\n]+)/.exec(text)[1] };
  }
}

// A small fixed shuffle (mulberry32), so the order is the same on every build.
let seed = 20261225;
const rand = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const order = [...set.pictures];
for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
// The pictures that will be repeated are moved into the first ten places, and the repeats come last, so every
// repeat is at least fourteen places after its first showing.
for (const id of set.repeats) {
  const from = order.indexOf(id);
  if (from < 10 || order.length < 12) continue;
  let to;
  do to = Math.floor(rand() * 10); while (set.repeats.includes(order[to]));
  [order[from], order[to]] = [order[to], order[from]];
}
const items = [...order.map((id) => ({ id, repeat: false })), ...set.repeats.map((id) => ({ id, repeat: true })).sort(() => rand() - 0.5)];

const PORT = 4192;
const viteBin = join(dirname(req.resolve("vite/package.json")), "bin/vite.js");
const server = spawn(process.execPath, [viteBin, "--config", "screenshots/vite.config.ts", "--port", String(PORT), "--strictPort"], { cwd: ui, stdio: "ignore" });
process.on("exit", () => server.kill());
for (let i = 0; ; i++) {
  try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* not up yet */ }
  if (i > 100) throw new Error("the sample server did not start");
  await new Promise((r) => setTimeout(r, 200));
}

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
const shots = {};
for (const id of set.pictures) {
  const [component, sample] = id.split("/");
  const page = await context.newPage();
  await page.goto(`http://localhost:${PORT}/?${pluginOf[component] ? `plugin=${pluginOf[component]}&` : ""}component=${component}&sample=${sample}&theme=light`);
  await page.locator("[data-sample-ready]").waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.locator('[role="status"]', { hasText: "Loading" }).waitFor({ state: "detached" }).catch(() => {});
  const trigger = page.locator("[data-sample-trigger]").first();
  if ((await trigger.count()) > 0) {
    if ((await trigger.getAttribute("data-sample-trigger")) === "hover") await trigger.hover();
    else await trigger.click();
    await page.locator('[role="dialog"], [role="menu"], [role="tooltip"], [data-radix-popper-content-wrapper], [data-swipe-direction]').first().waitFor();
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
  }
  // Crop to what there is to look at: the opened layer if there is one, else the things drawn, not their empty row.
  const clip = await page.evaluate(() => {
    const layer = document.querySelector('[role="dialog"], [role="alertdialog"]');
    const root = layer ?? document.body;
    const shown = (e) => { const s = getComputedStyle(e); return s.visibility !== "hidden" && s.display !== "none"; };
    // Things drawn: anything with a line or a ground, and every control and picture. A row that only lays things
    // out is as wide as the page and is not something to look at; a table is.
    const drawn = [...root.querySelectorAll("*")].filter((e) => {
      const r = e.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || !shown(e) || e.hasAttribute("data-sample-ready") || e.id === "root") return false;
      const s = getComputedStyle(e);
      const painted = parseFloat(s.borderTopWidth) > 0 || !/rgba?\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor) || e.matches("svg, img, input, textarea, select, button");
      return painted && (r.width < 1000 || !!e.closest("table"));
    }).map((e) => e.getBoundingClientRect());
    // And the words themselves, measured as words, not as the wide rows that hold them.
    const words = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim() || !n.parentElement || !shown(n.parentElement)) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      const r = range.getBoundingClientRect();
      if (r.width > 1 && r.height > 1) words.push(r);
    }
    // With an opened layer, the thing that opened it belongs in the picture only when it sits right beside the
    // layer, as a field does above its list. A dialog's opener is far away, under the dimmed page: including it
    // gave a picture that was mostly grey, which spoiled three pictures of the first rating.
    const opener = layer ? document.querySelector("[data-sample-trigger]") : null;
    const lr = layer?.getBoundingClientRect();
    const or = opener?.getBoundingClientRect();
    const beside = lr && or && or.bottom > lr.top - 48 && or.top < lr.bottom + 48 && or.right > lr.left - 48 && or.left < lr.right + 48;
    const rs = [...(layer ? [lr] : []), ...(beside ? [or] : []), ...drawn, ...words];
    const b = rs.reduce((a, r) => ({ x0: Math.min(a.x0, r.left), y0: Math.min(a.y0, r.top), x1: Math.max(a.x1, r.right), y1: Math.max(a.y1, r.bottom) }), { x0: 1e9, y0: 1e9, x1: 0, y1: 0 });
    const pad = 20;
    const x = Math.max(0, b.x0 - pad), y = Math.max(0, b.y0 - pad);
    return { x, y, width: Math.min(1280, b.x1 + pad) - x, height: Math.min(800, b.y1 + pad) - y };
  });
  const png = await page.screenshot({ clip, type: "png" });
  mkdirSync(join(here, "../out/shots"), { recursive: true });
  writeFileSync(join(here, "../out/shots", id.replace("/", "-") + ".png"), png);
  shots[id] = { data: png.toString("base64"), width: Math.round(clip.width), height: Math.round(clip.height) };
  await page.close();
}
await browser.close();
server.kill();

const data = items.map(({ id, repeat }, i) => ({ n: i + 1, id, repeat, ...purpose[id.split("/")[0]], w: shots[id].width, h: shots[id].height }));
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>8GN1 look ratings</title>
<style>
  :root { color-scheme: light; --ink: #1d1f20; --soft: #5a5f63; --line: #dcdee0; --ground: #f4f5f5; --accent: #6e4fd4; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Inter Variable", Inter, "Segoe UI", system-ui, sans-serif; color: var(--ink); background: #fff; -webkit-text-size-adjust: 100%; }
  main { max-width: 720px; margin: 0 auto; padding: 20px 16px 48px; }
  h1 { font-size: 24px; margin: 8px 0 12px; letter-spacing: -0.01em; }
  p { font-size: 16px; line-height: 1.5; color: var(--soft); margin: 0 0 12px; }
  .bar { height: 4px; background: var(--ground); border-radius: 2px; overflow: hidden; margin: 4px 0 6px; }
  .bar i { display: block; height: 100%; background: var(--accent); }
  .count { font-size: 13px; color: var(--soft); display: flex; justify-content: space-between; }
  .what { font-size: 15px; margin: 14px 0 10px; color: var(--soft); }
  .what b { color: var(--ink); font-weight: 600; }
  .shot { background: #eff0f0; border: 1px solid var(--line); border-radius: 10px; padding: 0; overflow: auto; text-align: center; }
  .shot img { display: block; margin: 0 auto; max-width: 100%; height: auto; }
  .shot.wide img { max-width: none; }
  .hint { font-size: 13px; color: var(--soft); margin: 6px 0 0; }
  .link { font: inherit; color: var(--accent); background: none; border: 0; padding: 8px 0; text-decoration: underline; cursor: pointer; }
  fieldset { border: 0; padding: 0; margin: 18px 0 0; }
  legend { font-size: 16px; font-weight: 600; padding: 0; margin-bottom: 8px; }
  .opts { display: flex; gap: 8px; flex-wrap: wrap; }
  .opts button { flex: 1 1 0; min-width: 56px; min-height: 48px; padding: 8px 6px; font: inherit; font-size: 14px; color: var(--ink); background: #fff; border: 1px solid var(--line); border-radius: 10px; cursor: pointer; }
  .opts button b { display: block; font-size: 17px; }
  .opts button[aria-pressed="true"] { background: var(--accent); border-color: var(--accent); color: #fff; }
  .opts button:focus-visible, .nav button:focus-visible { outline: 3px solid #b9a8f2; outline-offset: 2px; }
  textarea { width: 100%; min-height: 48px; margin-top: 8px; font: inherit; font-size: 16px; padding: 10px; border: 1px solid var(--line); border-radius: 10px; }
  .nav { display: flex; gap: 10px; margin-top: 24px; }
  .nav button { flex: 1; min-height: 50px; font: inherit; font-size: 16px; font-weight: 600; border-radius: 10px; border: 1px solid var(--line); background: #fff; color: var(--ink); cursor: pointer; }
  .nav button.go { background: var(--ink); border-color: var(--ink); color: #fff; }
  .nav button:disabled { opacity: 0.4; cursor: default; }
  pre { white-space: pre-wrap; word-break: break-all; font-size: 12px; background: var(--ground); border-radius: 10px; padding: 12px; max-height: 220px; overflow: auto; }
  ul { color: var(--soft); font-size: 16px; line-height: 1.5; padding-left: 20px; }
</style>
</head>
<body>
<main id="app"></main>
<script>
const SET = ${JSON.stringify({ questions: set.questions, note: set.note_question ?? null, items: data })};
const SHOTS = ${JSON.stringify(Object.fromEntries(Object.entries(shots).map(([k, v]) => [k, v.data])))};
const KEY = "8gn1-look-ratings-" + SET.items.map((it) => it.id).join("|").length + "-" + SET.items.length + "-v2";
let answers = {}, at = -1, full = false;
try { const saved = JSON.parse(localStorage.getItem(KEY) || "null"); if (saved) { answers = saved.answers || {}; at = saved.at ?? -1; } } catch (e) {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ answers, at })); } catch (e) {} };
const app = document.getElementById("app");
const el = (tag, attrs = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === "class") n.className = v; else if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else if (v !== false && v != null) n.setAttribute(k, v); } for (const kid of kids.flat()) n.append(kid); return n; };
const done = (n) => SET.questions.every((q) => answers[n] && answers[n][q.id]);

function start() {
  app.replaceChildren(
    el("h1", {}, "8GN1 look ratings"),
    el("p", {}, "You will see " + SET.items.length + " pictures of components, one at a time, with " + (SET.questions.length === 1 ? "one quick question" : SET.questions.length + " quick questions") + " about each. About " + Math.max(1, Math.round(SET.items.length / 2)) + " minutes."),
    el("ul", {},
      el("li", {}, "Go with your first impression. There are no right answers: your taste is the reference."),
      el("li", {}, "Judge the picture as it is, not the component you know."),
      el("li", {}, "Your answers stay on this device until you copy them at the end. You can close the page and come back.")),
    el("div", { class: "nav" }, el("button", { class: "go", onclick: () => { at = Math.max(0, SET.items.findIndex((it) => !done(it.n))); keep(); show(); } }, Object.keys(answers).length ? "Continue" : "Start")));
}

function show() {
  if (at >= SET.items.length) return finish();
  const it = SET.items[at];
  const a = (answers[it.n] = answers[it.n] || {});
  const wide = it.w > 688;
  const img = el("img", { src: "data:image/png;base64," + SHOTS[it.id], alt: "A picture of the " + it.title + " component", width: wide && full ? it.w : Math.min(it.w, 688) });
  const groups = SET.questions.map((q) => el("fieldset", {}, el("legend", {}, q.ask),
    el("div", { class: "opts" }, q.answers.map(([v, label]) => el("button", { type: "button", "aria-pressed": String(a[q.id] === v), onclick: () => { a[q.id] = v; keep(); show(); } }, q.id === "calm" ? [el("b", {}, v), label] : label))),
    q.id === "remove" && a.remove === "yes" ? el("textarea", { placeholder: "What? (optional)", "aria-label": "What could be removed", oninput: (e) => { a.what = e.target.value; keep(); } }, a.what || "") : []))
    .concat(SET.note ? [el("fieldset", {}, el("legend", {}, SET.note), el("textarea", { placeholder: "Optional. A few words are enough.", "aria-label": SET.note, oninput: (e) => { a.what = e.target.value; keep(); } }, a.what || ""))] : []);
  app.replaceChildren(
    el("div", { class: "count" }, el("span", {}, "Picture " + (at + 1) + " of " + SET.items.length), el("span", {}, Math.round((SET.items.filter((x) => done(x.n)).length / SET.items.length) * 100) + "% done")),
    el("div", { class: "bar" }, el("i", { style: "width:" + ((at + 1) / SET.items.length) * 100 + "%" })),
    el("p", { class: "what" }, el("b", {}, it.title + ". "), it.purpose),
    el("div", { class: "shot" + (wide && full ? " wide" : "") }, img),
    ...(wide ? [el("p", { class: "hint" }, full ? "Actual size. Slide the picture sideways to see all of it. " : "This one is wide, so it is shown smaller. ", el("button", { type: "button", class: "link", onclick: () => { full = !full; show(); } }, full ? "Fit to the screen" : "Show actual size"))] : []),
    ...groups,
    el("div", { class: "nav" },
      el("button", { type: "button", disabled: at === 0, onclick: () => { at--; full = false; keep(); show(); scrollTo(0, 0); } }, "Back"),
      el("button", { type: "button", class: "go", disabled: !done(it.n), onclick: () => { at++; full = false; keep(); show(); scrollTo(0, 0); } }, at === SET.items.length - 1 ? "Finish" : "Next")));
}

function finish() {
  const out = "8GN1-LOOK-RATINGS v2 " + JSON.stringify(SET.items.map((it) => [it.n, it.id, it.repeat ? 1 : 0, ...SET.questions.map((q) => answers[it.n][q.id]), answers[it.n].what || ""]));
  const status = el("p", { role: "status" }, "");
  app.replaceChildren(
    el("h1", {}, "Done. Thank you."),
    el("p", {}, "Copy your answers and paste them into the chat."),
    el("div", { class: "nav" }, el("button", { class: "go", onclick: async () => { try { await navigator.clipboard.writeText(out); status.textContent = "Copied. Paste it into the chat."; } catch (e) { status.textContent = "Could not copy by itself. Select the text below and copy it."; } } }, "Copy my answers")),
    status,
    el("pre", {}, out),
    el("div", { class: "nav" }, el("button", { onclick: () => { at = SET.items.length - 1; keep(); show(); } }, "Go back and change an answer")));
}
at >= 0 && Object.keys(answers).length ? (at >= SET.items.length ? finish() : show()) : start();
</script>
</body>
</html>
`;
mkdirSync(join(here, "../out"), { recursive: true });
writeFileSync(join(here, "../out/rating.html"), html);
writeFileSync(join(here, "../out/rating-order.json"), JSON.stringify(data, null, 1));
console.log(`wrote look/out/rating.html: ${data.length} pictures, ${(html.length / 1e6).toFixed(1)} MB`);
console.log(data.map((d) => `${d.n}. ${d.id}${d.repeat ? " (repeat)" : ""} ${d.w}x${d.h}`).join("\n"));
process.exit(0);
