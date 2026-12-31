// Asks our Popover of today and the trial the same questions, in real browsers, and prints the answers side by side.
// Since #278 our Popover no longer stands on Radix. The report compares with the one that did, at commit 50f9ac7.
//
//   node research/overlays/run.mjs                      the browsers that Playwright has installed here
//   … --old        WebKit 16.4, 17.4, 18.2 and 26.0 in place of today's browsers. Fetches them once, about 300 MB, into a temporary folder
//   … --all        print every answer, not only where the two differ
//   … --only WORDS only the questions with these words in them, and not the places
//   … --pictures FOLDER   keep the pictures of both panels
//   … --build      only builds the pages, and ends. `Check` asks this of every pull request
//   … --serve      only show the page, on this computer
//   … --phone      the same, and open to every device on the same network, for a phone
//   … --safari     opens the page in Safari on this Mac, where it checks itself
//   … --toast      asks our toasts instead, in the same browsers, and says what is wrong. With --old and --only too
//   … --at-once 4  with --toast: four questions at a time. Quicker, and only to be believed on a quiet machine
//   … --size       what each of the two adds to an app
//
// Needs `pnpm install`. Builds into a temporary folder.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { networkInterfaces, tmpdir } from "node:os";
import { dirname, extname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";

const here = dirname(fileURLToPath(import.meta.url)), ui = join(here, "../../packages/ui");
const args = process.argv.slice(2), after = (n) => args[args.indexOf(n) + 1];
const require = createRequire(join(ui, "package.json"));
const load = async (n) => import(pathToFileURL(require.resolve(n)).href);
const { build } = await load("vite"), react = (await load("@vitejs/plugin-react")).default, tailwind = (await load("@tailwindcss/vite")).default;
const temp = realpathSync(mkdtempSync(join(tmpdir(), "overlays-")));
process.on("exit", () => rmSync(temp, { recursive: true, force: true }));
process.on("SIGINT", () => process.exit());

// The trial has no packages of its own: it borrows the ones @8gn1/ui is developed with.
const borrow = { name: "borrow", enforce: "pre", resolveId: (id) => (/^react(-dom)?(\/|$)/.test(id) ? require.resolve(id) : null) };
// A plug-in's page imports @8gn1/ui by name, and this run builds no package first.
const resolve = { alias: [{ find: /^@8gn1\/ui$/, replacement: join(ui, "src/index.ts") }, { find: /^@8gn1\/ui\/plugin$/, replacement: join(ui, "src/plugin.ts") }, { find: /^@8gn1\/plugin-chart$/, replacement: join(ui, "../plugin-chart/src/index.ts") }] };
const settings = (more) => ({ root: here, base: "./", configFile: false, logLevel: "error", plugins: [borrow, react(), tailwind()], resolve, ...more });

if (args.includes("--size")) {
  const own = (n) => `export * from ${JSON.stringify(join(ui, `src/components/${n}/${n}`))}`;
  const entries = { "our Popover": own("popover"), "our HoverCard": own("hover-card"), "our Tooltip": own("tooltip"), "our Combobox": own("combobox"), "our DropdownMenu": own("dropdown-menu"), "our Toast": own("toast"), "our Dialog": own("dialog"), "our seven together": ["popover", "hover-card", "tooltip", "combobox", "dropdown-menu", "toast", "dialog"].map(own).join(";"), "the trial": `export * from ${JSON.stringify(join(here, "popover.tsx"))}` };
  const base = await size(`export { cn } from ${JSON.stringify(join(ui, "src/lib/cn"))}; export { Slot } from ${JSON.stringify(join(ui, "src/lib/slot"))}; export * from ${JSON.stringify(join(ui, "src/lib/variants"))};`);
  for (const [name, code] of Object.entries(entries)) { const s = await size(code); console.log(`${name}: ${s.raw} bytes, compressed ${s.gz} (without cn, Slot and variants: ${s.gz - base.gz})`); }
  const css = readFileSync(join(here, "popover.css"));
  console.log(`the trial's own style sheet: ${css.length} bytes, compressed ${gzipSync(css).length}`);
  process.exit();
}
async function size(code) {
  const entry = join(temp, "entry.js");
  writeFileSync(entry, code);
  const out = await build(settings({ plugins: [], esbuild: { jsx: "automatic" }, build: { write: false, minify: true, lib: { entry, formats: ["es"], fileName: "x" }, rollupOptions: { external: /^react(-dom)?(\/|$)/ } } }));
  const text = [out].flat()[0].output.filter((o) => o.type === "chunk").map((o) => o.code).join("");
  return { raw: Buffer.byteLength(text), gz: gzipSync(text).length };
}

await build(settings({ build: { outDir: join(temp, "out"), emptyOutDir: true, minify: args.includes("--phone"), cssMinify: false, chunkSizeWarningLimit: 1e5, target: "safari16.4", cssTarget: "safari16.4" } }));
if (args.includes("--build")) process.exit();
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };
let heard = () => {};
const server = createServer((q, r) => {
  if (q.method === "POST") {
    let text = "";
    q.on("data", (d) => { if (text.length < 1e5) text += d; });
    return q.on("end", () => { console.log(`\n== The page reports\n${text.replace(/[^\P{C}\n]/gu, "")}`); r.end(); heard(); });
  }
  const asked = new URL(q.url, "http://x"), path = join(temp, "out", asked.pathname.replace(/\/$/, "/index.html"));
  if (!path.startsWith(temp) || !existsSync(path)) return r.writeHead(404).end();
  const type = TYPES[extname(path)] ?? "application/octet-stream", packed = /text/.test(type) && /gzip/.test(q.headers["accept-encoding"] ?? "");
  // Upright, a phone is too narrow for a folded navigation, or for the top frame's row. These pages are drawn wider, and
  // the phone shows them smaller.
  const wide = type === TYPES[".html"] && ["section", "top"].includes(asked.searchParams.get("show"));
  const body = wide ? Buffer.from(String(readFileSync(path)).replace("width=device-width, initial-scale=1", "width=720")) : readFileSync(path);
  r.writeHead(200, { "content-type": type, "cache-control": "no-store", ...(packed && { "content-encoding": "gzip" }) }).end(packed ? gzipSync(body) : body);
});
const safari = args.includes("--safari"), phone = args.includes("--phone"), serve = phone || args.includes("--serve");
await new Promise((ok) => server.listen(serve ? 4180 : 0, phone ? "0.0.0.0" : "127.0.0.1", ok));
const address = `http://127.0.0.1:${server.address().port}/`;
if (safari) {
  execFileSync("open", ["-a", "Safari", `${address}?check`]);
  await Promise.race([new Promise((ok) => (heard = ok)), new Promise((ok) => setTimeout(ok, 90000)).then(() => console.log("Safari did not answer in 90 seconds. Is its window in front?"))]);
  process.exit();
}
if (serve) {
  const own = Object.values(networkInterfaces()).flat().filter((i) => i.family === "IPv4" && !i.internal).map((i) => `http://${i.address}:4180/`);
  console.log(`On this computer: ${address}${phone ? `\nOn a phone in the same network: ${own.join(" or ")}` : ""}\nStop with Ctrl-C.`);
  await new Promise(() => {});
}

// ---- The questions. Each opens a fresh page and answers in a few words.
const wait = (p, ms = 220) => p.waitForTimeout(ms);
const trigger = (p) => p.getByRole("button", { name: "Filters", includeHidden: true });
const isOpen = (p) => p.evaluate(() => { const e = document.querySelector("[data-panel]"); return Boolean(e && e.dataset.state === "open" && e.getBoundingClientRect().width); });
const state = async (p) => ((await isOpen(p)) ? "open" : "closed");
const focus = (p) => p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return "the page"; if (e.matches("[data-panel]")) return "the panel"; const n = (e.getAttribute("aria-label") ?? e.closest("label")?.textContent ?? e.textContent ?? "").trim(); return `${n || e.tagName}`; });
const open = async (p) => { await trigger(p).click(); await wait(p); };
const tapEmpty = async (p) => { const b = await p.locator("[data-empty]").boundingBox(); await (p.touch ? p.touchscreen.tap(b.x + 5, b.y + 5) : p.mouse.click(b.x + 5, b.y + 5)); await wait(p); };
const QUESTIONS = {
  "a click opens it": async (p) => { await open(p); return state(p); },
  "Enter opens it": async (p) => { await trigger(p).focus(); await p.keyboard.press("Enter"); await wait(p); return state(p); },
  "Space opens it": async (p) => { await trigger(p).focus(); await p.keyboard.press("Space"); await wait(p); return state(p); },
  "focus after opening": async (p) => { await open(p); return focus(p); },
  "Escape": async (p) => { await open(p); await p.keyboard.press("Escape"); await wait(p); return `${await state(p)}, focus on ${await focus(p)}`; },
  "Apply": async (p) => { await open(p); await p.getByRole("button", { name: "Apply" }).click(); await wait(p); return `${await state(p)}, focus on ${await focus(p)}`; },
  "a second click on the trigger": async (p) => { await open(p); await trigger(p).click(); await wait(p); return state(p); },
  "a click on an empty place": async (p) => { await open(p); await tapEmpty(p); return `${await state(p)}, focus on ${await focus(p)}`; },
  "a click on another button": async (p) => { await open(p); await p.locator("[data-after]").click(); await wait(p); return `${await state(p)}, the button was pressed ${await p.locator("[data-pressed]").textContent()} time, focus on ${await focus(p)}`; },
  "Tab past the last control": async (p) => { await open(p); for (let i = 0; i < 4; i++) await p.keyboard.press(p.tab); await wait(p); return `${await state(p)}, focus on ${await focus(p)}`; },
  "Shift and Tab before the first": async (p) => { await open(p); await p.keyboard.press(`Shift+${p.tab}`); await wait(p); return `${await state(p)}, focus on ${await focus(p)}`; },
  "stays with its trigger when the page scrolls": async (p) => { await p.go("case=scroll"); await open(p); const gap = () => p.evaluate(() => Math.round(document.querySelector("[data-panel]").getBoundingClientRect().top - document.querySelector("[aria-haspopup]").getBoundingClientRect().bottom)); const a = await gap(); await p.evaluate(() => scrollTo(0, 150)); await wait(p); return `${await state(p)}, gap ${a} and then ${await gap()}`; },
  "inside a box that cuts off": async (p) => { await p.go("case=clipped"); await open(p); return p.evaluate(() => { const r = document.querySelector("[data-panel]").getBoundingClientRect(); const e = document.elementFromPoint(r.left + 20, r.bottom - 12); return e?.closest("[data-panel]") ? "whole" : "cut off"; }); },
  "movement on closing": async (p) => { await p.emulateMedia({ reducedMotion: "no-preference" }); await open(p); return p.evaluate(async () => { const e = document.querySelector("[data-panel]"); [...e.querySelectorAll("button")].at(-1).click(); await new Promise((r) => setTimeout(r, 50)); const o = e.isConnected && e.getBoundingClientRect().width ? Number(getComputedStyle(e).opacity) : 0; return o > 0 && o < 1 ? "yes" : "no, gone at once"; }); },
  "takes the density of its region": async (p) => { await p.go("case=density"); await open(p); return p.evaluate(() => `${Math.round(100 * parseFloat(getComputedStyle(document.querySelector("[data-panel]")).paddingTop)) / 100} pixels of padding`); },
  "opened by its owner": async (p) => { await p.go("case=controlled"); await p.getByRole("button", { name: "From outside" }).click(); await wait(p); const a = `${await state(p)}, focus on ${await focus(p)}`; await p.keyboard.press("Escape"); await wait(p); return `${a}; after Escape ${await state(p)}, the owner knows: ${(await p.locator("[data-state-text]").textContent()) === "false"}`; },
  "an owner who says it stays open": async (p) => { await p.go("case=refuses"); await wait(p); await p.keyboard.press("Escape"); await wait(p); return `${await state(p)}, asked ${await p.locator("[data-pressed]").textContent()} time`; },
  "inside our Dialog, Escape": async (p) => { await p.go("case=dialog"); await p.getByRole("button", { name: "Open the dialog" }).click(); await wait(p, 300); await open(p); const a = await state(p), f = await focus(p); await p.keyboard.press("Escape"); await wait(p, 300); return `opens: ${a}, focus on ${f}; then the panel is ${await state(p)} and the dialog ${(await p.getByRole("dialog", { name: "A dialog" }).count()) ? "open" : "closed"}`; },
  "inside our Dialog, the way back for the focus": async (p) => { await p.go("case=dialog"); await p.getByRole("button", { name: "Open the dialog" }).click(); await wait(p, 300); const said = [];
    for (const [how, does] of [["Escape", () => p.keyboard.press("Escape")], ["Apply", () => p.getByRole("button", { name: "Apply" }).click()], ["a press on nothing", () => p.getByRole("heading", { name: "A dialog" }).click()], ["a press on a field", () => p.getByLabel("Berth").click()]]) { await open(p); await does(); await wait(p, 300); said.push(`after ${how} on ${await focus(p)}`); }
    return said.join(", "); },
  "inside our Dialog, a click": async (p) => { await p.go("case=dialog"); await p.getByRole("button", { name: "Open the dialog" }).click(); await wait(p, 300); await open(p); await p.getByText("In review").click(); await wait(p); return `the panel is ${await state(p)}, the box is ${(await p.locator("[data-panel] [type=checkbox]").nth(1).isChecked().catch(() => "gone"))}`; },
  "inside the browser's own dialog": async (p) => { await p.go("case=native-dialog"); await open(p); const a = await state(p), b = await p.evaluate(() => { const e = [...document.querySelectorAll("[data-panel] button")].at(-1); if (!e) return null; e.addEventListener("click", () => (window.pressed = true)); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return { x, y, seen: e.contains(document.elementFromPoint(x, y)) }; }); if (!b) return `the panel is ${a}`; await p.mouse.click(b.x, b.y); await wait(p); return `opens: ${a}; Apply ${b.seen ? "is on top" : "is covered or dead"}, and ${(await p.evaluate(() => window.pressed)) ? "can be pressed" : "cannot be pressed"}`; },
  "a toast in the top layer, beside the browser's own dialog": async (p) => { await p.go("case=native-dialog"); const b = await p.locator("[data-toast]").boundingBox(); await p.mouse.click(b.x + 5, b.y + 5); return `its button ${(await p.locator("[data-toast]").textContent()).endsWith("1") ? "can be pressed" : "cannot be pressed"}`; },
  "what follows the button, for a screen reader": async (p) => { await open(p); return p.evaluate(() => { const e = document.querySelector("[data-panel]"), b = document.querySelector("[data-after]"); return e.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? "the panel" : "the rest of the page, the panel comes last"; }); },
  "what is exposed to a screen reader": async (p) => { const before = await p.evaluate(attributes); await open(p); return `${before} → ${await p.evaluate(attributes)}`; },
};
const attributes = () => { const t = document.querySelector("[aria-haspopup]"), e = document.querySelector("[data-panel]"); return `button haspopup=${t.getAttribute("aria-haspopup")} expanded=${t.getAttribute("aria-expanded")} controls=${document.getElementById(t.getAttribute("aria-controls") ?? "") ? "the panel" : "nothing yet"}${e && e.getBoundingClientRect().width ? `, panel role=${e.getAttribute("role")} name=${e.getAttribute("aria-label") ?? "none"}` : ""}`; };
const PLACES = ["top-left", "top-center", "top-right", "middle-left", "middle-center", "middle-right", "bottom-left", "bottom-center", "bottom-right"];

// ---- The browsers.
const OLD = [["1.31.2", "webkit"], ["1.45.3", "webkit"], ["1.50.1", "webkit"], ["1.57.0", "webkit"]];
const browsers = [];
const now = require("@playwright/test");
if (!args.includes("--old")) for (const name of ["chromium", "firefox", "webkit"]) {
  try { browsers.push([name, await now[name].launch()]); } catch (e) { if (process.env.DEBUG) console.log(e.message); console.log(`${name} is not installed here: pnpm --dir packages/ui exec playwright install ${name}`); }
}
if (args.includes("--old")) await Promise.all(OLD.map(async ([version, name]) => {
  const folder = join(realpathSync(tmpdir()), "8gn1-old-browsers", version), env = { ...process.env, PLAYWRIGHT_BROWSERS_PATH: join(folder, "browsers") };
  if (!existsSync(join(folder, "node_modules/playwright"))) {
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, "package.json"), "{}");
    execFileSync("npm", ["i", "--silent", `playwright@${version}`], { cwd: folder, env });
  }
  execFileSync("npx", ["playwright", "install", name], { cwd: folder, env, stdio: "ignore" });
  const old = createRequire(join(folder, "package.json"))("playwright");
  const executablePath = execFileSync(process.execPath, ["-e", `console.log(require("playwright").${name}.executablePath())`], { cwd: folder, env, encoding: "utf8" }).trim();
  browsers.push([name, await old[name].launch({ executablePath })]);
}));
browsers.sort((a, b) => a[0].localeCompare(b[0]) || parseFloat(a[1].version()) - parseFloat(b[1].version()));

const only = args.includes("--only") ? after("--only") : null;
const DESK = { width: 1280, height: 800 }, PHONE = { width: 390, height: 844 };
async function fresh(browser, of, { size = DESK, touch = false, extra = "" } = {}) {
  const context = await browser.newContext({ viewport: size, hasTouch: touch, reducedMotion: "reduce" }), p = await context.newPage();
  p.touch = touch;
  p.tab = browser.browserType().name() === "webkit" ? "Alt+Tab" : "Tab"; // Safari's Tab passes buttons by; with Option it does not.
  p.setDefaultTimeout(4000);
  p.errors = [];
  p.on("pageerror", (e) => p.errors.push(String(e).slice(0, 160)));
  p.on("console", (m) => m.type() === "error" && !/404/.test(m.text()) && p.errors.push(m.text().slice(0, 160)));
  p.go = async (query = "") => { await p.goto(`${address}?of=${of}&${query}${extra}`); await p.locator("[data-ready]").waitFor({ state: "attached" }); await p.evaluate(() => document.fonts.ready.then(() => 1)); };
  p.done = () => context.close();
  await p.go();
  return p;
}
const box = (p) => p.evaluate(() => { const e = document.querySelector("[data-panel]"), r = e?.getBoundingClientRect(), t = document.querySelector("[aria-haspopup]").getBoundingClientRect(); return r && { fx: r.x, fy: r.y, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), inside: r.left >= -0.5 && r.top >= -0.5 && r.right <= document.documentElement.clientWidth + 0.5 && r.bottom <= innerHeight + 0.5, over: r.left < t.right && r.right > t.left && r.top < t.bottom - 0.5 && r.bottom > t.top + 0.5 }; });

async function ask(name, browser) {
  const label = `${name} ${browser.version()}`, lines = [];
  // What each is asked: today's, the trial, and the trial as on a browser that lacks a part.
  const kinds = { today: ["today"], trial: ["native"] };
  const facts = await (async () => { const p = await fresh(browser, "today"); const f = await p.evaluate(() => ({ popover: "popover" in HTMLElement.prototype, anchor: CSS.supports("position-area: bottom") && CSS.supports("anchor-name: --a") })); await p.done(); return f; })();
  if (!facts.popover) delete kinds.trial;
  if (facts.anchor) kinds["trial, placed by us"] = ["native", "&noAnchor"];
  const answers = {};
  await Promise.all(Object.entries(kinds).map(async ([kind, [of, extra]]) => {
    answers[kind] = {};
    for (const [q, f] of Object.entries(QUESTIONS).filter(([q]) => !only || q.includes(only))) {
      const p = await fresh(browser, of, { extra });
      try { answers[kind][q] = await f(p); } catch (e) { answers[kind][q] = `FAILED: ${String(e.message).split("\n")[0].slice(0, 90)}`; }
      if (p.errors.length) answers[kind][q] += ` [page error: ${p.errors[0]}]`;
      await p.done();
    }
    // The iPhone's fault: a tap outside, with a browser that does nothing about it. And a finger that scrolls.
    if (of === "native") for (const [q, extra2] of [["a tap outside, by our own code alone", "&manual"], ["a tap outside, on a touch screen", ""]]) {
      const p = await fresh(browser, of, { size: PHONE, touch: true, extra: (extra ?? "") + extra2 });
      try { const b = await trigger(p).boundingBox(); await p.touchscreen.tap(b.x + 9, b.y + 9); await wait(p); const a = await state(p); await tapEmpty(p); answers[kind][q] = `${a}, then ${await state(p)}`; } catch (e) { answers[kind][q] = `FAILED: ${String(e.message).slice(0, 80)}`; }
      await p.done();
    }
  }));
  const bad = {}, moved = {}, odd = [];
  let places = 0, sameLook = 0, looks = 0;
  await Promise.all([["desk", DESK], ["phone", PHONE]].map(async ([w, size]) => {
    const pages = Object.fromEntries(await Promise.all(Object.entries(kinds).map(async ([k, [of, extra]]) => [k, await fresh(browser, of, { size, extra })])));
    if (!only) for (const align of ["start", "center", "end", "start&wide"]) for (const at of PLACES) {
      const got = {}, shots = {}, look = align === "start";
      for (const [k, p] of Object.entries(pages)) { await p.go(`at=${at}&align=${align}`); await open(p); got[k] = await box(p); if (look) shots[k] = await p.locator("[data-panel]").screenshot({ animations: "disabled" }); }
      for (const k of Object.keys(kinds).slice(1)) {
        places++;
        const a = got.today, b = got[k], dx = b.fx - a.fx, dy = b.fy - a.fy;
        if (!b.inside || b.over) (bad[k] ??= []).push(`${w} ${at} ${align} (at ${b.x},${b.y})`);
        else if (Math.abs(dx) > 1 || Math.abs(dy) > 1) (moved[k] ??= []).push(`${w} ${at} ${align} (${Math.round(dx)},${Math.round(dy)})`);
        if (look && Math.abs(dx % 1) < 0.02 && Math.abs(dy % 1) < 0.02) { looks++; const n = await differ(pages.today, shots.today, shots[k]); if (n === 0) sameLook++; else odd.push(`${k} ${w} ${at}: ${n}`); }
      }
      if (args.includes("--pictures") && at === "middle-center" && look) for (const [k, s] of Object.entries(shots)) { mkdirSync(after("--pictures"), { recursive: true }); writeFileSync(join(after("--pictures"), `${label}-${w}-${k}.png`.replace(/[ ,]+/g, "-")), s); }
    }
    await Promise.all(Object.values(pages).map((p) => p.done()));
  }));
  lines.push(`\n== ${label}: popover ${facts.popover ? "yes" : "NO"}, anchor positioning ${facts.anchor ? "yes" : "NO"}`);
  const all = [...new Set(Object.values(answers).flatMap(Object.keys))];
  for (const q of all) {
    const row = Object.entries(answers).filter(([, a]) => q in a).map(([k, a]) => [k, a[q]]);
    const same = new Set(row.map((r) => r[1])).size === 1;
    if (same && row.length > 1 && !args.includes("--all")) continue;
    lines.push(same && row.length > 1 ? `  ${q}: ${row[0][1]}` : `  ${q}:${row.map(([k, a]) => `\n      ${k}: ${a}`).join("")}`);
  }
  const count = (o) => Object.values(o).flat().length, list = (o) => Object.entries(o).map(([k, l]) => `      ${k}: ${l.join("; ")}`);
  if (kinds.trial && !only) lines.push(`  places: ${places} looked at; ${count(bad)} off the screen or over the trigger; ${count(moved)} on the screen, but not where today's stands`, ...list(bad), ...list(moved),
    `  the look of the panel: ${sameLook} of ${looks} the same to the pixel${odd.length ? `; pixels that differ: ${odd.join("; ")}` : ""}`);
  await browser.close();
  return lines.join("\n");
}
async function differ(page, a, b) {
  return page.evaluate(async (urls) => {
    const [x, y] = await Promise.all(urls.map(async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d"); g.drawImage(i, 0, 0); return { w: i.width, h: i.height, d: g.getImageData(0, 0, i.width, i.height).data }; }));
    if (x.w !== y.w || x.h !== y.h) return -1;
    let n = 0;
    for (let i = 0; i < x.d.length; i += 4) if (Math.abs(x.d[i] - y.d[i]) + Math.abs(x.d[i + 1] - y.d[i + 1]) + Math.abs(x.d[i + 2] - y.d[i + 2]) > 12) n++;
    return n;
  }, [a, b].map((s) => `data:image/png;base64,${s.toString("base64")}`));
}
const started = performance.now();
if (args.includes("--toast")) {
  const { askToasts, toastQuestions } = await import("./toast-questions.mjs");
  if (only && !toastQuestions.some((q) => q.includes(only))) {
    console.error(`No question about the toasts has "${only}" in its words. They are: ${toastQuestions.join("; ")}.`);
    process.exit(1);
  }
  // One browser after the other, and one question at a time: a busy machine answers wrong when many pages wait for it.
  const atOnce = Math.max(1, Math.floor(Number(args.includes("--at-once") && after("--at-once"))) || 1);
  let wrong = false;
  for (const [n, b] of browsers) {
    const answer = await askToasts(n, b, address, only, atOnce);
    wrong ||= answer.includes("WRONG");
    console.log(answer);
  }
  console.log(`\nTook ${Math.round((performance.now() - started) / 1000)} s.`);
  process.exit(wrong ? 1 : 0);
}
for (const text of await Promise.all(browsers.map(([n, b]) => ask(n, b)))) console.log(text);
console.log(`\n${Object.keys(QUESTIONS).length} questions${only ? ", asked in part" : ""}. Took ${Math.round((performance.now() - started) / 1000)} s.`);
server.close();
process.exit();
