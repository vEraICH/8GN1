// What `run.mjs --toast` asks our toasts, in each browser. Every question opens a page of its own, and says `ok(good, words,
// facts)` for each thing it looks at. The facts are printed when the answer is wrong.
// The questions are asked one after the other: many pages at once make a busy machine answer wrong.
// What should happen is waited for, up to LIMIT. A fixed `wait` is where the time itself is asked about: the clocks are real
// ones, and a toast stays 4 seconds, 10 with an action. LIMIT stays well under what is left of those 10.
const LIMIT = 5000;
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const fire = (p, ...names) => p.evaluate((all) => window.fire(...all), names);
const set = (p, which, is = true) => p.evaluate(([w, i]) => window.set(w, i), [which, is]);
const button = (p, name) => p.getByRole("button", { name, exact: true });

/** What can be seen now. `hit`: a press on the toast's words would reach it. */
const see = (p) => p.evaluate(() => {
  const region = document.querySelector("[data-8gn1-toast-viewport]"), focus = document.activeElement;
  return {
    open: !!region.querySelector("ol[data-open]"), home: region.closest('[role="dialog"]') ? "dialog" : "page", dialogs: document.querySelectorAll('[role="dialog"][data-state="open"]:not([popover])').length,
    focus: focus?.dataset.b ?? focus?.textContent.slice(0, 20), inRegion: region.contains(focus), undone: window.counted.undone,
    all: [...region.querySelectorAll("[data-8gn1-toast]")].map((e) => {
      const r = e.getBoundingClientRect(), at = document.elementFromPoint(r.x + 60, r.y + r.height / 2);
      return { words: e.textContent.slice(0, 12), x: Math.round(r.x), top: r.y, bottom: r.bottom, w: Math.round(r.width), hit: e.contains(at), whole: [...e.querySelectorAll("[data-8gn1-toast-title]")].every((t) => getComputedStyle(t).visibility === "visible") };
    }),
  };
});

/** Waits until nothing moves and no toast is on its way out. If that does not come, the answers say what is there. */
async function still(p) {
  await p.waitForFunction(() => !document.querySelector('[data-8gn1-toast][data-state="closed"]') && !document.getAnimations().some((a) => a.playState === "running" && Number.isFinite(a.effect.getComputedTiming().endTime)), null, { timeout: LIMIT }).catch(() => {});
  await p.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
}
/** What can be seen once `is` is true of it and nothing moves. After LIMIT, what can be seen then. */
async function until(p, is) {
  const end = Date.now() + LIMIT;
  for (;;) {
    await still(p);
    const s = await see(p);
    if (is(s) || Date.now() > end) return s;
    await wait(50);
  }
}
/** There are this many toasts, and a press would reach the newest. */
const there = (p, many) => until(p, (s) => s.all.length === many && s.all.at(-1).hit);
const gone = (s) => !s.all.length;

/** A finger on the first toast, in steps of 5 pixels. Playwright's finger only taps. Returns how far the toast followed. */
const swipe = (p, by) => p.evaluate(async (by) => {
  const toast = document.querySelector("[data-8gn1-toast]"), from = toast.getBoundingClientRect(), target = toast.querySelector("[data-8gn1-toast-title]");
  const say = (type, x) => target.dispatchEvent(new PointerEvent(type, { pointerType: "touch", pointerId: 1, isPrimary: true, bubbles: true, cancelable: true, clientX: from.x + 40 + x, clientY: from.y + 10 }));
  HTMLElement.prototype.setPointerCapture = () => {}; // The browser knows no such finger.
  say("pointerdown", 0);
  for (let x = 5; x <= by; x += 5) { say("pointermove", x); await new Promise((ok) => setTimeout(ok, 8)); }
  const followed = Math.round(toast.getBoundingClientRect().x - from.x);
  say("pointerup", by);
  return followed;
}, by);

const PHONE = { viewport: { width: 390, height: 700 }, hasTouch: true };
const QUESTIONS = {
  async "a pile"({ page, ok }) {
    const p = await page();
    await fire(p, "export", "boat"); await there(p, 2); await fire(p, "free");
    let s = await there(p, 3);
    const [oldest, middle, newest] = s.all;
    ok(s.all.length === 3 && newest.hit && oldest.top < middle.top && middle.top < newest.top && newest.top - oldest.top < 24, "only edges of the older ones look out above the newest", s.all);
    await p.mouse.move(newest.x + 40, oldest.top + 3);
    const list = (s) => s.open && s.all.length === 3 && s.all.every((t) => t.hit) && s.all[0].bottom < s.all[1].top && s.all[1].bottom < s.all[2].top;
    s = await until(p, list);
    ok(list(s), "a pointer on the outermost edge opens it, and all can be read", s);
    await wait(4300); s = await see(p);
    ok(s.all.length === 3, "while it is open, no clock runs", s.all);
    await p.mouse.move(100, 100); s = await until(p, (s) => !s.open);
    ok(!s.open && s.all.length === 3, "it closes when the pointer leaves", s);
    await wait(4200); s = await until(p, (s) => s.all.length === 1);
    ok(s.all.length === 1 && s.all[0].words.startsWith("Boat"), "then the clocks go on, and the one with an action stays longer", s.all);
  },
  async "more than three"({ page, ok }) {
    const p = await page();
    await fire(p, "fail", "export", "boat", "free", "long");
    const { all } = await until(p, (s) => s.all.length === 4 && s.all[0].hit);
    ok(all.length === 4 && !all.some((t) => t.words.startsWith("Harbour")), "the oldest goes, and a failure does not count", all);
    ok(all[0].words.startsWith("Could") && all[0].hit && all[0].bottom < all[1].top, "the failure stands whole above the pile", all);
  },
  async "over a dialog"({ page, ok }) {
    const p = await page();
    await set(p, "first"); await until(p, (s) => s.dialogs === 1); await button(p, "Move").click();
    // Without the popover feature, before Safari 17, it stands at the foot of the dialog.
    const native = await p.evaluate(() => "popover" in HTMLElement.prototype);
    const foot = (s) => s.home === "dialog" && s.all[0]?.hit && (s.all[0].bottom > 600 || !native);
    let s = await until(p, foot);
    ok(foot(s), "it lies in the dialog, is seen, and stands at the foot of the window", s);
    await button(p, "Undo").click(); s = await until(p, gone);
    ok(s.undone === 1 && s.dialogs === 1 && !s.all.length, "Undo comes once, and the dialog stays open", s);
    await button(p, "Move").click(); await there(p, 1); await button(p, "Dismiss").click(); s = await until(p, gone);
    ok(s.dialogs === 1 && !s.all.length, "Dismiss, and the dialog stays open", s);
    await fire(p, "export", "free"); s = await there(p, 2);
    await p.mouse.move(s.all.at(-1).x + 40, s.all.at(-1).top + 12); s = await until(p, (s) => s.open);
    ok(s.open, "a pointer opens the pile there too", s);
    await p.keyboard.press("Escape"); s = await until(p, (s) => !s.open);
    ok(!s.open && s.dialogs === 1 && s.all.length === 2, "Escape closes the pile and not the dialog", s);
    const left = (s) => !s.dialogs && s.home === "page" && s.all.length === 2 && s.all[1].hit;
    await p.keyboard.press("Escape"); s = await until(p, left);
    ok(left(s), "Escape again closes the dialog, and the toasts are still there", s);
  },
  async "a press beside the dialog, after Undo"({ page, ok }) {
    const p = await page();
    await set(p, "first"); await until(p, (s) => s.dialogs === 1); await fire(p, "boat"); await there(p, 1); await button(p, "Undo").click(); await until(p, gone);
    await p.mouse.click(200, 650);
    const s = await until(p, (s) => !s.dialogs);
    ok(!s.dialogs, "closes it, as before", s);
  },
  async "a dialog that opens under a toast"({ page, ok }) {
    for (const how of ["at once", "later", "in a transition"]) {
      const p = await page();
      await fire(p, "boat"); await there(p, 1);
      // Looks at the toast in every frame, from before the dialog opens until it has.
      await p.evaluate(() => {
        window.least = 1;
        const look = () => { const toast = document.querySelector("[data-8gn1-toast]"); if (toast) window.least = Math.min(window.least, Number(getComputedStyle(toast).opacity)); window.looking = requestAnimationFrame(look); };
        look();
      });
      await p.evaluate((how) => (how === "later" ? setTimeout(() => window.set("first", true), 5) : how === "at once" ? window.set("first", true) : window.slowly("first")), how);
      const inside = (s) => s.home === "dialog" && s.all[0]?.hit && s.focus === "First";
      let s = await until(p, inside);
      const least = await p.evaluate(() => { cancelAnimationFrame(window.looking); return window.least; });
      ok(least === 1, `${how}: the toast goes in without coming anew`, least);
      ok(inside(s), `${how}: the dialog gives the focus to its own field`, s);
      await button(p, "Undo").click(); s = await until(p, (s) => s.undone === 1);
      ok(s.undone === 1, `${how}: and Undo works there`, s);
    }
  },
  async "a dialog in a dialog"({ page, ok }) {
    const p = await page();
    await set(p, "first"); await until(p, (s) => s.dialogs === 1); await fire(p, "boat"); await set(p, "second");
    const upper = () => !!document.querySelector("[data-second] [data-8gn1-toast]");
    await p.waitForFunction(upper, null, { timeout: LIMIT }).catch(() => {});
    await still(p);
    ok(await p.evaluate(upper), "the toast goes into the upper one");
    await button(p, "Undo").click();
    const s = await until(p, (s) => s.undone === 1);
    ok(s.undone === 1 && s.dialogs === 2, "and its button works there", s);
  },
  async "Save closes its dialog"({ page, ok }) {
    const p = await page();
    await set(p, "first"); await until(p, (s) => s.dialogs === 1); await button(p, "Save").click();
    const stays = (s) => s.all.length === 1 && s.all[0].hit && s.home === "page" && !s.dialogs;
    let s = await until(p, stays);
    ok(stays(s), "and the toast stays", s);
    await button(p, "Undo").click(); s = await until(p, (s) => s.undone === 1);
    ok(s.undone === 1, "and its button works", s);
  },
  async "the keys"({ page, ok, TAB }) {
    const p = await page();
    await p.focus("[data-b=Field]"); await fire(p, "export", "free"); await there(p, 2); await p.keyboard.press("F8");
    let s = await until(p, (s) => s.inRegion && s.open);
    ok(s.inRegion && s.open, "F8 brings the focus and opens the pile", s);
    await p.keyboard.press(TAB); await p.keyboard.press("Escape"); s = await until(p, (s) => s.all.length === 1);
    ok(s.all.length === 1 && s.inRegion, "Escape closes the toast that has the focus, and the focus stays with the others", s);
    await p.keyboard.press(TAB); await p.keyboard.press("Enter"); s = await until(p, (s) => gone(s) && s.focus === "Field");
    ok(!s.all.length && s.focus === "Field", "the last one goes, and the focus is back in the field", s);
    await fire(p, "boat", "free"); await there(p, 2); await p.keyboard.press("F8"); await until(p, (s) => s.open); await p.keyboard.press("Escape");
    s = await until(p, (s) => !s.open && s.focus === "Field");
    ok(!s.open && s.all.length === 2 && s.focus === "Field", "Escape on the pile closes it and gives the focus back", s);
  },
  async "the toast after Undo"({ page, ok }) {
    const p = await page();
    await fire(p, "boat"); await there(p, 1); await button(p, "Undo").click(); await until(p, gone); await p.mouse.move(100, 100);
    // The button went away with the focus and the pointer on it. A browser may not say that they have left.
    await fire(p, "free"); await there(p, 1); await wait(4000);
    const s = await until(p, gone);
    ok(!s.all.length, "its clock runs, and it goes", s);
  },
  async "a finger"({ page, ok }) {
    const p = await page(PHONE);
    await fire(p, "export", "free", "boat");
    let s = await there(p, 3);
    const list = (s) => s.open && s.all.every((t) => t.hit);
    await p.touchscreen.tap(s.all[2].x + 60, s.all[2].top + 20); s = await until(p, list);
    ok(list(s), "a tap opens the pile", s);
    await wait(4200); s = await see(p);
    ok(s.all.length === 3, "and no clock runs", s.all);
    await p.touchscreen.tap(100, 100); s = await until(p, (s) => !s.open);
    ok(!s.open, "a tap beside closes it", s);
    const at = await button(p, "Undo").boundingBox();
    await p.touchscreen.tap(at.x + at.width / 2, at.y + at.height / 2); s = await until(p, (s) => s.undone === 1 && s.all.length === 2);
    ok(s.undone === 1 && s.all.length === 2 && !s.open, "a tap on Undo undoes once, and opens nothing", s);
  },
  async "a swipe"({ page, ok }) {
    const p = await page(PHONE);
    await fire(p, "long");
    const from = (await there(p, 1)).all[0].x, short = await swipe(p, 40);
    let s = await until(p, (s) => s.all[0]?.x === from);
    ok(short === 40 && s.all[0]?.x === from, "a short one: the toast follows the finger and comes back", { short, from, s });
    if (!s.all.length) return;
    const long = await swipe(p, 80);
    s = await until(p, gone);
    ok(long === 80 && !s.all.length, "a long one sends it away", { long, s });
  },
};

export const toastQuestions = Object.keys(QUESTIONS);

/** Asks one browser everything, `atOnce` questions at a time. Returns the lines to print. */
export async function askToasts(name, browser, address, only, atOnce = 1) {
  const lines = [], todo = Object.entries(QUESTIONS).filter(([q]) => !only || q.includes(only));
  let right = 0, asked = 0;
  const one = async ([q, ask]) => {
    const ok = (good, words, facts) => { asked++; if (good) right++; else lines.push(`  WRONG  ${q}: ${words}\n         ${JSON.stringify(facts)}`); };
    const contexts = [];
    const page = async (options = {}) => {
      const context = await browser.newContext({ viewport: { width: 1000, height: 700 }, ...options });
      contexts.push(context);
      const p = await context.newPage();
      p.setDefaultTimeout(2 * LIMIT);
      p.on("pageerror", (e) => ok(false, "the page has an error", String(e).slice(0, 160)));
      await p.goto(`${address}?show=toast&asked`);
      await p.waitForFunction(() => window.fire);
      return p;
    };
    // Safari's Tab passes buttons by; with Option it does not.
    try { await ask({ page, ok, TAB: name === "webkit" ? "Alt+Tab" : "Tab" }); } catch (e) { ok(false, "it stopped", String(e.message).split("\n")[0]); }
    await Promise.all(contexts.map((c) => c.close()));
  };
  await Promise.all(Array.from({ length: atOnce }, async () => { for (let next; (next = todo.shift()); ) await one(next); }));
  await browser.close();
  return [`== ${name} ${browser.version()}: ${right} of ${asked} right`, ...lines].join("\n");
}
