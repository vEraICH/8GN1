#!/usr/bin/env node
// Builds the A/B look test as a PDF for a phone: one pair per page, one stacked above the other, order shuffled.
// The variants are made here, by changing the drawn page; no component is changed.
// Writes look/out/ab.pdf (for the owner) and look/out/ab-key.json (which side is which; not for the owner).
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const ui = join(here, "../../packages/ui");
const req = createRequire(join(ui, "package.json"));
const { chromium } = req("@playwright/test");

// Each variant runs inside the page.
const V = {
  titleFace: () => { for (const h of document.querySelectorAll('[role="dialog"] h2, [role="alertdialog"] h2')) h.style.fontFamily = getComputedStyle(document.body).fontFamily; },
  dialogBoundary: () => {
    const f = document.querySelector('[role="dialog"] .justify-end');
    const pad = parseFloat(getComputedStyle(f.closest('[role="dialog"]')).paddingLeft);
    Object.assign(f.style, { borderTop: "1px solid var(--border)", marginLeft: `-${pad}px`, marginRight: `-${pad}px`, paddingLeft: `${pad}px`, paddingRight: `${pad}px`, paddingTop: "12px", marginTop: "16px" });
  },
  cardBoundary: () => { const f = document.querySelector('button[type="submit"]').parentElement; Object.assign(f.style, { borderTop: "1px solid var(--border)", paddingTop: "12px", marginTop: "14px" }); },
  closeIcon: () => {
    const b = [...document.querySelectorAll("button")].find((x) => x.textContent.trim() === "Close");
    b.setAttribute("aria-label", "Close");
    b.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    Object.assign(b.style, { width: b.offsetHeight + "px", padding: "0", justifyContent: "center" });
  },
  collapseIcon: () => {
    const b = [...document.querySelectorAll("button")].find((x) => /^(Hide|Show) details$/.test(x.textContent.trim()));
    b.setAttribute("aria-label", b.textContent.trim());
    b.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:6px"><path d="M6 15l6-6 6 6"/></svg>Details';
  },
  undoRight: () => {
    const t = document.querySelector("[data-swipe-direction]");
    const a = [...t.querySelectorAll("button")].find((x) => x.textContent.trim() === "Undo");
    Object.assign(t.style, { display: "grid", gridTemplateColumns: "auto 1fr auto", alignItems: "center", columnGap: "10px" });
    const kids = [...t.children].filter((c) => c !== a && !c.contains(a));
    kids.forEach((c, i) => { if (i === 0 && c.offsetWidth < 20) { c.style.gridColumn = "1"; c.style.gridRow = "1 / span 2"; c.style.alignSelf = "center"; c.style.marginTop = "0"; } else c.style.gridColumn = "2"; });
    const holder = [...t.children].find((c) => c === a || c.contains(a));
    Object.assign(holder.style, { gridColumn: "3", gridRow: "1 / span 3", marginTop: "0", alignSelf: "center" });
  },
  tabGap: () => { const l = document.querySelector('[role="tablist"]'); l.style.columnGap = "22px"; l.style.gap = "22px"; },
  roomier: () => { document.documentElement.style.fontSize = "16.5px"; },
  caseTitle: () => { for (const b of document.querySelectorAll('[role="dialog"] .justify-end button')) b.textContent = b.textContent.trim().replace(/\b\w/g, (c) => c.toUpperCase()); },
  caseUpper: () => { for (const b of document.querySelectorAll('[role="dialog"] .justify-end button')) { b.textContent = b.textContent.trim().toUpperCase(); b.style.letterSpacing = "0.04em"; b.style.fontSize = "0.8rem"; } },
};

const pairs = [
  { id: "title-face", look: "the title", scene: "dialog/withForm", b: ["titleFace"] },
  { id: "dialog-boundary", look: "the bottom of the dialog, around the buttons", scene: "dialog/withForm", b: ["dialogBoundary"] },
  { id: "card-boundary", look: "the bottom of the card, around the buttons", scene: "card/form", b: ["cardBoundary"] },
  { id: "close-icon", look: "the top right corner", scene: "modal/record", b: ["closeIcon"] },
  { id: "collapse-icon", look: "the control that opens and closes the box", scene: "collapse/open", b: ["collapseIcon"] },
  { id: "undo-right", look: "where Undo sits", scene: "toast/withAction", b: ["undoRight"] },
  { id: "tab-gap", look: "the space between the tabs", scene: "tabs/basic", b: ["tabGap"] },
  { id: "size", look: "the size of everything", scene: "card/form", b: ["roomier"] },
  { id: "button-case", look: "the letters on the two buttons", scene: "dialog/withForm", three: [[], ["caseTitle"], ["caseUpper"]] },
  { id: "whole-page", look: "the page as a whole", tall: true, scene: "zz-ab/page", b: ["titleFace", "cardBoundary", "collapseIcon", "undoRight", "tabGap", "roomier"] },
];

let seed = 26122026;
const rand = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const PORT = 4193;
const viteBin = join(dirname(req.resolve("vite/package.json")), "bin/vite.js");
const server = spawn(process.execPath, [viteBin, "--config", "screenshots/vite.config.ts", "--port", String(PORT), "--strictPort"], { cwd: ui, stdio: "ignore" });
process.on("exit", () => server.kill());
for (let i = 0; ; i++) {
  try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* not up yet */ }
  if (i > 100) throw new Error("the sample server did not start");
  await new Promise((r) => setTimeout(r, 200));
}

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 460, height: 900 }, deviceScaleFactor: 3, reducedMotion: "reduce" });
mkdirSync(join(here, "../out/ab"), { recursive: true });

async function shot(scene, variants, name) {
  const [component, sample] = scene.split("/");
  const page = await context.newPage();
  await page.goto(`http://localhost:${PORT}/?component=${component}&sample=${sample}&theme=light`);
  await page.locator("[data-sample-ready]").waitFor();
  await page.evaluate(() => document.fonts.ready);
  const trigger = page.locator("[data-sample-trigger]").first();
  if ((await trigger.count()) > 0) {
    await trigger.click();
    await page.locator('[role="dialog"], [role="alertdialog"]').first().waitFor();
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
    await page.evaluate(() => { const s = getSelection(); s && s.removeAllRanges(); document.activeElement && document.activeElement.blur(); });
  }
  for (const v of variants) await page.evaluate(V[v]);
  await page.waitForTimeout(150);
  const clip = await page.evaluate(() => {
    const layer = document.querySelector('[role="dialog"], [role="alertdialog"]');
    const root = layer ?? document.querySelector("[data-sample-ready]");
    const rects = layer ? [layer.getBoundingClientRect()] : [...root.querySelectorAll("*")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.width < 452; }).map((e) => e.getBoundingClientRect());
    const b = rects.reduce((a, r) => ({ x0: Math.min(a.x0, r.left), y0: Math.min(a.y0, r.top), x1: Math.max(a.x1, r.right), y1: Math.max(a.y1, r.bottom) }), { x0: 1e9, y0: 1e9, x1: 0, y1: 0 });
    const pad = 14, x = Math.max(0, b.x0 - pad), y = Math.max(0, b.y0 - pad);
    return { x, y, width: Math.min(460, b.x1 + pad) - x, height: Math.min(900, b.y1 + pad) - y };
  });
  const png = await page.screenshot({ clip });
  writeFileSync(join(here, "../out/ab", name + ".png"), png);
  await page.close();
  return { data: png.toString("base64"), w: Math.round(clip.width), h: Math.round(clip.height) };
}

const key = [];
const pages = [];
for (const [i, p] of pairs.entries()) {
  const n = i + 1;
  if (p.three) {
    const order = [0, 1, 2].sort(() => rand() - 0.5);
    const shots = [];
    for (const [slot, which] of order.entries()) shots.push({ label: String(slot + 1), ...(await shot(p.scene, p.three[which], `${n}-${p.id}-${slot + 1}`)) });
    key.push({ n, id: p.id, options: order.map((which, slot) => ({ label: String(slot + 1), variant: p.three[which].join("+") || "today" })) });
    pages.push({ n, look: p.look, shots });
  } else {
    const newFirst = rand() < 0.5;
    const a = await shot(p.scene, newFirst ? p.b : [], `${n}-${p.id}-A`);
    const b = await shot(p.scene, newFirst ? [] : p.b, `${n}-${p.id}-B`);
    key.push({ n, id: p.id, A: newFirst ? p.b.join("+") : "today", B: newFirst ? "today" : p.b.join("+") });
    pages.push({ n, look: p.look, tall: p.tall, shots: [{ label: "A", ...a }, { label: "B", ...b }] });
  }
}

const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>8GN1 look test: A or B</title><style>
  @page { size: 420px 880px; margin: 0; }
  html, body { margin: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Inter Variable", Inter, "Segoe UI", system-ui, sans-serif; color: #1d1f20; }
  section { width: 420px; height: 880px; box-sizing: border-box; padding: 22px 18px; page-break-after: always; display: flex; flex-direction: column; overflow: hidden; }
  h1 { font-size: 26px; margin: 0 0 10px; letter-spacing: -0.01em; }
  h2 { font-size: 21px; margin: 0 0 4px; }
  p { font-size: 15px; line-height: 1.45; color: #55595e; margin: 0 0 10px; }
  li { font-size: 15px; line-height: 1.5; color: #55595e; margin-bottom: 6px; }
  .opt { margin-top: 12px; display: flex; flex-direction: column; min-height: 0; }
  .tag { align-self: flex-start; font-weight: 700; font-size: 15px; color: #fff; background: #1d1f20; border-radius: 6px; padding: 2px 9px; margin-bottom: 6px; }
  .frame { background: #eff0f0; border: 1px solid #dcdee0; border-radius: 8px; display: flex; justify-content: center; align-items: flex-start; overflow: hidden; }
  img { display: block; max-width: 100%; height: auto; }
  code { font-family: inherit; font-weight: 600; color: #1d1f20; background: #f1f2f2; padding: 1px 5px; border-radius: 4px; }
</style>
<section>
  <h1>8GN1 look test</h1>
  <p>${pairs.length} pages. Each shows the same piece of interface twice, with one thing different. Page ${pairs.length - 1} has three versions. The last page changes several things at once and takes two sheets, A then B: flip between them.</p>
  <ul style="padding-left:20px;margin:6px 0 14px">
    <li>Each page says where to look. It does not say which one is new.</li>
    <li>Which side is today's is shuffled from page to page.</li>
    <li>Go with your first feeling. "No difference to me" is a real answer.</li>
  </ul>
  <h2>How to answer</h2>
  <p>In the chat, one line per page, with a few words if you like:</p>
  <p><code>1 A</code> the title sits better<br><code>2 same</code><br><code>3 B</code></p>
  <p>These are real 8GN1 components. Nothing has been changed in the package: the differences exist only in these pictures.</p>
</section>
${pages.map((p) => {
  // Both pictures of a pair are drawn at the same scale, or a difference in size would be scaled away.
  const fit = (room) => Math.min(1, ...p.shots.map((s) => Math.min(384 / s.w, room / s.h)));
  const opt = (s, scale) => `<div class="opt"><span class="tag">${s.label}</span><div class="frame"><img src="data:image/png;base64,${s.data}" width="${Math.round(s.w * scale)}" height="${Math.round(s.h * scale)}"></div></div>`;
  const head = (extra) => `<h2>Page ${p.n} of ${pages.length}${extra}</h2><p>Look at: <b style="color:#1d1f20">${p.look}</b>.</p>`;
  // A tall pair gets a sheet for each picture, so neither is shrunk to a thumbnail.
  if (p.tall) { const scale = fit(730); return p.shots.map((s) => `<section>${head(`, ${s.label}`)}${opt(s, scale)}</section>`).join(""); }
  const scale = fit(p.shots.length === 3 ? 215 : 345);
  return `<section>${head("")}${p.shots.map((s) => opt(s, scale)).join("")}</section>`;
}).join("")}
</html>`;
const out = await browser.newPage();
await out.setContent(html);
await out.pdf({ path: join(here, "../out/ab.pdf"), width: "420px", height: "880px", printBackground: true });
await browser.close();
server.kill();
writeFileSync(join(here, "../out/ab-key.json"), JSON.stringify(key, null, 1));
console.log(`wrote look/out/ab.pdf (${pages.length + 1} pages) and look/out/ab-key.json`);
console.log(pages.map((p) => `${p.n}. ${p.shots.map((s) => `${s.label} ${s.w}x${s.h}`).join("  ")}`).join("\n"));
process.exit(0);
