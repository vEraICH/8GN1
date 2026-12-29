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
// And a rich text box with none of our code, for the touches that choose a word: what Safari does with them without us.
// Its mark for the word is placed in the page and not `fixed`: see editor.tsx.
BARE["/bare-words.html"] = `<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>bare words</title><head></head><body style="font:16px system-ui;padding:40px 20px;height:900px">
<p style="height:20px">focus: <span data-said="focus"></span></p><p style="height:20px">chosen: <span data-said="chosen"></span></p>
<div id="t" contenteditable="true" style="border:1px solid;padding:8px;height:160px"><p style="margin:0">Quayside works start in May.</p></div>
<div id="w" data-b="word" style="position:absolute;pointer-events:none"></div>
<script>const [f, c] = document.querySelectorAll("[data-said]"), say = (e, s) => { if (e.textContent !== s) e.textContent = s; };
setInterval(() => { const inText = document.activeElement === t; say(f, inText ? "in the text" : "elsewhere"); say(c, inText ? String(getSelection()).trim() : "");
  const r = document.createRange(), n = t.querySelector("p").firstChild; if (!n || !n.data.startsWith("Quayside")) return; r.setStart(n, 0); r.setEnd(n, 8);
  const b = r.getBoundingClientRect(); Object.assign(w.style, { left: b.x + scrollX + "px", top: b.y + scrollY + "px", width: b.width + "px", height: b.height + "px" }); }, 100);</script></body>`;
// The same with one button above the text, for measuring a press that gets no click (#516). With `keep`, the button stops
// `mousedown`, as a tool of an editor does, so that the text keeps its selection.
BARE["/bare-press.html"] = BARE["/bare-words.html"].replace('<div id="t"', '<p><button data-b="Bold" style="font:16px system-ui;padding:10px 20px">Bold</button></p><div id="t"')
  + `<script>if (new URLSearchParams(location.search).has("keep")) document.querySelector("button").addEventListener("mousedown", (e) => e.preventDefault());</script>`;
// What a page may get in addition, by `v` in the address.
// For counting lost presses (#554): the editor's page with one thing taken away. Nothing under packages/ changes.
// `ready` is sent to the page as text, with what is added.
const ready = (then) => { const t = setInterval(() => { const bar = document.querySelector("[role=toolbar]"); if (!bar || !document.querySelector(".ProseMirror") || !bar.querySelector('[data-b="Bold"]')) return; clearInterval(t); then(bar); }, 50); };
const ADDED = {
  // The tools without their tooltip: nothing that opens or closes one reaches React. `mousedown` and `click` still do.
  nohint: () => { for (const k of ["pointerdown", "pointerup", "pointercancel", "pointerover", "pointerout", "pointerenter", "pointerleave", "pointermove", "mouseover", "mouseout", "mouseenter", "mouseleave", "mousemove", "focusin", "focusout"]) addEventListener(k, (e) => { if (e.target.closest?.("[role=toolbar]")) e.stopPropagation(); }, true); },
  // The row is a still copy: React draws the hidden one again, and the one the finger meets never changes.
  // The copy has none of React's handlers, so it stops `mousedown` itself, as a tool does.
  still: () => ready((bar) => { const copy = bar.cloneNode(true); copy.addEventListener("mousedown", (e) => e.preventDefault()); bar.style.display = "none"; bar.after(copy); }),
  // No row: the engine, and one bare button that stops `mousedown` as a tool does.
  plain: () => ready((bar) => { const b = document.createElement("button"); b.type = "button"; b.dataset.b = "Bold"; b.textContent = "Bold"; b.style.cssText = "font:16px system-ui;padding:6px 20px;align-self:start"; b.addEventListener("mousedown", (e) => e.preventDefault()); bar.style.display = "none"; bar.after(b); }),
  // Our handler never hears `mousedown`, so nothing stops it.
  nomouse: () => addEventListener("mousedown", (e) => { if (e.target.closest?.("[role=toolbar]")) e.stopPropagation(); }, true),
  // Only the engine does not hear it: its listeners are a bound `onSelectionChange`. React's is another, and stays.
  noengine: () => { const add = EventTarget.prototype.addEventListener; window.__heard = []; EventTarget.prototype.addEventListener = function (type, fn, ...rest) { if (type === "selectionchange") { const engine = /onSelectionChange/.test(fn?.name); window.__heard.push(`${fn?.name || "(no name)"}: ${engine ? "dropped" : "kept"}`); if (engine) return; } add.call(this, type, fn, ...rest); }; },
  // Nobody on the page hears `selectionchange`: not the engine, not React.
  nosel: () => { const add = EventTarget.prototype.addEventListener; EventTarget.prototype.addEventListener = function (type, ...rest) { if (type !== "selectionchange") add.call(this, type, ...rest); }; },
  field: () => { addEventListener("toggle", (e) => { if (e.newState === "open") add(e.target); }, true); const add = (p) => { const i = document.createElement("input"); i.type = "text"; i.size = 10; i.style.cssText = "font-size:16px;border:1px solid"; p.append(i); }; new MutationObserver(() => { const p = document.querySelector("[data-panel][data-state=open]"); if (p && p.childElementCount && !p.querySelector("[type=text]")) add(p); }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-state"] }); },
  // The page itself moves, once, while a panel is open.
  moves: () => { const t = setInterval(() => { if (!document.querySelector("[data-panel][data-state=open]")) return; clearInterval(t); setTimeout(() => { const d = document.createElement("div"); d.style.height = "24px"; document.body.prepend(d); }, 800); }, 100); },
  // The first touch of the check only learns where the page stands, so these two wait for a click on a button or a link.
  // The page stands still for nine seconds after it, and its process does nothing: it waits for an answer. That is slow, and not frozen.
  quiet: () => { let done = false; addEventListener("click", (e) => { if (done || !e.target.closest("button, a")) return; done = true; const q = new XMLHttpRequest(); q.open("GET", "/late?ms=9000", false); q.send(); }); },
  // The page never comes back from it, and burns a processor. That is what a frozen page does.
  loop: () => addEventListener("click", (e) => { while (e.target.closest("button, a")); }),
  // Every panel opens three seconds late, and the first three messages with the time of the opening do not arrive: two are lost on their way, and one is refused. The check must see that, or it is blind for a slow component.
  // It counts 60 turns of 50 ms, and not 3 seconds of the clock: time in which the page stands still is taken off the opening, so it must not shorten the delay.
  slow: () => { const beacon = navigator.sendBeacon.bind(navigator); let bad = 0; navigator.sendBeacon = (to, text) => (/"OPENED"|"opened":\{/.test(text) && bad < 3 ? ++bad < 3 : beacon(to, text)); const show = HTMLElement.prototype.showPopover; HTMLElement.prototype.showPopover = function () { let left = 60; const t = setInterval(() => { if (--left) return; clearInterval(t); if (this.isConnected && !this.matches(":popover-open")) show.call(this); }, 50); }; },
};
function spy() {
  if (window !== window.top) return;
  const id = Math.random().toString(36).slice(2, 8);
  // A browser refuses a beacon when too much is still on its way. A refused message waits here, and goes first the next time.
  let n = 0, refused = 0;
  const waiting = [];
  const push = () => { while (waiting.length) { if (!navigator.sendBeacon("/spy", waiting[0])) return void refused++; waiting.shift(); } };
  const send = (k, d) => { waiting.push(JSON.stringify({ id, n: n++, t: Math.round(performance.now()), k, ...d })); push(); };
  send("load", { at: location.pathname + location.search, ua: navigator.userAgent });
  const name = (e) => !e || !e.tagName ? "the document" : `${e.closest("[data-panel]") ? "in the panel: " : ""}${e.tagName} ${e.type ?? ""} ${(e.textContent || "").trim().slice(0, 14)}`;
  for (const k of ["pointerdown", "pointerup", "pointercancel", "mouseover", "mousemove", "mousedown", "click", "focusin", "beforetoggle", "toggle"])
    window.addEventListener(k, (e) => send(k, { on: name(e.target), b: e.target?.closest?.("[data-b]")?.dataset.b, x: e.clientX, y: e.clientY, to: e.newState, came: Math.round(e.timeStamp) }), { capture: true, passive: true });
  window.addEventListener("error", (e) => send("ERROR", { message: String(e.message) }));
  window.addEventListener("unhandledrejection", (e) => send("ERROR", { message: String(e.reason) }));
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
  addEventListener("pointerdown", (e) => { const from = e.timeStamp, open = [...document.querySelectorAll("[data-panel]")].find((x) => x.getBoundingClientRect().width && x.dataset.state === "open");
    if (!open || open.contains(e.target)) return;
    const look = () => { if (open.isConnected && open.getBoundingClientRect().width) { if (performance.now() - from < 6000) return setTimeout(look, 16); return send("CLOSED", { ms: -1 }); } send("CLOSED", { ms: Math.round(performance.now() - from), heard: Math.round(heard - from) }); };
    const heard = performance.now(); look(); }, { capture: true, passive: true });
  // How long from the finger to an open panel, dialog or menu, by the page's own clock, and how much of that the page's script stood still.
  // A stop is a gap of more than 350 ms, as for PAUSE below. The next touch ends the waiting.
  const shown = () => [...document.querySelectorAll("[data-panel], [role=dialog], [role=menu]")].filter((e) => e.getBoundingClientRect().width && /open$/.test(e.dataset.state ?? "open"));
  // The last opening and how the last clocks ended stand in the state, which is sent again and again. So one lost message loses no time.
  let turn = 0, opened = null;
  const clocks = [];
  addEventListener("pointerdown", (e) => { const mine = ++turn, from = e.timeStamp, before = shown(), heard = Math.round(performance.now()); let looked = from, paused = 0;
    const ends = (how) => { clocks[mine - 1] = `touch ${mine} at ${Math.round(from)}, heard at ${heard}, with ${before.length} open before it: ${how}`; };
    const look = () => { const now = performance.now(); if (now - looked > 350) paused += now - looked; looked = now;
      if (mine !== turn) return ends("a new touch ended its clock");
      if (shown().some((x) => !before.includes(x))) { opened = { from: Math.round(from), ms: Math.round(now - from), paused: Math.round(paused) }; ends(`open after ${opened.ms} ms`); return send("OPENED", opened); }
      if (now - from > 25000) return ends("nothing opened in 25 seconds");
      setTimeout(look, 50); };
    ends("its clock still runs"); look(); }, { capture: true, passive: true });
  let last = "", beat = 0, was = performance.now();
  setInterval(() => {
    const now = performance.now(); if (now - was > 350) send("PAUSE", { ms: Math.round(now - was) }); was = now;
    const b = {}, words = (q) => document.querySelector(q)?.textContent;
    for (const e of document.querySelectorAll("[aria-haspopup], [data-b], [role=dialog] button")) if (!e.closest("[data-panel]") && e.getBoundingClientRect().width) if (e.dataset.b) b[e.dataset.b] = { ...box(e.closest("[data-box]") ?? e), text: e.value || e.textContent.trim(), kind: e.tagName }; else b[`${e.closest("section") ? (/Trial/.test(e.closest("section").textContent) ? "trial " : "today ") : ""}${e.textContent}`] = box(e);
    const m = document.querySelector("[data-empty]"), p = [...document.querySelectorAll("[data-panel]")].find((e) => e.getBoundingClientRect().width && /open$/.test(e.dataset.state));
    const one = (q) => { const e = p?.querySelector(q); return e ? box(e) : null; };
    const s = { buttons: b, empty: m && box(m), panel: p ? { ...box(p), opacity: Number(getComputedStyle(p).opacity) } : null, box: one("input[type=checkbox]"), field: one("input[type=text]"), opened, touches: turn, clocks: clocks.slice(-4), said: words("[data-last]"), end: words("[data-end]"), w: innerWidth, h: innerHeight, scroll: Math.round(scrollY),
      // The keyboard lies on top of the page: this is what can still be seen of it. Not `offsetTop`, which iOS 18 counts double. And the list's items, with where it is scrolled to.
      seen: { x: visualViewport.pageLeft - scrollX, y: visualViewport.pageTop - scrollY, w: visualViewport.width, h: visualViewport.height }, slid: Math.round(visualViewport.offsetTop), list: p?.scrollTop ?? 0, focus: document.activeElement?.dataset?.b ?? null,
      options: Object.fromEntries([...(p?.querySelectorAll("[role=option], [role^=menuitem], a") ?? [])].filter((e) => e.getBoundingClientRect().height).slice(0, 20).map((e) => [e.textContent, box(e)])),
      chips: Object.fromEntries([...document.querySelectorAll("[data-chip]")].map((e) => [e.textContent, box(e.querySelector("[role=button]"))])),
      steps: Object.fromEntries([...document.querySelectorAll("[data-said]")].map((e) => [e.dataset.said, e.textContent])) };
    const text = JSON.stringify(s);
    // The whole state goes out when it is new, and again every 400 ms, because a message that was sent can still be lost.
    push(); if (waiting.length) return;
    if (text !== last || ++beat % 4 === 0) { last = text; send("state", { s, refused }); }
  }, 100);
}
const run = (c, a) => new Promise((ok) => execFile(c, a, { timeout: 40000, maxBuffer: 1e8 }, (e, o, x) => ok(e ? `${o}\n${x || e.message}` : o)));
/** The page is silent. Does a web process burn a processor? This only looks, and ends nothing: a slow page must live.
 *  It counts the processor time since the last question. `pcpu` of `ps` is an average that lags behind, so it is only written down. */
let looked = { at: 0, all: {} }, busiest = null;
async function busy() {
  const start = performance.now(), lines = (await run("ps", ["-axww", "-o", "pid=,time=,pcpu=,comm="])).split("\n").filter((l) => l.includes("WebKit.WebContent"));
  const at = (start + performance.now()) / 2, seconds = (at - looked.at) / 1000, all = {}, list = [];
  for (const l of lines) { const [pid, time, ps] = l.trim().split(/\s+/); all[pid] = time.split(":").reduce((a, b) => a * 60 + Number(b), 0); list.push({ pid, ps, seconds, percent: Math.max(0, (100 * (all[pid] - (looked.all[pid] ?? 0))) / seconds) }); }
  looked = { at, all };
  busiest = list.sort((a, b) => b.percent - a.percent)[0] ?? null;
  return busiest ?? {};
}
/** The answer is given: keep the stack of the process, and end it only when it is frozen. */
async function stack(name, end) {
  const p = busiest;
  if (!p) return tell(`   no web process found`);
  tell(`   ${name}: process ${p.pid} used ${p.percent.toFixed(1)} % of a processor in ${p.seconds.toFixed(1)} s (ps says ${p.ps} %)`);
  await run("sudo", ["-n", "sample", p.pid, "2", "-file", `${out}/stack-${name}.txt`]);
  if (end) await run("sudo", ["-n", "kill", "-9", p.pid]);
}
/** Another page comes. Did this one lose words? Then the run says so, because the check must not blame a component for it. */
const lost = () => page.top + 1 - page.came;
function leave() { if (page && (page.refused || lost())) tell(`## seen the check's own messages, ${page.at.replace(/[?&]nr=\d+/, "")}: ${page.top + 1} sent, ${page.refused} refused at first, ${lost()} never came`); }
const read = (q) => new Promise((ok) => { const c = []; q.on("data", (d) => c.push(d)); q.on("end", () => ok(Buffer.concat(c))); });
const server = createServer(async (q, r) => {
  const u = new URL(q.url, "http://x");
  if (q.method === "POST") {
    const body = await read(q);
    if (u.pathname === "/stack") { await stack(String(body), u.searchParams.has("end")); return r.end("ok"); }
    r.end("ok");
    if (u.pathname === "/mark") return tell(`## ${body}`);
    if (u.pathname === "/picture") return writeFileSync(`${out}/${u.searchParams.get("name").replace(/[^\w.-]+/g, "-")}.png`, body);
    if (u.pathname !== "/spy") return tell(`   THE PAGE REPORTS: ${String(body).slice(0, 600)}`);
    const { id, n, t, k, s, refused, ...d } = JSON.parse(body);
    if (k === "load" && page && nr(d.at) < nr(page.at)) tell(`   ${id} is an old tab that Safari loads again. It does not count.`);
    else if (k === "load") { leave(); page = { id, at: d.at, state: null, down: null, events: [], n: -1, top: -1, came: 0, refused: 0 }; }
    // Old pages live on in their tabs, and Safari slows them down. Their stops would only fill the story.
    let news = k !== "state" && (k !== "PAUSE" || page?.id === id);
    if (page?.id === id) {
      const now = Date.now(), gap = now - page.heard;
      page.heard = now;
      if (gap > 1500) { page.gap = gap; tell(`   ${id} was silent for ${gap} ms`); }
      // Every message has a number. So the numbers that are missing say how many were lost.
      page.came++; page.top = Math.max(page.top, n);
      // The latest time, by the page's own clock, at which it has said anything.
      page.said = Math.max(page.said ?? 0, t);
      // They do not always arrive in order.
      if (k === "state" && n > page.n) { news = JSON.stringify(s) !== JSON.stringify(page.state); page.n = n; page.state = s; page.refused = refused; }
      if (k === "pointerdown") page.down = { x: d.x, y: d.y, t };
      if (["pointerdown", "pointerup", "mouseover", "mousemove", "mousedown", "click"].includes(k)) page.events.push({ k, b: d.b ?? "", t });
    }
    if (news) tell(`   ${id} ${n} ${t} ${k} ${k === "state" ? JSON.stringify({ panel: s.panel, said: s.said, end: s.end, scroll: s.scroll, h: s.h, seen: s.seen, slid: s.slid, focus: s.focus }) : JSON.stringify(d)}`);
    return;
  }
  if (u.pathname === "/state") return r.end(JSON.stringify(page ? { ...page, silent: Date.now() - page.heard, lost: lost() } : {}));
  if (u.pathname === "/busy") return r.end(JSON.stringify(await busy()));
  if (u.pathname === "/late") return setTimeout(() => r.end("late"), Number(u.searchParams.get("ms")));
  if (u.pathname === "/spy.js") return r.writeHead(200, { "content-type": "text/javascript" }).end(`const ready = ${ready};(${ADDED[u.searchParams.get("v")] ?? "() => {}"})();(${spy})()`);
  const add = `<script src="/spy.js${u.search}"></script>`;
  if (BARE[u.pathname]) return r.writeHead(200, { "content-type": "text/html", "cache-control": "no-store" }).end(BARE[u.pathname].replace("<head>", "<head>" + add));
  const a = await fetch(from + q.url, { headers: { "accept-encoding": "identity" } }).catch(() => null);
  if (!a) return r.writeHead(502).end();
  const type = a.headers.get("content-type") ?? "";
  let body = Buffer.from(await a.arrayBuffer());
  if (type.includes("html")) body = String(body).replace("<head>", "<head>" + add);
  r.writeHead(a.status, { "content-type": type, "cache-control": "no-store" }).end(body);
}).listen(4181, "0.0.0.0");
// Node closes a connection after 5 idle seconds. A message that is sent on it in that moment is lost, and a POST is not sent again.
server.keepAliveTimeout = 0;
tell("ready");
