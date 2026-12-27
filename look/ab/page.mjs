#!/usr/bin/env node
// One test page, twice: A is today's components laid out as a record page, B is the same page as proposed for 0.2.0.
// B is made here, by restyling the drawn page. No component is changed. Writes look/out/ab-page.pdf.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SCALE, measure } from "../measure.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const ui = join(here, "../../packages/ui");
const req = createRequire(join(ui, "package.json"));
const { chromium } = req("@playwright/test");

/** The proposal, as changes to the drawn page. Each block is one numbered change on the last sheet of the PDF. */
function propose() {
  const css = (e, o) => e && Object.assign(e.style, o);
  const all = (sel, root = document) => [...root.querySelectorAll(sel)];
  const root = document.querySelector("[data-sample-ready] > div");
  const byText = (sel, t) => all(sel).find((e) => e.textContent.trim() === t);
  const face = getComputedStyle(document.body).fontFamily;

  // 1. Room: more space between groups than inside them.
  css(root, { gap: "28px" });

  // 2. Type: three kinds of text carry the page. A title, body, and quiet secondary text.
  const h1 = root.querySelector("h1");
  css(h1, { fontSize: "20px", fontWeight: "600", letterSpacing: "-0.01em", lineHeight: "1.25", fontFamily: face });
  css(h1.nextElementSibling, { fontSize: "13px", marginTop: "2px" });

  // 3. Controls at a comfortable size: 32 pixels tall, 14 pixel text.
  for (const b of all("button").filter((b) => b.getAttribute("role") !== "tab")) css(b, { height: "32px", padding: "0 12px", fontSize: "14px", fontWeight: "500", borderRadius: "6px" });
  for (const i of all("input")) css(i, { height: "34px", padding: "0 10px", fontSize: "14px", borderRadius: "6px" });

  // 4. Tabs with room between them.
  css(document.querySelector('[role="tablist"]'), { gap: "24px" });
  for (const t of all('[role="tab"]')) css(t, { padding: "10px 0", fontSize: "14px" });
  css(document.querySelector('[role="tabpanel"]'), { paddingTop: "16px" });
  css(document.querySelector('[role="tabpanel"] > div'), { marginBottom: "12px" });

  // 5. The table loses its box. Lines between rows only, and its text lines up with the page's left edge.
  const table = root.querySelector("table");
  css(table.parentElement, { border: "0", borderRadius: "0" });
  css(table, { fontSize: "14px" });
  css(table.querySelector("thead"), { background: "transparent" });
  for (const th of all("th", table)) css(th, { fontSize: "13px", fontWeight: "500", color: "var(--muted)", padding: "0 12px 8px", height: "auto" });
  for (const td of all("td", table)) css(td, { padding: "11px 12px" });
  for (const tr of all("tr", table)) { css(tr.firstElementChild, { paddingLeft: "0" }); css(tr.lastElementChild, { paddingRight: "0", fontVariantNumeric: "tabular-nums" }); }
  for (const td of all("tbody td:first-child", table)) css(td, { fontWeight: "500" });

  // 6. States are quieter: a soft ground, no outline.
  for (const bdg of all("tbody td:nth-child(2) > *", table)) {
    const s = getComputedStyle(bdg);
    css(bdg, { border: "0", fontSize: "13px", fontWeight: "500", padding: "2px 8px", borderRadius: "4px", background: /rgba?\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor) ? "var(--surface-3)" : s.backgroundColor });
  }

  // 7. A small control is an icon, not a word. The box it opens has a ground and no border: no box in a box.
  const toggle = all("button").find((b) => /details$/.test(b.textContent.trim()));
  toggle.setAttribute("aria-label", toggle.textContent.trim());
  toggle.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>Details';
  css(toggle, { height: "auto", padding: "0", gap: "6px", color: "var(--foreground-2)", background: "transparent" });
  css(root.querySelector("ul"), { border: "1px solid transparent", background: "var(--surface-2)", borderRadius: "8px", padding: "12px 16px", fontSize: "14px", marginTop: "10px", gap: "6px" });

  // 8. The card is flat, with a clear boundary before its actions, and the main action on the right.
  const card = root.querySelector("form").parentElement;
  css(card, { boxShadow: "none", borderRadius: "8px" });
  const [head] = card.children;
  css(head, { padding: "16px 16px 0", gap: "2px" });
  css(head.children[0], { fontSize: "14px", fontWeight: "600" });
  css(head.children[1], { fontSize: "13px", color: "var(--muted)" });
  const form = card.querySelector("form");
  css(form.children[0], { padding: "16px" });
  css(form.children[0].firstElementChild, { gap: "14px" });
  for (const l of all("label", form)) css(l, { fontSize: "13px", fontWeight: "500" });
  const foot = form.children[1];
  css(foot, { borderTop: "1px solid var(--border)", padding: "12px 16px", justifyContent: "flex-start", flexDirection: "row-reverse", gap: "8px" });

  // 9. In a message, the action sits on the right.
  const toast = root.querySelector("ol li");
  const undo = byText("button", "Undo");
  css(toast, { display: "grid", gridTemplateColumns: "1fr auto", columnGap: "12px", alignItems: "center", paddingTop: "12px", paddingBottom: "12px" });
  css(toast.children[0], { gridColumn: "1", fontSize: "14px" });
  css(toast.children[1], { gridColumn: "1", fontSize: "13px" });
  css(undo, { gridColumn: "2", gridRow: "1 / span 2", marginTop: "0", height: "30px", fontSize: "14px" });
}

const CHANGES = [
  ["Room", "More space between groups than inside them."],
  ["Type", "A larger page title, and three text sizes in all: 20, 14 and 13."],
  ["Size", "Buttons 32 pixels tall, fields 34, text 14. Today: about 23, 28 and 13."],
  ["Tabs", "More room between tabs."],
  ["Table", "No box around it, only lines between rows. Its text lines up with the page's left edge."],
  ["States", "A soft ground, no outline."],
  ["Details", "An icon, not a word, opens the box. The box has a ground and no border."],
  ["Card", "Flat, no shadow. A line before the actions. The main action on the right."],
  ["Message", "Undo sits on the right."],
];

const PORT = 4195;
const viteBin = join(dirname(req.resolve("vite/package.json")), "bin/vite.js");
const server = spawn(process.execPath, [viteBin, "--config", "screenshots/vite.config.ts", "--port", String(PORT), "--strictPort"], { cwd: ui, stdio: "ignore" });
process.on("exit", () => server.kill());
for (let i = 0; ; i++) {
  try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* not up yet */ }
  if (i > 100) throw new Error("the sample server did not start");
  await new Promise((r) => setTimeout(r, 200));
}
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 460, height: 1400 }, deviceScaleFactor: 3, reducedMotion: "reduce" });
mkdirSync(join(here, "../out/ab"), { recursive: true });

async function draw(name, proposed) {
  const page = await context.newPage();
  await page.goto(`http://localhost:${PORT}/?component=zz-ab&sample=page&theme=light`);
  await page.locator("[data-sample-ready]").waitFor();
  await page.evaluate(() => document.fonts.ready);
  if (proposed) await page.evaluate(propose);
  await page.waitForTimeout(200);
  const counts = await page.evaluate(measure, SCALE);
  const r = await page.evaluate(() => { const b = document.querySelector("[data-sample-ready] > div").getBoundingClientRect(); return { x: b.left - 16, y: b.top - 16, width: b.width + 32, height: b.height + 32 }; });
  const png = await page.screenshot({ clip: r });
  writeFileSync(join(here, "../out/ab", `page-${name}.png`), png);
  await page.close();
  return { data: png.toString("base64"), w: Math.round(r.width), h: Math.round(r.height), counts };
}
const a = await draw("A", false);
const b = await draw("B", true);

const row = (label, k, f = (x) => x) => `<tr><td>${label}</td><td>${f(a.counts[k])}</td><td>${f(b.counts[k])}</td></tr>`;
const W = 420, scale = Math.min(1, (W - 28) / Math.max(a.w, b.w));
const sheet = (s, title, sub) => `<section><h2>${title}</h2><p>${sub}</p><div class="frame"><img src="data:image/png;base64,${s.data}" width="${Math.round(s.w * scale)}" height="${Math.round(s.h * scale)}"></div></section>`;
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>8GN1: one page, today and proposed</title><style>
  html, body { margin: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Inter Variable", Inter, "Segoe UI", system-ui, sans-serif; color: #1d1f20; width: ${W}px; }
  section { box-sizing: border-box; padding: 20px 14px 0; break-after: page; }
  h1 { font-size: 25px; margin: 0 0 10px; letter-spacing: -0.01em; }
  h2 { font-size: 21px; margin: 0 0 2px; }
  p { font-size: 15px; line-height: 1.45; color: #55595e; margin: 0 0 12px; }
  .frame { background: #f4f5f5; border: 1px solid #dcdee0; border-radius: 8px; overflow: hidden; }
  img { display: block; }
  ol { padding-left: 22px; margin: 0 0 14px; }
  li { font-size: 15px; line-height: 1.45; color: #55595e; margin-bottom: 9px; }
  li b { color: #1d1f20; }
  table { border-collapse: collapse; width: 100%; font-size: 14px; margin-bottom: 14px; }
  td, th { text-align: left; padding: 7px 6px; border-bottom: 1px solid #e3e5e6; }
  th { font-size: 12px; color: #55595e; font-weight: 600; }
  td:nth-child(n+2), th:nth-child(n+2) { text-align: right; font-variant-numeric: tabular-nums; }
</style>
<section>
  <h1>One page, twice</h1>
  <p>The same record page, built from real 8GN1 components: a title, tabs, a filter, a table, a box that opens, a form in a card, and a message.</p>
  <p><b style="color:#1d1f20">A</b> is the components as they are today.<br><b style="color:#1d1f20">B</b> is what I propose for 0.2.0.</p>
  <p>Flip between the two sheets. Then tell me how each feels, and anything in B you would keep, drop or change. The last sheet lists what B changes, numbered, so you can answer by number.</p>
  <p>B is a sketch made by restyling the page. Nothing in the package has changed.</p>
</section>
${sheet(a, "A: today", "The components as they ship in 0.1.1.")}
${sheet(b, "B: proposed", "The same page, with nine changes.")}
<section>
  <h2>What B changes</h2>
  <p>Answer by number: keep, drop, or change.</p>
  <ol>${CHANGES.map(([t, d]) => `<li><b>${t}.</b> ${d}</li>`).join("")}</ol>
  <h2 style="margin-top:18px">What the counts say</h2>
  <p>The same measures as the harness, on both pages.</p>
  <table><tr><th></th><th>A</th><th>B</th></tr>
    ${row("Kinds of text", "textKinds")}
    ${row("Text sizes", "textSizes", (x) => x.length)}
    ${row("Corner sizes", "corners", (x) => x.length)}
    ${row("Colours", "colours")}
    ${row("Boxes", "boxes")}
    ${row("Boxes inside boxes", "nestedBoxes")}
    ${row("Different left edges", "leftEdges")}
    <tr><td>Height of the page</td><td>${a.h - 32}</td><td>${b.h - 32}</td></tr>
  </table>
  <p>Fewer is calmer. B has fewer kinds of text, corners and boxes. It does not have fewer colours or fewer left edges, and it is taller: that is the cost of the room it gives.</p>
</section>
</html>`;
const out = await browser.newPage();
await out.setContent(html);
await out.pdf({ path: join(here, "../out/ab-page.pdf"), width: `${W}px`, height: `${Math.max(Math.round(Math.max(a.h, b.h) * scale) + 110, 1080)}px`, printBackground: true });
await browser.close();
server.kill();
console.log(`A ${a.w}x${a.h}  B ${b.w}x${b.h}`); console.log(JSON.stringify(b.counts.textKindList));
for (const k of ["textKinds", "colours", "boxes", "nestedBoxes", "leftEdges"]) console.log(k, a.counts[k], b.counts[k]);
console.log("text sizes", a.counts.textSizes, b.counts.textSizes, "corners", a.counts.corners, b.counts.corners);
process.exit(0);
