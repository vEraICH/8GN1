// Stands between Safari in the simulator and the phone page (run.mjs --phone, port 4180). It adds a listener that writes down
// what the page saw, keeps the pictures, and when a page is frozen it keeps the stack of its process.
//   node server.mjs FOLDER     serves on 4181
import { execFile } from "node:child_process";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
const out = process.argv[2], from = "http://127.0.0.1:4180";
mkdirSync(out, { recursive: true });
const began = Date.now(), tell = (s) => { const l = `${((Date.now() - began) / 1000).toFixed(2).padStart(7)}  ${s}`; console.log(l); appendFileSync(`${out}/story.txt`, l + "\n"); };
let page = null; // the page the check has opened last
// Not simply the one loaded last: when Safari starts, it loads its old tab again, and that may come seconds after the new page.
// So each page is opened with a number, `nr`, and an older number never takes the place of a newer one.
const nr = (at) => Number(new URL(at, "http://x").searchParams.get("nr") ?? Infinity);
// Two pages with none of our code. The first one shows Safari's own fault, WebKit bug 285811: on iOS 18.2 it freezes. On 17.0, 17.5 and 18.5 it does not.
const bare = (button, script = "") => `<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>bare</title><head></head><body style="font:16px system-ui;padding:40px 20px;height:500px"><button data-b ${button}>start</button><div id="p" popover data-panel data-state="open"><p>A panel</p><label><input type="checkbox"> One</label><p><input type="text" size="12" style="font-size:16px"></p></div>${script}</body>`;
const BARE = { "/bare-target.html": bare('popovertarget="p"'), "/bare-own.html": bare("", "<script>document.querySelector('button').addEventListener('click', () => p.showPopover())</script>") };
// What a page may get in addition, by `v` in the address.
const ADDED = {
  field: () => { addEventListener("toggle", (e) => { if (e.newState === "open") add(e.target); }, true); const add = (p) => { const i = document.createElement("input"); i.type = "text"; i.size = 10; i.style.cssText = "font-size:16px;border:1px solid"; p.append(i); }; new MutationObserver(() => { const p = document.querySelector("[data-panel][data-state=open]"); if (p && p.childElementCount && !p.querySelector("[type=text]")) add(p); }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-state"] }); },
  // The page itself moves, once, while a panel is open.
  moves: () => { const t = setInterval(() => { if (!document.querySelector("[data-panel][data-state=open]")) return; clearInterval(t); setTimeout(() => { const d = document.createElement("div"); d.style.height = "24px"; document.body.prepend(d); }, 800); }, 100); },
  // Every panel opens three seconds late. The check must see that, or it is blind for a slow component.
  // It counts 60 turns of 50 ms, and not 3 seconds of the clock: time in which the page stands still is taken off the opening, so it must not shorten the delay.
  slow: () => { const show = HTMLElement.prototype.showPopover; HTMLElement.prototype.showPopover = function () { let left = 60; const t = setInterval(() => { if (--left) return; clearInterval(t); if (this.isConnected && !this.matches(":popover-open")) show.call(this); }, 50); }; },
};
function spy() {
  if (window !== window.top) return;
  const id = Math.random().toString(36).slice(2, 8);
  let n = 0;
  const send = (k, d) => navigator.sendBeacon("/spy", JSON.stringify({ id, n: n++, t: Math.round(performance.now()), k, ...d }));
  send("load", { at: location.pathname + location.search, ua: navigator.userAgent });
  const name = (e) => !e || !e.tagName ? "the document" : `${e.closest("[data-panel]") ? "in the panel: " : ""}${e.tagName} ${e.type ?? ""} ${(e.textContent || "").trim().slice(0, 14)}`;
  for (const k of ["pointerdown", "pointerup", "pointercancel", "click", "focusin", "beforetoggle", "toggle"])
    window.addEventListener(k, (e) => send(k, { on: name(e.target), x: e.clientX, y: e.clientY, to: e.newState, came: Math.round(e.timeStamp) }), { capture: true, passive: true });
  window.addEventListener("error", (e) => send("ERROR", { message: String(e.message) }));
  window.addEventListener("unhandledrejection", (e) => send("ERROR", { message: String(e.reason) }));
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
  addEventListener("pointerdown", (e) => { const from = e.timeStamp, open = [...document.querySelectorAll("[data-panel]")].find((x) => x.getBoundingClientRect().width && x.dataset.state === "open");
    if (!open || open.contains(e.target)) return;
    const look = () => { if (open.isConnected && open.getBoundingClientRect().width) { if (performance.now() - from < 6000) return setTimeout(look, 16); return send("CLOSED", { ms: -1 }); } send("CLOSED", { ms: Math.round(performance.now() - from), heard: Math.round(heard - from) }); };
    const heard = performance.now(); look(); }, { capture: true, passive: true });
  // How long from the finger to an open panel or dialog, by the page's own clock, and how much of that the page's script stood still.
  // A stop is a gap of more than 350 ms, as for PAUSE below. The next touch ends the waiting.
  const shown = () => [...document.querySelectorAll("[data-panel], [role=dialog]")].filter((e) => e.getBoundingClientRect().width && /open$/.test(e.dataset.state ?? "open"));
  let turn = 0;
  addEventListener("pointerdown", (e) => { const mine = ++turn, from = e.timeStamp, before = shown(); let looked = from, paused = 0;
    const look = () => { const now = performance.now(); if (now - looked > 350) paused += now - looked; looked = now;
      if (mine !== turn || now - from > 25000) return;
      if (shown().some((x) => !before.includes(x))) return send("OPENED", { from: Math.round(from), ms: Math.round(now - from), paused: Math.round(paused) });
      setTimeout(look, 50); };
    look(); }, { capture: true, passive: true });
  let last = "", beat = 0, was = performance.now();
  setInterval(() => {
    const now = performance.now(); if (now - was > 350) send("PAUSE", { ms: Math.round(now - was) }); was = now;
    const b = {}, words = (q) => document.querySelector(q)?.textContent;
    for (const e of document.querySelectorAll("[aria-haspopup], [data-b], [role=dialog] button")) if (!e.closest("[data-panel]") && e.getBoundingClientRect().width) if (e.dataset.b) b[e.dataset.b] = { ...box(e.closest("[data-box]") ?? e), text: e.value || e.textContent.trim(), kind: e.tagName }; else b[`${e.closest("section") ? (/Trial/.test(e.closest("section").textContent) ? "trial " : "today ") : ""}${e.textContent}`] = box(e);
    const m = document.querySelector("[data-empty]"), p = [...document.querySelectorAll("[data-panel]")].find((e) => e.getBoundingClientRect().width && /open$/.test(e.dataset.state));
    const one = (q) => { const e = p?.querySelector(q); return e ? box(e) : null; };
    const s = { buttons: b, empty: m && box(m), panel: p ? { ...box(p), opacity: Number(getComputedStyle(p).opacity) } : null, box: one("input[type=checkbox]"), field: one("input[type=text]"), said: words("[data-last]"), end: words("[data-end]"), w: innerWidth, h: innerHeight, scroll: Math.round(scrollY),
      // The keyboard lies on top of the page: this is what can still be seen of it. Not `offsetTop`, which iOS 18 counts double. And the list's items, with where it is scrolled to.
      seen: { x: visualViewport.pageLeft - scrollX, y: visualViewport.pageTop - scrollY, w: visualViewport.width, h: visualViewport.height }, slid: Math.round(visualViewport.offsetTop), list: p?.scrollTop ?? 0, focus: document.activeElement?.dataset?.b ?? null,
      options: Object.fromEntries([...(p?.querySelectorAll("[role=option], [role^=menuitem], a") ?? [])].filter((e) => e.getBoundingClientRect().height).slice(0, 20).map((e) => [e.textContent, box(e)])),
      chips: Object.fromEntries([...document.querySelectorAll("[data-chip]")].map((e) => [e.textContent, box(e.querySelector("[role=button]"))])),
      steps: Object.fromEntries([...document.querySelectorAll("[data-said]")].map((e) => [e.dataset.said, e.textContent])) };
    const text = JSON.stringify(s);
    if (text !== last) { last = text; send("state", { s }); } else if (++beat % 4 === 0) send("beat");
  }, 100);
}
/** The page is silent. Which process is it, what is it doing, and then away with it. */
const run = (c, a) => new Promise((ok) => execFile(c, a, { timeout: 40000, maxBuffer: 1e8 }, (e, o, x) => ok(e ? `${o}\n${x || e.message}` : o)));
const busiest = async () => (await run("ps", ["-axww", "-o", "pid=,pcpu=,comm="])).split("\n").filter((l) => l.includes("WebKit.WebContent")).map((l) => l.trim().split(/\s+/)).sort((a, b) => b[1] - a[1])[0];
async function stuck(name) {
  const p = await busiest();
  if (!p) return tell(`   no web process found`);
  tell(`   ${name}: process ${p[0]} uses ${p[1]} % of a processor`);
  await run("sudo", ["-n", "sample", p[0], "2", "-file", `${out}/stack-${name}.txt`]);
  await run("sudo", ["-n", "kill", "-9", p[0]]);
}
const read = (q) => new Promise((ok) => { const c = []; q.on("data", (d) => c.push(d)); q.on("end", () => ok(Buffer.concat(c))); });
createServer(async (q, r) => {
  const u = new URL(q.url, "http://x");
  if (q.method === "POST") {
    const body = await read(q);
    if (u.pathname === "/stuck") { await stuck(String(body)); return r.end("ok"); }
    r.end("ok");
    if (u.pathname === "/mark") return tell(`## ${body}`);
    if (u.pathname === "/picture") return writeFileSync(`${out}/${u.searchParams.get("name").replace(/[^\w.-]+/g, "-")}.png`, body);
    if (u.pathname !== "/spy") return tell(`   THE PAGE REPORTS: ${String(body).slice(0, 600)}`);
    const { id, n, t, k, s, ...d } = JSON.parse(body);
    if (k === "load" && page && nr(d.at) < nr(page.at)) tell(`   ${id} is an old tab that Safari loads again. It does not count.`);
    else if (k === "load") page = { id, at: d.at, state: null, down: null, n: -1 };
    if (page?.id === id) {
      page.heard = Date.now();
      if (k === "state" && n > page.n) { page.n = n; page.state = s; } // they do not always arrive in order
      if (k === "pointerdown") page.down = { x: d.x, y: d.y, t };
      if (k === "OPENED" && !(page.opened?.from > d.from)) page.opened = d;
    }
    if (k !== "beat") tell(`   ${id} ${n} ${t} ${k} ${k === "state" ? JSON.stringify({ panel: s.panel, said: s.said, end: s.end, scroll: s.scroll, h: s.h, seen: s.seen, slid: s.slid, focus: s.focus }) : JSON.stringify(d)}`);
    return;
  }
  if (u.pathname === "/state") return r.end(JSON.stringify(page ? { ...page, silent: Date.now() - page.heard } : {}));
  if (u.pathname === "/spy.js") return r.writeHead(200, { "content-type": "text/javascript" }).end(`(${ADDED[u.searchParams.get("v")] ?? "() => {}"})();(${spy})()`);
  const add = `<script src="/spy.js${u.search}"></script>`;
  if (BARE[u.pathname]) return r.writeHead(200, { "content-type": "text/html", "cache-control": "no-store" }).end(BARE[u.pathname].replace("<head>", "<head>" + add));
  const a = await fetch(from + q.url, { headers: { "accept-encoding": "identity" } }).catch(() => null);
  if (!a) return r.writeHead(502).end();
  const type = a.headers.get("content-type") ?? "";
  let body = Buffer.from(await a.arrayBuffer());
  if (type.includes("html")) body = String(body).replace("<head>", "<head>" + add);
  r.writeHead(a.status, { "content-type": type, "cache-control": "no-store" }).end(body);
}).listen(4181, "0.0.0.0");
tell("ready");
