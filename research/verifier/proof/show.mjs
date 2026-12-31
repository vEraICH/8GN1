// Step 2 of the proof: each page shows its fault before the repair and not after, without the verifier.
//   node research/verifier/proof/show.mjs <trees> <pictures> [fault id ...]
// <trees> holds a checkout of each commit of old-faults.json, in a folder named by its first seven letters,
// with its packages installed. A picture of each page on each side is written to <pictures>, and one number.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const [trees, pictures, ...only] = process.argv.slice(2);
const { chromium } = createRequire(resolve(here, "../../../packages/ui/package.json"))("@playwright/test");
const { faults } = JSON.parse(readFileSync(join(here, "old-faults.json"), "utf8"));
const CAMERAS = { desk: { width: 1280, height: 800 }, low: { width: 844, height: 390 } };
mkdirSync(pictures, { recursive: true });

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
let port = 4310;
async function serve(commit, tries = 5) {
  const at = ++port;
  const server = spawn(join(here, "serve.sh"), [join(trees, commit.slice(0, 7)), String(at)], { stdio: "ignore", detached: true });
  const url = `http://localhost:${at}`;
  for (let i = 0; i < 100; i++) {
    // A server of ours that has ended means that the port is taken.
    if (server.exitCode !== null) break;
    await wait(600);
    if (server.exitCode === null && (await fetch(url).then((r) => r.ok, () => false))) return { url, stop: () => server.exitCode === null && process.kill(-server.pid) };
  }
  if (tries > 1) return serve(commit, tries - 1);
  throw new Error(`No server for ${commit}`);
}

const button = (page, name) => page.getByRole("button", { name, exact: true });

/** For each fault: what a person does, and the one number. */
const measures = {
  async "540-popover-corner"(page) {
    const place = page.locator("button:visible", { hasText: /^Notifications$/ });
    if (!(await place.count())) await button(page, "More").click();
    else if (!(await page.evaluate(() => [...document.querySelectorAll("button")].some((b) => b.textContent === "Notifications" && getComputedStyle(b).visibility === "visible")))) await button(page, "More").click();
    await page.locator("button:visible", { hasText: /^Notifications$/ }).last().click();
    await wait(500);
    const panel = await page.getByRole("dialog", { name: "Notifications" }).boundingBox();
    return { "popover left": Math.round(panel.x), "popover top": Math.round(panel.y) };
  },
  async "540-late-picture"(page) {
    await wait(1500);
    return page.evaluate(() => {
      const nav = document.querySelector("nav");
      const account = [...nav.querySelectorAll("a")].find((a) => a.textContent.includes("Mara Lindholm")).getBoundingClientRect();
      const under = [...nav.querySelectorAll("a")].filter((a) => !a.textContent.includes("Mara") && !a.textContent.includes("Harbour") && getComputedStyle(a).visibility === "visible" && a.getBoundingClientRect().right > account.left + 1);
      return { "places under the account": under.length, "More drawn": [...nav.querySelectorAll("button")].some((b) => b.textContent.trim() === "More" && b.getClientRects().length > 0) };
    });
  },
  async "540-group-button"(page) {
    const seen = () => page.locator("button:visible", { hasText: "New team" }).count();
    const row = await seen();
    let more = 0;
    if (await button(page, "More").count()) {
      await button(page, "More").click();
      await wait(400);
      more = (await seen()) - row;
    }
    return { "the app's button in the row": row, "and in More": more };
  },
  async "544-tick-gap"(page) {
    await button(page, "Sort by").click();
    await wait(400);
    return page.evaluate(() => {
      const start = (words) => {
        const item = [...document.querySelectorAll('[role="menuitem"]')].find((i) => i.textContent.startsWith(words));
        const walk = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walk.nextNode()) && node.textContent !== words);
        const range = document.createRange();
        range.selectNodeContents(node);
        return Math.round((range.getBoundingClientRect().left - item.getBoundingClientRect().left - parseFloat(getComputedStyle(item).paddingLeft)) * 10) / 10;
      };
      return { "words without the tick start at (px in the item)": start("Vessel name"), "words after the drawn tick start at": start("Arrival time") };
    });
  },
  async "544-number-detail"(page) {
    await button(page, "Manifest").click();
    await wait(400);
    return page.evaluate(() => {
      const item = document.querySelector('[role="menuitem"]');
      const walk = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
      const left = (test) => {
        walk.currentNode = item;
        let node;
        while ((node = walk.nextNode()) && !test(node.textContent));
        const range = document.createRange();
        range.selectNodeContents(node);
        return range.getBoundingClientRect().left;
      };
      return { "detail starts, px right of the words": Math.round((left((t) => t.startsWith("Added")) - left((t) => t === "3")) * 10) / 10 };
    });
  },
  async "550-table-letters"(page) {
    await button(page, "Departures").click();
    await wait(500);
    return page.evaluate(() => {
      // A word is broken when its letters lie on more than one line.
      let broken = 0;
      for (const cell of document.querySelectorAll("td, th")) {
        const range = document.createRange();
        range.selectNodeContents(cell);
        if (new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1) broken++;
      }
      return { "words broken over lines": broken, "table height": Math.round(document.querySelector("table").getBoundingClientRect().height) };
    });
  },
  async "550-list-jumps"(page) {
    await button(page, "Waiting vessels").click();
    await wait(500);
    const list = page.locator("ul");
    await list.hover();
    await page.mouse.wheel(0, 300);
    await wait(300);
    const before = await list.evaluate((el) => el.scrollTop);
    await page.evaluate(() => window.scrollBy(0, 40));
    await wait(500);
    return { "list scrolled to": before, "after one step of the page": await list.evaluate((el) => el.scrollTop) };
  },
  async "562-flips"(page) {
    // Pressed from inside the page: where the fault is there, the page never comes to rest, and Playwright's own press
    // waits for that.
    await button(page, "Today's calls").evaluate((el) => setTimeout(() => el.click()));
    await wait(1000);
    return page.evaluate(async () => {
      let changes = 0;
      const watch = new MutationObserver((all) => (changes += all.length));
      watch.observe(document.querySelector("dialog"), { subtree: true, attributes: true });
      await new Promise((done) => setTimeout(done, 2000));
      watch.disconnect();
      return { "changes in 2 seconds": changes, "table height": document.querySelector("dialog table").offsetHeight, "body content height": document.querySelector("[data-8gn1-dialog-body]").scrollHeight };
    });
  },
  async "562-table-flat"(page) {
    await button(page, "Today's calls").click();
    await wait(1000);
    return page.locator("dialog table").evaluate((t) => ({ "height of the table's frame inside its border": t.parentElement.clientHeight, "description lines": Math.round(document.querySelector("dialog p").getBoundingClientRect().height / parseFloat(getComputedStyle(document.querySelector("dialog p")).lineHeight)) }));
  },
  async "562-hidden-step"(page) {
    await button(page, "Book a berth").click();
    await wait(500);
    return { "fields of the hidden step that are seen": await page.locator("#payer:visible, #reference:visible").count() };
  },
  async "562-popover-moves"(page) {
    await button(page, "Rename the berth").click();
    await wait(600);
    const box = () => page.locator("dialog").evaluate((d) => ({ top: d.getBoundingClientRect().top, height: d.getBoundingClientRect().height }));
    const one = await box();
    await button(page, "Naming rules").click();
    await wait(600);
    const two = await box();
    return { "the dialog's top moved by": Math.round((two.top - one.top) * 10) / 10, "its height grew by": Math.round((two.height - one.height) * 10) / 10 };
  },
  async "563-tooltip-covers"(page) {
    await wait(500);
    // The press the page's mark asks for: the middle of the marked element.
    await page.locator("[data-sample-trigger]").click();
    await wait(400);
    const first = await covered(page);
    // And each slice by the keyboard.
    const all = [];
    await page.keyboard.press("Home");
    for (let i = 0; i < 4; i++) {
      await wait(250);
      all.push(await covered(page));
      await page.keyboard.press("ArrowRight");
    }
    await page.locator("[data-sample-trigger]").click();
    await wait(300);
    return { "percent of its slice under the tooltip, at the marked press": first, "for each slice by keyboard": all.join(" ") };
  },
  async "563-chart-apart"(page) {
    await wait(800);
    return page.evaluate(() => {
      const figure = document.querySelector("figure");
      const title = figure.querySelector("figcaption span").getBoundingClientRect();
      const circle = figure.querySelector('[role="application"] svg').getBoundingClientRect();
      return { "from the shorter chart's title to its drawing, px": Math.round(circle.top - title.bottom) };
    });
  },
};

/** How much of the chosen slice lies under the tooltip, in percent of the points of the slice. */
function covered(page) {
  return page.evaluate(() => {
    const slice = document.querySelector("path[data-now], [data-now]");
    const panel = [...document.querySelectorAll('[role="application"] [aria-hidden] > *')].find((el) => el.style.transform.startsWith("translate"));
    if (!slice || !panel) return "none open";
    const box = slice.getBBox();
    const to = slice.getScreenCTM();
    const over = panel.getBoundingClientRect();
    let inside = 0;
    let under = 0;
    for (let x = box.x; x <= box.x + box.width; x += 2)
      for (let y = box.y; y <= box.y + box.height; y += 2) {
        if (!slice.isPointInFill(new DOMPoint(x, y))) continue;
        inside++;
        const at = new DOMPoint(x, y).matrixTransform(to);
        if (at.x >= over.left && at.x <= over.right && at.y >= over.top && at.y <= over.bottom) under++;
      }
    return Math.round((100 * under) / inside);
  });
}

const browser = await chromium.launch();
for (const fault of faults) {
  if (only.length && !only.includes(fault.id)) continue;
  for (const side of ["before", "after"]) {
    const server = await serve(fault[side]);
    const page = await browser.newPage({ viewport: CAMERAS[fault.camera] });
    const said = [];
    page.on("console", (m) => m.type() === "error" && said.push(m.text().slice(0, 200)));
    page.on("pageerror", (e) => said.push(e.message.slice(0, 200)));
    try {
      await page.goto(`${server.url}/?page=${fault.id}`, { waitUntil: "networkidle" });
      await page.locator("#root > *").first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      const number = await measures[fault.id](page);
      await page.screenshot({ path: join(pictures, `${fault.id}-${side}.jpg`), type: "jpeg", quality: 55 });
      console.log(`${fault.id}\t${side}\t${JSON.stringify(number)}`);
    } catch (error) {
      console.log(`${fault.id}\t${side}\tFAILED ${error.message.split("\n")[0]}`);
    }
    if (said.length) console.log(`  console: ${said.slice(0, 3).join(" | ")}`);
    await page.close();
    server.stop();
  }
}
await browser.close();
