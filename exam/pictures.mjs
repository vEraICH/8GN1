// Serves a built page, opens it, goes through steps and takes the pictures. Used by exam/mark.mjs and
// exam/compare.mjs.
//
// A step ends in one of three ways: "done"; "not tried", when there was nothing to press, or it was switched
// off, which can be a fair answer; or "failed". "Not tried" says nothing about whether that part works.
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, sep } from "node:path";

/** Below this share of class names with a style rule, the page is reported as unstyled. */
const STYLED_SHARE = 0.6;
/** How long a step waits for what it presses, and how long the page has to settle after it. */
const PATIENCE = 3000;
const SETTLE = 500;
/** What is open over a page. */
const OVER = '[role="dialog"], [role="alertdialog"], dialog[open], [aria-modal="true"], [role="menu"], [role="listbox"]';

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".woff2": "font/woff2", ".png": "image/png" };

/** A server for one built folder, on a port of this computer only. */
export function serve(root, folder) {
  const server = createServer((request, response) => {
    let asked;
    try {
      asked = decodeURIComponent(new URL(request.url, "http://x").pathname);
    } catch {
      response.writeHead(400);
      return response.end();
    }
    // An app is served from a folder, and only what is in it: an address of a file that starts at the root fails.
    if (folder && !asked.startsWith(folder)) {
      response.writeHead(asked === "/favicon.ico" ? 204 : 404);
      return response.end();
    }
    const path = join(root, folder ? asked.slice(folder.length) : asked);
    // Not a file beside the folder, however the way to it is written: the app is an agent's code.
    // A link is followed first, so that one in the folder cannot lead out of it.
    const inside = existsSync(path) && realpathSync(path).startsWith(realpathSync(root) + sep);
    const file = inside && statSync(path).isFile() ? path : join(root, "index.html");
    response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    response.end(readFileSync(file));
  });
  return new Promise((done) => server.listen(0, "127.0.0.1", () => done(server)));
}

/** What the page looks like to a script: is there anything on it, and did the styles arrive? */
const measure = () => {
  let css = "";
  for (const sheet of document.styleSheets) {
    try {
      for (const rule of sheet.cssRules) css += rule.cssText;
    } catch {
      // A sheet from another origin cannot be read.
    }
  }
  const classes = new Set();
  for (const element of document.querySelectorAll("[class]")) for (const name of element.classList) classes.add(name);
  let withRule = 0;
  for (const name of classes) if (css.includes(`.${CSS.escape(name)}`)) withRule++;
  // The window takes its overflow from <html>, or from <body> when <html> says nothing. A window that is told to
  // hide what is too wide does not scroll. What it cuts off is in the pictures, for the judge.
  const [html, body] = [document.documentElement, document.body].map((element) => getComputedStyle(element).overflowX);
  const held = /hidden|clip/.test(html === "visible" ? body : html);
  return {
    textLength: document.body.innerText.trim().length,
    elements: document.querySelectorAll("body *").length,
    classes: classes.size,
    classesWithRule: withRule,
    overflowsSideways: !held && document.documentElement.scrollWidth > window.innerWidth + 1,
  };
};

const firstLine = (error) => String(error).split("\n")[0].slice(0, 200);

/**
 * A real checkbox or radio is often hidden under a drawn one, or under its label's touch area. A person presses
 * the label. It counts only for something that is chosen or not, and only if the press reached it: it changed,
 * or it is a radio that was chosen already. A button that cannot be pressed stays failed.
 */
async function pressLabel(one, patience) {
  const read = () =>
    one.evaluate((element) => {
      if (!element.matches('input[type="checkbox"], input[type="radio"], [role="checkbox"], [role="radio"], [role="switch"]')) return null;
      const chosen = String(element.checked ?? element.getAttribute("aria-checked"));
      return { chosen, stays: chosen === "true" && element.matches('[type="radio"], [role="radio"]'), label: Boolean(element.labels?.length) };
    });
  try {
    const before = await read();
    if (!before?.label) return false;
    const label = (await one.evaluateHandle((element) => element.labels[0])).asElement();
    await label.click({ timeout: patience });
    return before.stays || (await read()).chosen !== before.chosen;
  } catch {
    return false;
  }
}

/** One step. `before` is how the step before it ended: a key is not pressed to close what never opened. */
async function doStep(page, step, before, patience, count) {
  if (step.wait) {
    await page.waitForTimeout(step.wait);
    return { outcome: "done" };
  }
  if (step.press) {
    if (before && before !== "done") return { outcome: "not tried", why: "the step before it was not done" };
    try {
      await page.keyboard.press(step.press);
      return { outcome: "done" };
    } catch (error) {
      return { outcome: "failed", why: firstLine(error) };
    }
  }
  const target = step.click ?? step.hover ?? step.fill;
  const roles = [target.role].flat();
  const scope = target.within ? page.getByRole(target.within).last() : page;
  const found = roles.map((role) => scope.getByRole(role, { name: new RegExp(target.name, "i") })).reduce((all, next) => all.or(next));
  const one = target.last ? found.last() : found.first();
  try {
    await one.waitFor({ state: "visible", timeout: patience });
  } catch {
    const where = target.within ? ` in a ${target.within}` : "";
    return { outcome: "not tried", why: `nothing to press: no ${roles.join(" or ")} named /${target.name}/${where}` };
  }
  const places = count ? await found.filter({ visible: true }).count() : 1;
  const more = places > 1 && !target.last ? { places } : {};
  try {
    if (step.fill) await one.fill(step.text, { timeout: patience });
    else await (step.hover ? one.hover({ timeout: patience }) : one.click({ timeout: patience }));
    return { outcome: "done", ...more };
  } catch (error) {
    if (await one.isDisabled({ timeout: patience }).catch(() => false)) return { outcome: "not tried", why: "it is switched off" };
    if (step.click && (await pressLabel(one, patience))) return { outcome: "done", ...more };
    return { outcome: "failed", why: firstLine(error) };
  }
}

/**
 * One width. The desktop takes a picture after every step. A phone goes through the same steps and takes one
 * after a wait, after a step that opens something and after one that failed, because the rest is in its first picture.
 */
export async function look(browser, url, { name, viewport, steps, into, patience = PATIENCE, settle = SETTLE, today, wait = 400, scale, before, ready, picture, last }) {
  // With `today`, for an app: the clock stands there, nothing moves, and nothing outside the page is loaded.
  const page = await browser.newPage({ viewport, ...(scale ? { deviceScaleFactor: scale } : {}), ...(today ? { timezoneId: "UTC", locale: "en-GB", reducedMotion: "reduce" } : {}) });
  const outside = [];
  if (today) {
    await page.clock.setFixedTime(new Date(`${today}T12:00:00Z`));
    const own = new URL(url).origin;
    await page.route((to) => /^https?:$/.test(to.protocol) && to.origin !== own, (route) => {
      outside.push(route.request().url().slice(0, 200));
      return route.abort();
    });
  }
  await before?.(page);
  const consoleErrors = [];
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text().slice(0, 300)));
  page.on("pageerror", (error) => consoleErrors.push(String(error).slice(0, 300)));
  const pictures = [];
  // With `picture`, a JPEG no taller than `tallest`. With something open over the page it is the window that
  // is taken: a picture of the whole page would put a pop-up in the middle of a tall empty one.
  let cut = false;
  const shot = async (label) => {
    const file = `${name}-${pictures.length}-${label}.${picture ? "jpg" : "png"}`;
    let how = { fullPage: true };
    let grown = false;
    if (picture) {
      // Only what floats: a list or a side panel that is part of the page is not over it.
      const over = await page.evaluate((open) => {
        const floats = (e) => Boolean(e) && (getComputedStyle(e).position === "fixed" || floats(e.parentElement));
        return [...document.querySelectorAll(open)].some((e) => e.checkVisibility({ visibilityProperty: true }) && floats(e));
      }, OVER);
      if (!over) {
        // From the top, because a step may have scrolled, and a bar that stays would be drawn in the middle. An app
        // that scrolls inside its own frame is as tall as its window: the window grows with what the frame holds, so
        // that two builds show the same part of a screen, whichever way each of them scrolls.
        const inside = await page.evaluate(() => {
          scrollTo(0, 0);
          const frames = [...document.querySelectorAll("body *")].filter((e) => e.clientHeight >= innerHeight / 2 && e.clientWidth >= innerWidth / 2 && e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY));
          for (const frame of frames) frame.scrollTop = 0;
          return Math.max(0, ...frames.map((e) => e.scrollHeight - e.clientHeight));
        });
        const tall = Math.max(viewport.height + inside, await page.evaluate(() => document.documentElement.scrollHeight));
        cut = tall > picture.tallest;
        if (inside) {
          grown = true;
          await page.setViewportSize({ width: viewport.width, height: Math.min(tall, picture.tallest) });
          await page.waitForTimeout(100);
        }
        how = { fullPage: true, clip: { x: 0, y: 0, width: viewport.width, height: Math.min(tall, picture.tallest) } };
      } else {
        cut = false;
        how = {};
      }
      how = { type: "jpeg", quality: picture.quality, ...how };
    }
    await page.screenshot({ path: join(into, file), ...how });
    if (grown) await page.setViewportSize(viewport);
    pictures.push(file);
    return file;
  };
  await page.goto(url, { waitUntil: ready ? "load" : "networkidle" });
  await (ready ? ready(page) : page.waitForTimeout(wait));
  const measured = await page.evaluate(measure);
  const text = today ? (await page.evaluate(() => document.body.innerText)).trim().slice(0, 600) : undefined;
  // Where the whole page was first wider than the window. The numbers may come late, so it is looked at again after each step.
  let sidewaysAt = measured.overflowsSideways ? "at the start" : "";
  // With `picture`, only the last state is taken: a window that grows for a picture must not come between two steps.
  if (!picture || !steps.length) await shot("start");
  const done = [];
  for (const [i, step] of steps.entries()) {
    const ended = await doStep(page, step, done.at(-1)?.outcome, patience, Boolean(ready));
    if (!step.wait) await (ready ? ready(page) : page.waitForTimeout(settle));
    if (!sidewaysAt && (await page.evaluate(measure)).overflowsSideways) sidewaysAt = `after "${step.name}"`;
    const wanted = picture ? i === steps.length - 1 : name !== "phone" || ended.outcome === "failed" || (ended.outcome !== "not tried" && (step.wait || step.opens));
    done.push({ name: step.name, ...ended, ...(wanted ? { picture: await shot(`step${i + 1}`) } : {}) });
  }
  const seen = await last?.(page);
  await page.close();
  const share = measured.classes ? measured.classesWithRule / measured.classes : 0;
  return { ...measured, overflowsSideways: Boolean(sidewaysAt), sidewaysAt, styledShare: Number(share.toFixed(2)), styled: share >= STYLED_SHARE, consoleErrors, steps: done, pictures, ...(today ? { text, outside } : {}), ...(picture ? { cut } : {}), ...(last ? { seen } : {}) };
}

/** "2 done, 1 not tried", for a list of steps. */
export function counted(steps) {
  return ["done", "not tried", "failed"].map((outcome) => [steps.filter((s) => s.outcome === outcome).length, outcome]).filter(([n]) => n).map(([n, outcome]) => `${n} ${outcome}`).join(", ") || "no steps";
}

/** A line for each step that was not done, and one for errors in the browser, at either width. */
export function stepNotes(marks) {
  return ["desktop", "phone"].flatMap((width) => {
    const { steps = [], consoleErrors = [] } = marks?.page?.[width] ?? {};
    return [
      ...steps.filter((s) => s.outcome && s.outcome !== "done").map((s) => `${s.outcome === "failed" ? "FAILED" : "NOT TRIED"} on ${width}: "${s.name}", ${s.why}`),
      ...(consoleErrors.length ? [`ERRORS IN THE BROWSER on ${width}: ${consoleErrors.length}, the first is ${consoleErrors[0].split("\n")[0]}`] : []),
    ];
  });
}
