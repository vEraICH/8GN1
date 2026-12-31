// The walk of the design (docs/design/0.2.0-drawn-verifier.md, "The walk"): one sample through one camera, from rest to
// what opens and what scrolls. Every moment at rest is a frame, and each frame has a name: see the README. It judges
// nothing. The page's clock stands still and moves only when the walk says, so the same sample gives the same frames.
import { countChanges, LIVE_ROLES, nameThings, OPENS } from "./inside.mjs";
import { walk as look } from "./walk.mjs";

/** The design's cameras. `all`: every frame; otherwise rest and open. `text`: the browser's own text size, where it is 16 at
    the usual. The design's `large text` is written `large-text`, so that a mark can name it. */
export const CAMERAS = [
  { name: "desk", width: 1280, height: 800, all: true },
  { name: "phone", width: 390, height: 844, all: true },
  { name: "low", width: 844, height: 390, all: false },
  { name: "large-text", width: 390, height: 844, all: false, text: 32 },
];
const DAY = Date.UTC(2026, 0, 15, 10);
/** How long a step is given before the first reading: past every delay a person waits for, such as a tooltip's. */
const PASSES = 1000;
/** Two readings this far apart must be the same, and they have this many tries. */
const APART = 100, TRIES = 20;
/** Keys of what opens start here, one block for each opener, so that the same opener gives the same keys after a reload. */
const BLOCK = 1e7, INNER = 1e5;

// ---- In the page. Each of these must not use anything from outside itself.

/** What opens something and can be pressed or pointed at now. With `inside`, only what was not there before the last step. */
function findOpeners(inside) {
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width >= 2 && r.height >= 2 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }); };
  const known = globalThis.__called();
  const all = [...known].filter(([, it]) => it.opens);
  // A step is written with the opener's words and number. Where two openers would be written alike, the role tells them apart.
  const written = (it) => `"${it.words || it.role}"${it.nth > 1 ? ` #${it.nth}` : ""}`;
  const times = new Map();
  for (const [, it] of all) times.set(written(it), (times.get(written(it)) ?? 0) + 1);
  const found = [];
  for (const [e, it] of all) {
    const marked = e.getAttribute("data-sample-trigger");
    const open = e.getAttribute("aria-expanded") === "true" || (e.getAttribute("role") === "tab" && e.getAttribute("aria-selected") === "true") || (e.tagName === "SUMMARY" && e.parentElement.open);
    if (!seen(e) || open || e.closest("[inert]")) continue;
    // What is disabled often takes no pointer either. It is said, so this is asked first.
    const disabled = e.matches(":disabled, [aria-disabled=true]");
    if (!disabled && getComputedStyle(e).pointerEvents === "none") continue;
    if (inside && window.__before.has(e)) continue;
    // Of one inside another, the inner one is pressed, unless the outer is the one the sample marked. The other is said.
    const beside = marked === null && (all.some(([other]) => other !== e && e.contains(other) && seen(other)) || found.some((f) => f.marked && f.e.contains(e)));
    const off = disabled ? "disabled, not pressed" : beside ? "not pressed, one opener is inside another" : null;
    // How a person closes what this opens. A tab is not closed. What unfolds in its place is pressed again. The rest: Escape.
    // A combobox has a popup also where it does not say so: its `aria-haspopup` is `listbox` by itself.
    const popup = e.getAttribute("aria-haspopup");
    const unfolds = e.tagName === "SUMMARY" || (it.role !== "combobox" && e.hasAttribute("aria-expanded") && (popup === null || popup === "false"));
    const close = it.role === "tab" ? null : unfolds && marked !== "hover" ? "press" : "escape";
    const label = times.get(written(it)) > 1 ? `${it.role} ${written(it)}` : written(it);
    found.push({ e, label, name: it.name, marked: marked !== null, point: marked === "hover", close, off });
  }
  window.__openers = found.map((f) => f.e);
  return found.map(({ e, ...facts }) => facts);
}

/** What opens by pointing, can be seen, and no sample marks to be pointed at. `kinds`: the selector of each kind. */
function findPointed(kinds) {
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width >= 2 && r.height >= 2 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }); };
  const known = globalThis.__called(), marks = [...document.querySelectorAll('[data-sample-trigger="hover"]')], found = [];
  for (const [kind, selector] of Object.entries(kinds)) for (const e of document.querySelectorAll(selector)) {
    // A mark on it or inside it walks it. A mark around it walks it when it is the only one of its kind there.
    const walked = marks.some((m) => e.contains(m) || (m.contains(e) && m.querySelectorAll(selector).length === 1));
    if (!walked && seen(e)) found.push([window.__keys.get(e), kind, known.get(e)?.name ?? "with no name"]);
  }
  return found;
}

/** Keeps what can be seen now, to tell later what has opened. */
function remember() {
  window.__before = new Set([...document.body.querySelectorAll("*")].filter((e) => { const r = e.getBoundingClientRect(); return r.width >= 2 && r.height >= 2 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }); }));
}

/** What a person can scroll: each part inside, the innermost first, then the page. */
function findScrollers() {
  const modal = [...document.querySelectorAll("dialog:modal")].at(-1);
  const depth = (e) => { let n = 0; for (; e; e = e.parentElement) n++; return n; };
  const reached = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.clientHeight > 1 && e.clientWidth > 1 && !e.closest("[inert]") && getComputedStyle(e).pointerEvents !== "none" && (!modal || modal.contains(e));
  const root = document.scrollingElement, list = [];
  const inside = [...document.body.querySelectorAll("*")].filter(reached).sort((a, b) => depth(b) - depth(a));
  let part = 0;
  for (const e of inside) {
    const style = getComputedStyle(e);
    const axes = [["y", style.overflowY, e.scrollHeight - e.clientHeight], ["x", style.overflowX, e.scrollWidth - e.clientWidth]].filter(([, how, more]) => /auto|scroll/.test(how) && more > 1);
    if (!axes.length) continue;
    part++;
    const named = e.getAttribute("aria-label") || (e.getAttribute("aria-labelledby") ?? "").split(" ").map((id) => document.getElementById(id)?.textContent ?? "").join(" ").trim();
    for (const [axis] of axes) list.push({ e, axis, label: (named ? `"${named.replace(/\s+/g, " ").slice(0, 40)}"` : `part ${part}`) + (axis === "x" ? " sideways" : "") });
  }
  const locked = (axis) => [document.documentElement, document.body].some((e) => /hidden|clip/.test(getComputedStyle(e)[axis === "y" ? "overflowY" : "overflowX"]));
  for (const [axis, more] of [["y", root.scrollHeight - root.clientHeight], ["x", root.scrollWidth - root.clientWidth]]) if (more > 1 && !locked(axis)) list.push({ e: root, axis, label: axis === "x" ? "the page sideways" : "the page" });
  window.__scrollers = list;
  return list.map(({ label }) => label);
}

/** Scrolls the scroller `i` to its step `k` from where it stood. False when it cannot go further. */
function scrollStep([i, k]) {
  const scroller = window.__scrollers[i], { e, axis } = scroller;
  const [at, size, full] = axis === "y" ? ["scrollTop", "clientHeight", "scrollHeight"] : ["scrollLeft", "clientWidth", "scrollWidth"];
  scroller.from ??= e[at];
  const before = e[at];
  // A part that reads from right to left counts its sideways place downwards.
  const way = axis === "x" && getComputedStyle(e).direction === "rtl" ? -1 : 1;
  e.scrollTo({ [axis === "y" ? "top" : "left"]: scroller.from + way * Math.min(k * e[size], e[full] - e[size]), behavior: "instant" });
  return Math.abs(e[at] - before) > 0.5;
}

/** Where everything that is scrolled stands, and putting it back there. */
function keepPlaces(whose) {
  (window.__places ??= {})[whose] = [document.scrollingElement, ...document.body.querySelectorAll("*")].map((e) => [e, e.scrollLeft, e.scrollTop]);
}
function putBack(whose) {
  for (const [e, left, top] of window.__places[whose]) if (e.isConnected && (e.scrollLeft !== left || e.scrollTop !== top)) e.scrollTo({ left, top, behavior: "instant" });
}
/** What the walk itself moved since `keepPlaces`, to reach what it presses. What the page moves later is the page's own.
    `more`: a second press of the same step, and what the first one moved is still to be put back. */
function noteReached(more) {
  const moved = window.__places.reach.filter(([e, left, top]) => e.scrollLeft !== left || e.scrollTop !== top);
  const before = more ? window.__reached : [];
  window.__reached = [...before, ...moved.filter(([e]) => !before.some(([other]) => other === e))];
  return moved.length > 0;
}
function putBackReached() {
  for (const [e, left, top] of window.__reached) if (e.isConnected) e.scrollTo({ left, top, behavior: "instant" });
}
function places() {
  const of = (read) => Object.fromEntries(window.__scrollers.map((s) => [s.label, Math.round(read(s))]));
  return {
    at: of(({ e, axis }) => (axis === "y" ? e.scrollTop : e.scrollLeft)),
    // The farthest each can be scrolled, to tell a part that jumped from one that grew and stands at its end.
    most: of(({ e, axis }) => (axis === "y" ? e.scrollHeight - e.clientHeight : e.scrollWidth - e.clientWidth)),
  };
}

/** Waits for the browser itself, which the page's clock does not move: two drawn frames. How much still moves and will end. */
async function drawnFrames() {
  // The clock has its own `requestAnimationFrame`. This one is told by the browser, once for each frame it draws.
  const frame = () => new Promise((done) => { const o = new IntersectionObserver(() => (o.disconnect(), done())); o.observe(document.documentElement); });
  await frame();
  await frame();
  return document.getAnimations().filter((a) => a.playState === "running" && Number.isFinite(a.effect?.getComputedTiming().endTime)).length;
}

// ---- The walk.

/**
 * Whether what a step brought is still there. Brought: it can be seen after the step, and neither the element nor anything
 * that looked so could be seen before it. It is still there as the same element, or as another that looks the same. What
 * shows only because the focus is back, such as a tooltip, was not brought, nor what showed when the pointer was on the
 * opener and had not pressed (`pointed`). Where the step brought nothing new to the eye
 * of this kind, the page is still open when it looks as after the step and not as before.
 */
function stillOpen(before, pointed, opened, after) {
  const sign = (n) => JSON.stringify([n.tag, n.text, n.box]);
  const seen = [...before, ...pointed].filter((n) => n.seen), keys = new Set(seen.map((n) => n.key)), signs = new Set(seen.map(sign));
  const brought = opened.filter((n) => n.seen && !keys.has(n.key) && !signs.has(sign(n)));
  if (!brought.length) return looks(after, opened) && !looks(after, before);
  const its = new Set(brought.map((n) => n.key)), like = new Set(brought.map(sign));
  return after.some((n) => n.seen && (its.has(n.key) || like.has(sign(n))));
}
const without = (name, value) => (name === "key" ? undefined : value);
/**
 * A reading without what changes for ever and says so with its role (the design, "Certain, or may be"): nothing inside such
 * a part, nothing of the part itself but that it is there, and of what holds it not how large it is, since it grows with it.
 */
function still(nodes) {
  const inside = new Set(), around = new Set();
  nodes.forEach((n, i) => {
    const live = LIVE_ROLES.includes(n.props?.role) || n.tag === "progress";
    if (live || inside.has(n.parent)) inside.add(i);
    if (live && !inside.has(n.parent)) for (let p = n.parent; p != null; p = nodes[p].parent) around.add(p);
  });
  if (!inside.size) return nodes;
  const index = new Map();
  const out = [];
  nodes.forEach((n, i) => {
    if (inside.has(n.parent)) return;
    index.set(i, out.length);
    const parent = n.parent == null ? null : index.get(n.parent);
    if (inside.has(i)) out.push({ parent, key: n.key, tag: n.tag });
    else if (around.has(i)) out.push({ ...n, parent, box: n.box.slice(0, 2), inner: undefined, page: undefined });
    else out.push({ ...n, parent });
  });
  return out;
}
/** The same tree and the same boxes. */
const same = (a, b) => JSON.stringify(a, without) === JSON.stringify(b, without);
/** The same to the walk that waits for rest. */
const atRest = (a, b) => same(still(a), still(b));
/** What stands otherwise in two readings, in a few words, for a page whose boxes move and whose tree does not change. */
function differing(a, b) {
  const [one, other] = [still(a), still(b)];
  const i = other.findIndex((n, i) => !one[i] || JSON.stringify(one[i], without) !== JSON.stringify(n, without));
  const node = other[i < 0 ? other.length - 1 : i];
  return node ? [node.name ?? (node.text !== undefined ? `the text "${node.text.slice(0, 40)}"` : `<${node.tag}>`)] : [];
}
/** The same page, scrolled to the same place. Its boxes do not tell where it is scrolled to. */
const asBefore = (a, b) => same(a.nodes, b.nodes) && same(a.window, b.window);
/** The same to the eye: what can be seen, and where it stands. A closed list that stays in the page is not a difference. */
const looks = (a, b) => same(...[a, b].map((nodes) => nodes.filter((n) => n.seen).map((n) => [n.tag, n.text, n.box])));

/** The long look: how much of the page's own time, in steps of how long. */
const LONG = 3000;

/** What the last step of the clock set going is done, and how often the tree changed in it. A message passes after what was
    posted before it, such as a framework's own work, and the page's clock does not hold it back. */
async function changed() {
  for (let i = 0; i < 2; i++) await new Promise((done) => { const c = new MessageChannel(); c.port1.onmessage = done; c.port2.postMessage(0); });
  return window.__tree.take();
}
/** The parts that changed since this was last asked, in words. */
const where = () => window.__tree.where();

/** A new page for one camera. It counts what is still on its way. */
export async function open(browser, camera) {
  const page = await browser.newPage({ viewport: { width: camera.width, height: camera.height }, reducedMotion: "reduce" });
  await page.addInitScript(nameThings, OPENS);
  await page.addInitScript(countChanges, LIVE_ROLES);
  page.onItsWay = 0;
  page.on("request", () => page.onItsWay++);
  for (const end of ["requestfinished", "requestfailed"]) page.on(end, () => page.onItsWay--);
  // A person's larger text, as the person sets it: the browser's own text size, and the theme's root follows it.
  if (camera.text) {
    const session = await page.context().newCDPSession(page);
    await session.send("Page.enable");
    await session.send("Page.setFontSizes", { fontSizes: { standard: camera.text } });
  }
  // An hour before, so that a slow machine is not past the hour when the clock is stopped.
  await page.clock.install({ time: DAY - 3.6e6 });
  await page.clock.pauseAt(DAY);
  return page;
}

/** Walks one sample. `name` writes the names of components on the page before a reading. */
export async function walk({ page, url, camera, seenAt, pointed, name }) {
  const states = [], said = [], unpointed = new Map();
  const say = (what, frame, more) => said.push({ what, camera: camera.name, frame, ...(more && { more }) });
  const read = async () => {
    await name(page);
    return page.evaluate(look, { seenAt });
  };
  const arrive = async () => {
    while (page.onItsWay > 0) await page.waitForTimeout(20);
  };
  /** What the stylesheet moves runs on the browser's own time, and what leaves waits for it. It gets until `until` to end. */
  const drawn = async (until) => {
    while ((await page.evaluate(drawnFrames)) && Date.now() < until) await page.waitForTimeout(20);
    await arrive();
  };
  /** How often the tree changed since it was last asked, and the window as it is: its size, and where the page is scrolled to. */
  const since = () => page.evaluate(() => ({ changed: window.__tree.take(), window: { width: innerWidth, height: innerHeight, x: Math.round(scrollX * 100) / 100, y: Math.round(scrollY * 100) / 100 } }));
  /** Waits for rest: two equal readings with the page scrolled to the same place, and nothing changed in the tree between
      them. Otherwise `restless`, with the count. */
  const rest = async (first = PASSES) => {
    await arrive();
    const until = Date.now() + TRIES * APART;
    await drawn(until);
    await page.clock.runFor(first);
    await drawn(until);
    let before = await read(), at = await since(), changes = 0, last = before;
    await page.evaluate(where);
    for (let tries = 0; tries < TRIES; tries++) {
      await page.clock.runFor(APART);
      await page.waitForTimeout(APART);
      await drawn(until);
      const now = await read(), was = at.window;
      at = await since();
      changes += at.changed;
      if (!at.changed && same(was, at.window) && atRest(before, now)) return { nodes: now, window: at.window, restless: false };
      [last, before] = [before, now];
    }
    const changing = await page.evaluate(where);
    return { nodes: before, window: at.window, restless: true, changes, changing: changing.length ? changing : differing(last, before) };
  };
  /** Keeps what opens by pointing and is here now. A key stands for one element, so each is counted once. */
  const notePointed = async () => {
    for (const [key, kind, name] of await page.evaluate(findPointed, pointed)) unpointed.set(key, `${kind}: ${name}`);
  };
  const frame = (name, kind, from, seen, more) => {
    states.push({ name, camera: camera.name, frame: kind, from, ...more, window: seen.window, ...(seen.restless && { changes: seen.changes, changing: seen.changing }), nodes: seen.nodes });
    if (seen.restless) say("not at rest", name, `${seen.changes} changes in the tree in ${(TRIES * APART) / 1000} s`);
  };
  const keys = (from) => page.evaluate((n) => (window.__next = n), from);
  /** The page as a person first meets it, loaded anew. */
  const load = async () => {
    await page.mouse.move(0, 0);
    // The time that the steps before this one took is not the page's: it starts at the same moment each time.
    await page.clock.setSystemTime(DAY);
    await page.goto(url, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.locator("[data-sample-ready]").waitFor();
    // What shows that it is loading gets some seconds more. A sample of a part that loads for ever keeps it.
    for (let i = 0; i < 3 && (await page.locator('[role="status"]', { hasText: "Loading" }).count()); i++) await page.clock.runFor(PASSES), await arrive();
  };
  /** The same, and at rest. */
  const fresh = async () => {
    await load();
    return rest();
  };

  /** Presses, or points at, the opener `o`, or says why it cannot. `reached`: it had to be scrolled to, and this is how the
      page looked then. `again` is the element of an earlier press, pressed once more to close what it unfolded. */
  const press = async (o, at, again) => {
    let target = again;
    if (!target) {
      const found = await page.evaluate(findOpeners, false);
      const i = found.findIndex((f) => f.label === o.label);
      if (i < 0) return say("could not find", at), false;
      target = (await page.evaluateHandle((n) => window.__openers[n], i)).asElement();
    } else if (!(await target.evaluate((e) => e.isConnected))) return say("could not find", at), false;
    try {
      await page.evaluate(keepPlaces, "reach");
      // A trial scrolls as far as the press needs, also out from under what lies on it, and does not press.
      // Not before a second press: a trial itself can close what the first one opened.
      const act = (how) => (o.point ? target.hover(how) : target.click(how));
      if (again) await target.scrollIntoViewIfNeeded({ timeout: 2000 });
      else await act({ timeout: 2000, trial: true });
      const reached = (await page.evaluate(noteReached, !!again)) && (await rest(APART));
      // The trial has put the pointer on it. What shows by that alone is not what the press brings.
      let pointed = [];
      if (!again && !o.point) {
        await drawn(Date.now() + APART);
        pointed = await read();
      }
      await act({ timeout: 2000 });
      return { reached, target, pointed };
    } catch (error) {
      say("could not press", at, /intercepts pointer events/.test(error.message) ? "something lies on it" : /outside of the viewport/.test(error.message) ? "it is outside the window" : String(error.message).split("\n")[0].slice(0, 120));
      return false;
    }
  };

  /** Each part that scrolls, the innermost first, then the page with the parts left where they are. Then all goes back. Whether the page is then as it `was`. */
  const scroll = async (base, was) => {
    const scrollers = await page.evaluate(findScrollers);
    if (!scrollers.length) return true;
    await page.evaluate(keepPlaces, "scroll");
    let from = base;
    for (const [i, label] of scrollers.entries()) {
      for (let k = 1; k <= 3 && (await page.evaluate(scrollStep, [i, k])); k++) {
        const seen = await rest(APART), name = `scrolled ${base}: ${label}, step ${k}`;
        frame(name, "scrolled", from, seen, await page.evaluate(places));
        from = name;
      }
    }
    await page.evaluate(putBack, "scroll");
    return asBefore(await rest(APART), was);
  };

  /** One press from `before`. The frame it gives and what was pressed, or nothing when it could not be done or opened nothing. */
  const step = async (o, kind, name, from, before, block) => {
    await keys(block);
    await page.evaluate(remember);
    const pressed = await press(o, name);
    if (!pressed) return null;
    const seen = await rest();
    const { reached } = pressed;
    if (!seen.restless && looks(seen.nodes, reached ? reached.nodes : before.nodes)) return say("opened nothing", name), null;
    // Where the walk scrolled to the opener, the page as it stood then goes along: a step is compared with that.
    const was = reached && { name: from, camera: camera.name, frame: "was", window: reached.window, nodes: reached.nodes };
    frame(name, kind, from, seen, { opener: o.name, ...(o.marked && { marked: true }), ...(reached && { reached: true, was }) });
    await notePointed();
    return { ...seen, target: pressed.target, pointed: pressed.pointed };
  };
  /** Closes what `o` opened, as a person does: see findOpeners. Whether the page is as it was before the step, to the last
      attribute: if not, the next step starts anew. */
  const close = async (o, label, from, before, opened) => {
    const again = o.close === "press";
    if (again && !(await press(o, `closed again ${label}`, opened.target))) return false;
    if (!again) await page.keyboard.press("Escape");
    await page.evaluate(putBackReached);
    const seen = await rest();
    const still = stillOpen(before.nodes, opened.pointed, opened.nodes, seen.nodes);
    const kind = still ? "still open" : "closed again", name = `${kind} ${label}`;
    frame(name, kind, from, seen);
    if (still) say("still open", name);
    else if (!looks(seen.nodes, before.nodes)) say(`looks otherwise after ${again ? "pressing again" : "Escape"}`, name);
    return asBefore(seen, before);
  };

  const start = await fresh();
  frame("rest", "rest", null, start);
  await notePointed();
  const openers = await page.evaluate(findOpeners, false);
  let clean = !camera.all || (await scroll("rest", start));
  for (const [i, o] of openers.entries()) {
    const name = `open ${o.label}`, block = (i + 1) * BLOCK;
    if (o.off) {
      say(o.off, name);
      continue;
    }
    if (!clean) await fresh();
    clean = false;
    const opened = await step(o, "open", name, "rest", start, block);
    if (!opened) continue;
    if (!camera.all) continue;
    // What is inside, asked while it is open. Then it is closed, before anything else is done to it.
    const inner = await page.evaluate(findOpeners, true);
    const scrolls = (await page.evaluate(findScrollers)).length > 0;
    if (o.close) clean = await close(o, o.label, name, start, opened);
    if (!inner.length && !scrolls) continue;
    clean = false;
    /** The same open again, on a new page: the same elements get the same keys. */
    const again = async () => {
      await fresh();
      await keys(block);
      await page.evaluate(remember);
      const pressed = await press(o, name);
      return pressed && { ...(await rest()), target: pressed.target };
    };
    let shown = await again();
    if (!shown) continue;
    if (!(await scroll(name, shown))) shown = null;
    for (const [j, deep] of inner.entries()) {
      const label = `${o.label} > ${deep.label}`, deeper = `deeper ${label}`;
      if (deep.off) {
        say(deep.off, deeper);
        continue;
      }
      if (!shown) shown = await again();
      if (!shown) break;
      const inBlock = block + (j + 1) * INNER;
      const seen = await step(deep, "deeper", deeper, name, shown, inBlock);
      if (!seen) {
        shown = null;
        continue;
      }
      if (!(await scroll(deeper, seen))) {
        // The scrolling changed the page, or closed it all. Open both again, so that Escape meets what the frame shows.
        if (!(shown = await again())) break;
        await keys(inBlock);
        const pressed = await press(deep, deeper);
        if (!pressed) break;
        await rest();
        seen.target = pressed.target;
      }
      if (!deep.close || !(await close(deep, label, deeper, shown, seen))) shown = null;
    }
  }
  // The long look, once, from `rest`, on a page of its own so that no other frame has seen this much time pass. A page that
  // changes every half second is at rest at every reading; here it is not. The counts go on the `rest` frame.
  // It starts as `rest` does, a second and a tenth of the page's time after loading, and takes no reading of the tree.
  await load();
  await arrive();
  await page.clock.runFor(PASSES + APART);
  await drawn(Date.now() + APART);
  await page.evaluate(changed);
  await page.evaluate(where);
  const long = [];
  for (let passed = 0; passed < LONG; passed += APART) {
    await page.clock.runFor(APART);
    await arrive();
    long.push(await page.evaluate(changed));
  }
  states[0].long = long;
  // Still changing at the end: ten seconds more, to tell a page that never rests from one that is only slow. The same steps:
  // a page that sets its next beat after it has drawn gets one beat for each step, however long the step is.
  if (long.slice(-10).some(Boolean)) {
    let later = 0;
    for (let passed = 0; passed < 10 * 1000; passed += APART) {
      await page.clock.runFor(APART);
      const n = await page.evaluate(changed);
      if (n && passed >= 5 * 1000) later++;
    }
    states[0].later = later;
  }
  const changing = await page.evaluate(where);
  if (changing.length && long.some(Boolean)) states[0].changing = changing;
  for (const what of unpointed.values()) say("not pointed at", what);
  return { states, said };
}
