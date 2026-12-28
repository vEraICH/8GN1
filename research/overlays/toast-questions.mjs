// What `run.mjs --toast` asks our toasts, in each browser. Every question opens a page of its own, and says `ok(good, words,
// facts)` for each thing it looks at. The facts are printed when the answer is wrong.
// The clocks are real ones: a toast stays 4 seconds, and 10 with an action. So the questions run side by side.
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
    await fire(p, "export", "boat"); await wait(500); await fire(p, "free"); await wait(500);
    let s = await see(p);
    const [oldest, middle, newest] = s.all;
    ok(s.all.length === 3 && newest.hit && oldest.top < middle.top && middle.top < newest.top && newest.top - oldest.top < 24, "only edges of the older ones look out above the newest", s.all);
    await p.mouse.move(newest.x + 40, oldest.top + 3); await wait(500); s = await see(p);
    ok(s.open && s.all.every((t) => t.hit) && s.all[0].bottom < s.all[1].top && s.all[1].bottom < s.all[2].top, "a pointer on the outermost edge opens it, and all can be read", s);
    await wait(4300); s = await see(p);
    ok(s.all.length === 3, "while it is open, no clock runs", s.all);
    await p.mouse.move(100, 100); await wait(500); s = await see(p);
    ok(!s.open && s.all.length === 3, "it closes when the pointer leaves", s);
    await wait(4200); s = await see(p);
    ok(s.all.length === 1 && s.all[0].words.startsWith("Boat"), "then the clocks go on, and the one with an action stays longer", s.all);
  },
  async "more than three"({ page, ok }) {
    const p = await page();
    await fire(p, "fail", "export", "boat", "free", "long"); await wait(700);
    const { all } = await see(p);
    ok(all.length === 4 && !all.some((t) => t.words.startsWith("Harbour")), "the oldest goes, and a failure does not count", all);
    ok(all[0].words.startsWith("Could") && all[0].hit && all[0].bottom < all[1].top, "the failure stands whole above the pile", all);
  },
  async "over a dialog"({ page, ok }) {
    const p = await page();
    await set(p, "first"); await wait(400); await button(p, "Move").click(); await wait(400);
    let s = await see(p);
    // Without the popover feature, before Safari 17, it stands at the foot of the dialog.
    const native = await p.evaluate(() => "popover" in HTMLElement.prototype);
    ok(s.home === "dialog" && s.all[0]?.hit && (s.all[0].bottom > 600 || !native), "it lies in the dialog, is seen, and stands at the foot of the window", s);
    await button(p, "Undo").click(); await wait(400); s = await see(p);
    ok(s.undone === 1 && s.dialogs === 1 && !s.all.length, "Undo comes once, and the dialog stays open", s);
    await button(p, "Move").click(); await wait(300); await button(p, "Dismiss").click(); await wait(400); s = await see(p);
    ok(s.dialogs === 1 && !s.all.length, "Dismiss, and the dialog stays open", s);
    await fire(p, "export", "free"); await wait(400); s = await see(p);
    await p.mouse.move(s.all.at(-1).x + 40, s.all.at(-1).top + 12); await wait(400);
    ok((await see(p)).open, "a pointer opens the pile there too", await see(p));
    await p.keyboard.press("Escape"); await wait(400); s = await see(p);
    ok(!s.open && s.dialogs === 1 && s.all.length === 2, "Escape closes the pile and not the dialog", s);
    await p.keyboard.press("Escape"); await wait(500); s = await see(p);
    ok(!s.dialogs && s.home === "page" && s.all.length === 2 && s.all[1].hit, "Escape again closes the dialog, and the toasts are still there", s);
  },
  async "a press beside the dialog, after Undo"({ page, ok }) {
    const p = await page();
    await set(p, "first"); await wait(300); await fire(p, "boat"); await wait(300); await button(p, "Undo").click(); await wait(300);
    await p.mouse.click(200, 650); await wait(400);
    ok(!(await see(p)).dialogs, "closes it, as before", await see(p));
  },
  async "a dialog that opens under a toast"({ page, ok }) {
    for (const how of ["at once", "later", "in a transition"]) {
      const p = await page();
      await fire(p, "boat"); await wait(300);
      const least = p.evaluate(() => new Promise((done) => {
        let least = 1; const end = performance.now() + 500;
        const look = () => { const toast = document.querySelector("[data-8gn1-toast]"); if (toast) least = Math.min(least, Number(getComputedStyle(toast).opacity)); if (performance.now() < end) requestAnimationFrame(look); else done(least); };
        look();
      }));
      await p.evaluate((how) => (how === "later" ? setTimeout(() => window.set("first", true), 5) : how === "at once" ? window.set("first", true) : window.slowly("first")), how);
      ok((await least) === 1, `${how}: the toast goes in without coming anew`, await least);
      let s = await see(p);
      ok(s.home === "dialog" && s.all[0]?.hit && s.focus === "First", `${how}: the dialog gives the focus to its own field`, s);
      await button(p, "Undo").click(); s = await see(p);
      ok(s.undone === 1, `${how}: and Undo works there`, s);
    }
  },
  async "a dialog in a dialog"({ page, ok }) {
    const p = await page();
    await set(p, "first"); await wait(300); await fire(p, "boat"); await set(p, "second"); await wait(400);
    ok(await p.evaluate(() => !!document.querySelector("[data-second] [data-8gn1-toast]")), "the toast goes into the upper one");
    await button(p, "Undo").click(); await wait(300);
    const s = await see(p);
    ok(s.undone === 1 && s.dialogs === 2, "and its button works there", s);
  },
  async "Save closes its dialog"({ page, ok }) {
    const p = await page();
    await set(p, "first"); await wait(300); await button(p, "Save").click(); await wait(700);
    let s = await see(p);
    ok(s.all.length === 1 && s.all[0].hit && s.home === "page" && !s.dialogs, "and the toast stays", s);
    await button(p, "Undo").click(); s = await see(p);
    ok(s.undone === 1, "and its button works", s);
  },
  async "the keys"({ page, ok, TAB }) {
    const p = await page();
    await p.focus("[data-b=Field]"); await fire(p, "export", "free"); await wait(300); await p.keyboard.press("F8"); await wait(400);
    let s = await see(p);
    ok(s.inRegion && s.open, "F8 brings the focus and opens the pile", s);
    await p.keyboard.press(TAB); await p.keyboard.press("Escape"); await wait(500); s = await see(p);
    ok(s.all.length === 1 && s.inRegion, "Escape closes the toast that has the focus, and the focus stays with the others", s);
    await p.keyboard.press(TAB); await p.keyboard.press("Enter"); await wait(500); s = await see(p);
    ok(!s.all.length && s.focus === "Field", "the last one goes, and the focus is back in the field", s);
    await fire(p, "boat", "free"); await wait(300); await p.keyboard.press("F8"); await p.keyboard.press("Escape"); await wait(300); s = await see(p);
    ok(!s.open && s.all.length === 2 && s.focus === "Field", "Escape on the pile closes it and gives the focus back", s);
  },
  async "the toast after Undo"({ page, ok }) {
    const p = await page();
    await fire(p, "boat"); await wait(400); await button(p, "Undo").click(); await wait(400); await p.mouse.move(100, 100);
    // What is taken out of the page is not left: no pointer leaves it, and Firefox does not say that the focus has gone.
    await fire(p, "free"); await wait(4800);
    const s = await see(p);
    ok(!s.all.length, "its clock runs, and it goes", s);
  },
  async "a finger"({ page, ok }) {
    const p = await page(PHONE);
    await fire(p, "export", "free", "boat"); await wait(500);
    let s = await see(p);
    await p.touchscreen.tap(s.all[2].x + 60, s.all[2].top + 20); await wait(500); s = await see(p);
    ok(s.open && s.all.every((t) => t.hit), "a tap opens the pile", s);
    await wait(4200); s = await see(p);
    ok(s.all.length === 3, "and no clock runs", s.all);
    await p.touchscreen.tap(100, 100); await wait(500); s = await see(p);
    ok(!s.open, "a tap beside closes it", s);
    const at = await button(p, "Undo").boundingBox();
    await p.touchscreen.tap(at.x + at.width / 2, at.y + at.height / 2); await wait(400); s = await see(p);
    ok(s.undone === 1 && s.all.length === 2 && !s.open, "a tap on Undo undoes once, and opens nothing", s);
  },
  async "a swipe"({ page, ok }) {
    const p = await page(PHONE);
    await fire(p, "long"); await wait(400);
    const from = (await see(p)).all[0].x, short = await swipe(p, 40);
    await wait(400);
    let s = await see(p);
    ok(short === 40 && s.all[0]?.x === from, "a short one: the toast follows the finger and comes back", { short, from, s });
    const long = await swipe(p, 80);
    await wait(500); s = await see(p);
    ok(long === 80 && !s.all.length, "a long one sends it away", { long, s });
  },
};

/** Asks one browser everything. Returns the lines to print. */
export async function askToasts(name, browser, address, only) {
  const lines = [];
  let right = 0, asked = 0;
  await Promise.all(Object.entries(QUESTIONS).filter(([q]) => !only || q.includes(only)).map(async ([q, ask]) => {
    const ok = (good, words, facts) => { asked++; if (good) right++; else lines.push(`  WRONG  ${q}: ${words}\n         ${JSON.stringify(facts)}`); };
    const page = async (options = {}) => {
      const p = await (await browser.newContext({ viewport: { width: 1000, height: 700 }, ...options })).newPage();
      p.setDefaultTimeout(4000);
      p.on("pageerror", (e) => ok(false, "the page has an error", String(e).slice(0, 160)));
      await p.goto(`${address}?show=toast&asked`);
      await p.waitForFunction(() => window.fire);
      return p;
    };
    // Safari's Tab passes buttons by; with Option it does not.
    try { await ask({ page, ok, TAB: name === "webkit" ? "Alt+Tab" : "Tab" }); } catch (e) { ok(false, "it stopped", String(e.message).split("\n")[0]); }
  }));
  await browser.close();
  return [`== ${name} ${browser.version()}: ${right} of ${asked} right`, ...lines].join("\n");
}
