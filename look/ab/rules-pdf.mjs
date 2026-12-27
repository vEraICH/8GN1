#!/usr/bin/env node
// Puts the pictures from rules.mjs into one PDF sized for a phone. Desk pictures get wide pages to zoom into.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const req = createRequire(join(here, "../../packages/ui/package.json"));
const { chromium } = req("@playwright/test");
const dir = join(here, "../out/rules");
const S = JSON.parse(readFileSync(join(dir, "sheets.json"), "utf8"));
const img = (n, w) => `<img src="data:image/png;base64,${readFileSync(join(dir, n + ".png")).toString("base64")}" width="${w ?? S[n].width}">`;
const pages = [];
const page = (w, body) => pages.push({ w, body });
const head = (tag, title, sub) => `<div class="tag">${tag}</div><h2>${title}</h2><p>${sub}</p>`;
const c = (n) => S[n].counts;
const A = c("phone-A"), B = c("phone-B"), B1 = c("phone-B1"), B2 = c("phone-B2");

page(430, `<div class="pad"><div class="tag">8GN1 · 0.2.0 · test page</div><h1>One screen, today and with the rules</h1>
<p>A work screen built from the real components: a page title, tabs, a filter, a table, a form in a card with the editor, and a message. Then a dialog.</p>
<p><b>A</b> is the components as they are in 0.1.1.<br><b>B</b> is the same screen with the eight rules that are in 0.2.0.</p>
<p><b>How B was made.</b> I restyled what the browser drew. No component was changed, so B shows the direction, not finished work. Details will move when the rules are built into the components.</p>
<h3>You have two choices to make</h3>
<ol><li><b>Compact:</b> spacing only (B1, sheet 4) or text too (B2, sheet 5).</li><li><b>Dialog:</b> a border only or a shadow only (sheets 8 and 9).</li></ol>
<h3>Sheets</h3>
<ol class="toc"><li>This page</li><li>Phone, A: today</li><li>Phone, B: comfortable</li><li>Phone, B1: compact, spacing only</li><li>Phone, B2: compact, text too</li><li>Desk, A: today (wide, zoom in)</li><li>Desk, B: comfortable (wide, zoom in)</li><li>Dialog, light</li><li>Dialog, dark</li><li>Touch areas on a phone</li><li>What changed, the counts, what is missing</li></ol></div>`);
page(430, `<div class="pad">${head("Sheet 2 · phone", "A: today", "The components as they ship in 0.1.1. Shown at true size.")}</div>${img("phone-A")}`);
page(430, `<div class="pad">${head("Sheet 3 · phone", "B: comfortable", "The new default. Controls are 37.5 pixels tall, text is one step larger, and there is a third more room.")}</div>${img("phone-B")}`);
page(430, `<div class="pad">${head("Sheet 4 · phone", "B1: compact, spacing only", "Today's spacing, controls 30 pixels tall. Text stays the same size as comfortable.")}</div>${img("phone-B1")}`);
page(430, `<div class="pad">${head("Sheet 5 · phone", "B2: compact, text too", "Today's spacing, controls 30 pixels tall. Text goes back to today's size.")}</div>${img("phone-B2")}`);
page(964, `<div class="pad wide">${head("Sheet 6 · desk", "A: today", "Wide page: turn the phone or zoom in.")}</div>${img("desk-A")}`);
page(964, `<div class="pad wide">${head("Sheet 7 · desk", "B: comfortable", "The same screen with the rules.")}</div>${img("desk-B")}`);
for (const [n, theme] of [[8, "light"], [9, "dark"]])
  page(430, `<div class="pad">${head(`Sheet ${n} · dialog`, `Dialog, ${theme}`, "Top: today, with a border and a shadow. Middle: border only. Bottom: shadow only.")}</div>
  <div class="cap">Today</div>${img(`dialog-A-${theme}`)}<div class="cap">Border only</div>${img(`dialog-border-${theme}`)}<div class="cap">Shadow only</div>${img(`dialog-shadow-${theme}`)}`);
const t = S["touch-B1"].touch;
page(430, `<div class="pad">${head("Sheet 10 · phone", "Touch areas, compact", `Each tinted box is the 44 pixels a finger needs. Green stands alone. Red overlaps a neighbour: ${t.overlaps} of ${t.controls} controls.`)}
<p>Every red box is in the editor: its three tabs and its tools. Buttons, fields and page tabs are fine. I did not resize the editor's tools in B, so this is today's editor with fewer tools.</p></div>${img("touch-B1")}`);
const row = (l, f) => `<tr><td>${l}</td><td>${f(A, "phone-A")}</td><td>${f(B, "phone-B")}</td><td>${f(B1, "phone-B1")}</td><td>${f(B2, "phone-B2")}</td></tr>`;
page(430, `<div class="pad">${head("Sheet 11", "What B changes", "By rule number.")}
<ol class="rules">
<li value="1"><b>Corners.</b> Two sizes on this screen, 3.75 and 7.5, and 11.25 on the dialog. Today: 4, 6, 8, and 14 on the dialog.</li>
<li value="2"><b>Type.</b> Every size is a step of the ladder. The page title takes the heading step. The dialog title uses the body typeface.</li>
<li value="3"><b>Density.</b> Comfortable, and compact two ways.</li>
<li value="4"><b>Boundary.</b> Card, message and the Edit button lose their shadow and keep their border.</li>
<li value="5"><b>Text roles.</b> Greys reduced to default and subtle. Strong is one weight. Table headings are subtle.</li>
<li value="7"><b>Sizes.</b> Buttons and fields that sit together are the same height.</li>
<li value="8"><b>Editor.</b> Heading, quote, code block and table moved behind Insert. It fits a phone without a "more" button.</li>
<li value="10"><b>Phone.</b> Every sheet but 6 and 7 is at phone width.</li>
</ol>
<h3>The counts, on the phone screen</h3>
<table><tr><th></th><th>A</th><th>B</th><th>B1</th><th>B2</th></tr>
${row("Kinds of text", (x) => x.textKinds)}${row("Text sizes", (x) => x.textSizes.length)}${row("Corner sizes", (x) => x.corners.length)}${row("Colours", (x) => x.colours)}${row("Height of the screen", (x, n) => S[n].height - 32)}
</table>
<p>Fewer is calmer. Kinds of text fall a little, corners fall, colours do not change. Comfortable is ${Math.round(((S["phone-B"].height - 32) / (S["phone-A"].height - 32) - 1) * 100)}% taller than today: that is the cost of the room.</p>
<h3>What I noticed</h3>
<ul><li>In comfortable and in B1, long task names wrap in the table at phone width. In B2 they do not.</li><li>In dark, the dialog with a shadow only almost loses its edge.</li><li>Control labels keep a medium weight. I count that as part of a control, not a fourth text role. Say so if you disagree.</li><li>Today's editor has 9 tools and 3 tabs, with words. My earlier sketch drew 16 icon buttons, which was wrong.</li></ul>
<h3>Not in this page</h3>
<ul><li>The Insert menu open, the settings screen and the modal's Close icon (rule 8).</li><li>The corner dial at sharp and soft (rule 1).</li><li>The optional small capital label (rule 5).</li><li>A phone layout for the table (moved to 0.3.0 with rule 6).</li><li>Hover, focus and motion. Dark is shown for the dialog only.</li></ul></div>`);

const css = `html,body{margin:0}body{font-family:-apple-system,BlinkMacSystemFont,"Inter Variable",Inter,"Segoe UI",system-ui,sans-serif;color:#1d1f20}
section{break-after:page;overflow:hidden}.pad{padding:22px 20px 12px;width:390px}.pad.wide{width:900px}
h1{font-size:28px;line-height:1.15;margin:4px 0 12px;letter-spacing:-.02em}h2{font-size:22px;margin:2px 0 4px}h3{font-size:16px;margin:18px 0 6px}
p,li{font-size:15px;line-height:1.45;color:#4e5355;margin:0 0 10px}li{margin-bottom:6px}ol,ul{padding-left:22px;margin:0 0 8px}b{color:#1d1f20}
.tag{font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#6d4aff}.cap{font-size:13px;font-weight:600;padding:10px 20px 6px}
img{display:block}.toc li{margin-bottom:2px}table{border-collapse:collapse;width:100%;font-size:14px;margin-bottom:10px}td,th{text-align:right;padding:6px 4px;border-bottom:1px solid #e3e5e6}td:first-child,th:first-child{text-align:left}th{font-size:12px;color:#676c6f}`;
const browser = await chromium.launch();
const p = await browser.newPage();
const { PDFDocument } = await (async () => { try { return req("pdf-lib"); } catch { return {}; } })();
const files = [];
for (const [i, pg] of pages.entries()) {
  await p.setViewportSize({ width: pg.w, height: 800 });
  await p.setContent(`<!doctype html><meta charset="utf-8"><style>${css}</style><section>${pg.body}</section>`);
  const h = await p.evaluate(() => Math.ceil(document.querySelector("section").getBoundingClientRect().height) + 16);
  const f = join(dir, `sheet-${String(i + 1).padStart(2, "0")}.pdf`);
  await p.pdf({ path: f, width: pg.w + "px", height: h + "px", printBackground: true, pageRanges: "1" });
  files.push(f);
}
await browser.close();
console.log(files.length, "sheets");
