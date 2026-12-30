// The walk of the design (docs/design/0.2.0-drawn-verifier.md, "The walk"): one sample through one camera, from rest to
// what opens and what scrolls. Every moment at rest is a frame, and each frame has a name: see the README. It judges
// nothing. The page's clock stands still and moves only when the walk says, so the same sample gives the same frames.
import { walk as look } from "./walk.mjs";

/** The design's cameras. `all`: every frame; otherwise rest and open. The design's `large text` is left out: see the README. */
export const CAMERAS = [
  { name: "desk", width: 1280, height: 800, all: true },
  { name: "phone", width: 390, height: 844, all: true },
  { name: "low", width: 844, height: 390, all: false },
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
  // A tooltip and a hover card open by pointing. Where a sample does not mark one, its trigger is not walked.
  const NAMED = /^data-8gn1-(?!tooltip-|hover-card-)[a-z-]*-trigger$/;
  const marks = (e) => e.matches("[aria-haspopup], [aria-expanded], [aria-controls], [role=tab], summary, [data-sample-trigger]") || [...e.attributes].some((a) => NAMED.test(a.name));
  const words = (e) => (e.getAttribute("aria-label") || e.labels?.[0]?.textContent || e.textContent || e.getAttribute("placeholder") || e.value || "").replace(/\s+/g, " ").trim().slice(0, 40) || e.tagName.toLowerCase();
  const all = [...document.body.querySelectorAll("*")].filter(marks), count = new Map(), found = [];
  for (const e of all) {
    // Counted among all of them, shown or not, so that a name is the same through every camera.
    const word = words(e), nth = (count.get(word) ?? 0) + 1;
    count.set(word, nth);
    const marked = e.getAttribute("data-sample-trigger");
    const open = e.getAttribute("aria-expanded") === "true" || (e.getAttribute("role") === "tab" && e.getAttribute("aria-selected") === "true") || (e.tagName === "SUMMARY" && e.parentElement.open);
    if (!seen(e) || open || e.closest("[inert]")) continue;
    // What is disabled often takes no pointer either. It is said, so this is asked first.
    const disabled = e.matches(":disabled, [aria-disabled=true]");
    if (!disabled && getComputedStyle(e).pointerEvents === "none") continue;
    if (inside && window.__before.has(e)) continue;
    // Of one inside another, the inner one is pressed, unless the outer is the one the sample marked. The other is said.
    const beside = marked === null && (all.some((other) => other !== e && e.contains(other) && seen(other)) || found.some((f) => f.marked && f.e.contains(e)));
    const off = disabled ? "disabled, not pressed" : beside ? "not pressed, one opener is inside another" : null;
    found.push({ e, label: nth > 1 ? `"${word}" #${nth}` : `"${word}"`, marked: marked !== null, point: marked === "hover", off });
  }
  window.__openers = found.map((f) => f.e);
  return found.map(({ e, ...facts }) => facts);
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
/** What the walk itself moved since `keepPlaces`, to reach what it presses. What the page moves later is the page's own. */
function noteReached() {
  window.__reached = window.__places.reach.filter(([e, left, top]) => e.scrollLeft !== left || e.scrollTop !== top);
  return window.__reached.length > 0;
}
function putBackReached() {
  for (const [e, left, top] of window.__reached) if (e.isConnected) e.scrollTo({ left, top, behavior: "instant" });
}
function places() {
  return Object.fromEntries(window.__scrollers.map(({ e, axis, label }) => [label, Math.round(axis === "y" ? e.scrollTop : e.scrollLeft)]));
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

const without = (name, value) => (name === "key" ? undefined : value);
/** The same tree and the same boxes. */
const same = (a, b) => JSON.stringify(a, without) === JSON.stringify(b, without);
/** The same to the eye: what can be seen, and where it stands. A closed list that stays in the page is not a difference. */
const looks = (a, b) => same(...[a, b].map((nodes) => nodes.filter((n) => n.seen).map((n) => [n.tag, n.text, n.box])));

/** A new page for one camera. It counts what is still on its way. */
export async function open(browser, camera) {
  const page = await browser.newPage({ viewport: { width: camera.width, height: camera.height }, reducedMotion: "reduce" });
  page.onItsWay = 0;
  page.on("request", () => page.onItsWay++);
  for (const end of ["requestfinished", "requestfailed"]) page.on(end, () => page.onItsWay--);
  // An hour before, so that a slow machine is not past the hour when the clock is stopped.
  await page.clock.install({ time: DAY - 3.6e6 });
  await page.clock.pauseAt(DAY);
  return page;
}

/** Walks one sample. `name` writes the names of components on the page before a reading. */
export async function walk({ page, url, camera, seenAt, name }) {
  const states = [], said = [];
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
  /** Waits until two readings are the same. `changes` is left at 0 for a page at rest. */
  const rest = async (first = PASSES) => {
    await arrive();
    const until = Date.now() + TRIES * APART;
    await drawn(until);
    await page.clock.runFor(first);
    await drawn(until);
    let before = await read(), changes = 0;
    while (changes < TRIES) {
      await page.clock.runFor(APART);
      await page.waitForTimeout(APART);
      await drawn(until);
      const now = await read();
      if (same(before, now)) return { nodes: now, changes: 0 };
      changes++;
      before = now;
    }
    return { nodes: before, changes };
  };
  const frame = (name, kind, from, seen, more) => {
    states.push({ name, camera: camera.name, frame: kind, from, ...more, ...(seen.changes && { changes: seen.changes }), nodes: seen.nodes });
    if (seen.changes) say("not at rest", name, `${seen.changes} changes in ${(TRIES * APART) / 1000} s`);
  };
  const keys = (from) => page.evaluate((n) => (window.__next = n), from);
  /** The page as a person first meets it. */
  const fresh = async () => {
    await page.mouse.move(0, 0);
    // The time that the steps before this one took is not the page's: it starts at the same moment each time.
    await page.clock.setSystemTime(DAY);
    await page.goto(url, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.locator("[data-sample-ready]").waitFor();
    // What shows that it is loading gets some seconds more. A sample of a part that loads for ever keeps it.
    for (let i = 0; i < 3 && (await page.locator('[role="status"]', { hasText: "Loading" }).count()); i++) await page.clock.runFor(PASSES), await arrive();
    return rest();
  };

  /** Presses, or points at, the opener with this name. Says why when it cannot. `reached`: it had to be scrolled to, and this is how the page looked then. */
  const press = async (label, at) => {
    const found = await page.evaluate(findOpeners, false);
    const i = found.findIndex((f) => f.label === label);
    if (i < 0) return say("could not find", at), false;
    const target = (await page.evaluateHandle((n) => window.__openers[n], i)).asElement();
    try {
      await page.evaluate(keepPlaces, "reach");
      // A trial scrolls as far as the press needs, also out from under what lies on it, and does not press.
      const act = (how) => (found[i].point ? target.hover(how) : target.click(how));
      await act({ timeout: 2000, trial: true });
      const reached = (await page.evaluate(noteReached)) && (await rest(APART)).nodes;
      await act({ timeout: 2000 });
      return { reached };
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
        frame(name, "scrolled", from, seen, { at: await page.evaluate(places) });
        from = name;
      }
    }
    await page.evaluate(putBack, "scroll");
    return same((await rest(APART)).nodes, was.nodes);
  };

  /** One press from `before`. The frame it gives, or nothing when the step could not be done or opened nothing. */
  const step = async (o, kind, name, from, before, block) => {
    await keys(block);
    await page.evaluate(remember);
    const pressed = await press(o.label, name);
    if (!pressed) return null;
    const seen = await rest();
    if (!seen.changes && looks(seen.nodes, pressed.reached || before.nodes)) return say("opened nothing", name), null;
    frame(name, kind, from, seen, { opener: o.label, ...(o.marked && { marked: true }), ...(pressed.reached && { reached: true }) });
    return seen;
  };
  /** Escape. Whether the page is as it was before the press, to the last attribute: if not, the next step starts anew. */
  const escape = async (label, from, before) => {
    const name = `closed again ${label}`;
    await page.keyboard.press("Escape");
    await page.evaluate(putBackReached);
    const seen = await rest();
    frame(name, "closed again", from, seen);
    if (!looks(seen.nodes, before.nodes)) say("looks otherwise after Escape", name);
    return same(seen.nodes, before.nodes);
  };

  const start = await fresh();
  frame("rest", "rest", null, start);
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
    // What is inside, asked while it is open. Then Escape, before anything else is done to it.
    const inner = await page.evaluate(findOpeners, true);
    const scrolls = (await page.evaluate(findScrollers)).length > 0;
    clean = await escape(o.label, name, start);
    if (!inner.length && !scrolls) continue;
    clean = false;
    /** The same open again, on a new page: the same elements get the same keys. */
    const again = async () => {
      await fresh();
      await keys(block);
      await page.evaluate(remember);
      return (await press(o.label, name)) && rest();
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
        if (!(await press(deep.label, deeper))) break;
        await rest();
      }
      if (!(await escape(label, deeper, shown))) shown = null;
    }
  }
  return { states, said };
}
