#!/usr/bin/env node
// The test page for the rules settled on 26 Dec 2026. A is today's components. B is the same page with the rules
// applied by restyling what the browser drew: no component is changed. Writes look/out/rules/*.png and sheets.json.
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

/** The rules, as changes to the drawn page. o = { density: "comfortable" | "b1" | "b2", float: "border" | "shadow" } */
function apply(o) {
  const STEP = 3.75, snap = (v) => Math.round(v / STEP) * STEP;
  const root = document.querySelector("[data-page]") || document.querySelector('[role="dialog"]');
  const els = [root, ...root.querySelectorAll("*")].filter((e) => !e.closest("svg") || e.tagName === "svg");
  const comfy = o.density === "comfortable";
  const H = comfy ? (o.tight ? 33.75 : 37.5) : 30, HS = comfy ? (o.tight ? 26.25 : 30) : 26.25, ROOM = o.tight ? 7 / 6 : 4 / 3;
  const shift = o.density === "b2" ? 0 : 1;
  const LADDER = [[11.25, 16], [13.125, 20], [15, 22], [16.875, 24], [22.5, 28]];
  const CORNER = { s: 3.75, m: 7.5, l: 11.25 };
  const isControl = (e) => e.matches('button, input, textarea, [role="tab"]');
  const inToolbar = (e) => !!e.closest('[role="toolbar"]');
  const ownText = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const floats = (e) => e.matches('[role="dialog"], ol > li');
  const plan = [];
  for (const e of els) {
    const c = getComputedStyle(e), r = e.getBoundingClientRect(), s = {};
    if (!r.width || !r.height) continue;
    // Rule 2: every text size is a step of the ladder, with its line height. Comfortable sits one step above today.
    if (ownText(e) || e.matches("input, textarea")) {
      const size = parseFloat(c.fontSize);
      let i = LADDER.reduce((b, [v], k) => (Math.abs(v - size) < Math.abs(LADDER[b][0] - size) ? k : b), 0);
      i = e.tagName === "H1" ? 4 : Math.min(3, i + shift);
      s.fontSize = LADDER[i][0] + "px";
      if (!isControl(e)) s.lineHeight = LADDER[i][1] + "px";
      // Rule 5: default, strong or subtle. Greys only; a colour that means something is left alone.
      const [cr, cg, cb] = c.color.match(/[\d.]+/g).map(Number);
      const grey = Math.max(cr, cg, cb) - Math.min(cr, cg, cb) < 20, mean = (cr + cg + cb) / 3, dark = document.documentElement.dataset.theme === "dark" || document.documentElement.classList.contains("dark");
      const subtle = dark ? mean < 165 : mean >= 95;
      if (grey && (dark ? mean > 60 && mean < 250 : mean < 200)) s.color = subtle ? "var(--muted)" : "var(--foreground)";
      const control = e.closest('button, [role="tab"]');
      if (control) { if (!inToolbar(e)) s.fontWeight = "500"; }
      else if (e.closest("th") || (grey && subtle)) s.fontWeight = "400";
      else if (parseInt(c.fontWeight) >= 500 && !e.closest("td")) s.fontWeight = "600";
      if (c.textTransform === "uppercase") { s.textTransform = "none"; s.letterSpacing = "normal"; }
      if (/Space Grotesk/.test(c.fontFamily)) s.fontFamily = "var(--font-body)";
    }
    // Rule 3: comfortable gives a third more room. Compact keeps today's.
    if (comfy && !isControl(e) && r.width > 12) {
      for (const k of ["paddingTop", "paddingBottom", "paddingLeft", "paddingRight", "rowGap", "columnGap", "marginTop", "marginBottom"]) {
        const v = parseFloat(c[k]);
        if (v > 0) s[k] = snap(v * ROOM) + "px";
      }
    }
    // Rule 7: one height for controls that sit together. Input is the reference.
    if (e.matches("button") && e.getAttribute("role") !== "tab" && !inToolbar(e)) {
      const small = r.height < 21;
      Object.assign(s, { height: (small ? HS : H) + "px", paddingLeft: (comfy ? 15 : 11.25) + "px", paddingRight: (comfy ? 15 : 11.25) + "px" });
    }
    if (e.matches("input")) Object.assign(s, { height: H + "px", paddingTop: "0", paddingBottom: "0", paddingLeft: "11.25px", paddingRight: "11.25px" });
    // Rule 1: three corners from one dial.
    const rad = parseFloat(c.borderTopLeftRadius);
    if (rad > 0 && rad < Math.min(r.width, r.height) / 2 - 1) {
      const kind = e.matches('[role="dialog"]') ? "l" : isControl(e) || r.height <= 48 || e.querySelector(":scope > [contenteditable]") || e.matches("[contenteditable]") ? "s" : "m";
      s.borderRadius = CORNER[kind] + "px";
    }
    // Rule 4: a border or a shadow, never both.
    const hasBorder = parseFloat(c.borderTopWidth) > 0 && !/rgba\(0, 0, 0, 0\)/.test(c.borderTopColor), hasShadow = c.boxShadow !== "none";
    if (floats(e)) {
      if (o.float === "border") s.boxShadow = "none";
      else s.borderColor = "transparent";
    } else if (hasBorder && hasShadow && !e.matches(":focus")) s.boxShadow = "none";
    plan.push([e, s]);
  }
  for (const [e, s] of plan) Object.assign(e.style, s);

  // Rule 8: the editor's toolbar keeps the text tools and the lists. Blocks move behind Insert.
  for (const bar of root.querySelectorAll('[role="toolbar"]')) {
    const tools = [...bar.querySelectorAll("button")];
    const blocks = tools.filter((b) => /^(H|.?\s?Quote|\{\s?\}|Table)$/.test(b.textContent.trim()));
    if (!blocks.length) continue;
    const model = tools.find((b) => /List/.test(b.textContent)) || tools[0];
    for (const b of blocks) b.style.display = "none";
    const insert = model.cloneNode(false);
    insert.textContent = "+ Insert";
    insert.setAttribute("aria-haspopup", "menu");
    insert.style.cssText = model.style.cssText;
    const mc = getComputedStyle(model.querySelector("*") || model);
    Object.assign(insert.style, { fontSize: mc.fontSize, fontWeight: getComputedStyle(model).fontWeight, height: model.getBoundingClientRect().height + "px" });
    Object.assign(insert.style, { border: "1px solid var(--border-strong)", marginLeft: "7.5px", paddingLeft: "7.5px", paddingRight: "7.5px", color: "var(--foreground)" });
    bar.append(insert);
    bar.dataset.hidden = blocks.map((b) => b.textContent.trim()).join(", ");
  }
}

/** Draws the area a finger needs, 44 pixels, around every control. */
function touch() {
  const root = document.querySelector("[data-page]");
  const host = document.createElement("div");
  host.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:99";
  document.body.style.position = "relative";
  document.body.append(host);
  const boxes = [];
  for (const e of root.querySelectorAll('button, input, [role="tab"]')) {
    const r = e.getBoundingClientRect();
    if (!r.width) continue;
    const w = Math.max(44, r.width), h = Math.max(44, r.height);
    boxes.push({ x: r.left + r.width / 2 - w / 2, y: r.top + r.height / 2 - h / 2 + scrollY, w, h });
  }
  let overlaps = 0;
  boxes.forEach((a, i) => {
    const hit = boxes.some((b, j) => i !== j && a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1);
    if (hit) overlaps++;
    const d = document.createElement("div");
    d.style.cssText = `position:absolute;left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.h}px;border-radius:6px;background:${hit ? "rgba(220,38,38,.22)" : "rgba(22,163,74,.18)"};outline:1px solid ${hit ? "rgba(220,38,38,.7)" : "rgba(22,163,74,.6)"}`;
    host.append(d);
  });
  return { controls: boxes.length, overlaps };
}

const PORT = 4196;
const viteBin = join(dirname(req.resolve("vite/package.json")), "bin/vite.js");
const server = spawn(process.execPath, [viteBin, "--config", "screenshots/vite.config.ts", "--port", String(PORT), "--strictPort"], { cwd: ui, stdio: "ignore" });
process.on("exit", () => server.kill());
for (let i = 0; ; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* not up yet */ } if (i > 100) throw new Error("the sample server did not start"); await new Promise((r) => setTimeout(r, 200)); }
const browser = await chromium.launch();
const out = join(here, "../out/rules");
mkdirSync(out, { recursive: true });
const sheets = {};

const only = process.argv[2];
async function draw(name, sample, { w, h, theme = "light", rules = null, areas = false }) {
  if (only && !name.includes(only)) return;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("page error", name, e.message));
  await page.goto(`http://localhost:${PORT}/?component=zz-ab&sample=${sample}&theme=${theme}`);
  await page.locator("[data-sample-ready]").waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  await page.evaluate(() => { document.activeElement?.blur?.(); getSelection()?.removeAllRanges(); });
  if (rules) await page.evaluate(apply, rules);
  await page.waitForTimeout(200);
  const info = { name, sample, w };
  if (sample !== "dialog") info.counts = await page.evaluate(measure, SCALE).catch(() => null);
  info.hidden = await page.evaluate(() => document.querySelector("[data-hidden]")?.dataset.hidden ?? null);
  info.wrapped = await page.evaluate(() => { const b = document.querySelector('[role="toolbar"]'); if (!b) return null; const tops = [...b.querySelectorAll("button")].filter((x) => x.offsetWidth).map((x) => Math.round(x.getBoundingClientRect().top)); return new Set(tops).size > 1; });
  if (areas) info.touch = await page.evaluate(touch);
  const clip = await page.evaluate((dialog) => {
    const e = document.querySelector(dialog ? '[role="dialog"]' : "[data-page]").getBoundingClientRect();
    const m = dialog ? 28 : 16;
    return { x: Math.max(0, e.left - m), y: Math.max(0, e.top - m + scrollY), width: e.width + 2 * m, height: e.height + 2 * m };
  }, sample === "dialog");
  writeFileSync(join(out, `${name}.png`), await page.screenshot({ clip, fullPage: true }));
  Object.assign(info, { width: Math.round(clip.width), height: Math.round(clip.height) });
  sheets[name] = info;
  await ctx.close();
}

const P = { w: 390, h: 1600 }, D = { w: 932, h: 1000 }, G = { w: 390, h: 640 };
await draw("phone-A", "phone", P);
await draw("phone-B", "phone", { ...P, rules: { density: "comfortable", float: "border" } });
await draw("phone-B1", "phone", { ...P, rules: { density: "b1", float: "border" } });
await draw("phone-B2", "phone", { ...P, rules: { density: "b2", float: "border" } });
await draw("phone-Btight", "phone", { ...P, rules: { density: "comfortable", float: "border", tight: true } });
await draw("desk-A", "desk", D);
await draw("desk-B", "desk", { ...D, rules: { density: "comfortable", float: "border" } });
await draw("desk-B1", "desk", { ...D, rules: { density: "b1", float: "border" } });
await draw("desk-B2", "desk", { ...D, rules: { density: "b2", float: "border" } });
for (const theme of ["light", "dark"]) {
  await draw(`dialog-A-${theme}`, "dialog", { ...G, theme });
  await draw(`dialog-border-${theme}`, "dialog", { ...G, theme, rules: { density: "comfortable", float: "border" } });
  await draw(`dialog-shadow-${theme}`, "dialog", { ...G, theme, rules: { density: "comfortable", float: "shadow" } });
}
await draw("touch-B1", "phone", { ...P, rules: { density: "b1", float: "border" }, areas: true });
await draw("touch-B", "phone", { ...P, rules: { density: "comfortable", float: "border" }, areas: true });
writeFileSync(join(out, only ? "sheets-part.json" : "sheets.json"), JSON.stringify(sheets, null, 1));
await browser.close();
server.kill();
for (const [k, v] of Object.entries(sheets)) console.log(k, v.width + "x" + v.height, v.counts ? `kinds ${v.counts.textKinds} sizes ${v.counts.textSizes?.length} corners ${v.counts.corners?.length}` : "", v.touch ? JSON.stringify(v.touch) : "", v.hidden ?? "", v.wrapped ?? "");
process.exit(0);
