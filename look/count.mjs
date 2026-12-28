#!/usr/bin/env node
// The counts: draws every sample and measures claims L1 to L4 of the look harness.
//   node look/count.mjs            every sample, light theme, desktop width
//   node look/count.mjs button     only the samples of some components
// The components are those of @8gn1/ui and of every plug-in beside it (packages/plugin-*), found by its folder.
// Writes look/out/counts.json and prints a summary. It changes nothing.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SCALE, accentShare, measure } from "./measure.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const ui = join(here, "../packages/ui");
const { chromium } = createRequire(join(ui, "package.json"))("@playwright/test");
const PORT = 4191;
const only = process.argv.slice(2);

/** The samples in one folder of components. A plug-in's carry its name, in the address and in the report. */
const samplesIn = (folder, plugin) => readdirSync(folder, { withFileTypes: true })
  .filter((d) => d.isDirectory() && (only.length === 0 || only.includes(d.name)))
  .flatMap((d) => {
    let source;
    try { source = readFileSync(join(folder, d.name, `${d.name}.samples.tsx`), "utf8"); } catch { return []; }
    return [...source.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => ({
      component: plugin ? `${plugin}/${d.name}` : d.name,
      sample: m[1],
      address: `${plugin ? `plugin=${plugin.slice("plugin-".length)}&` : ""}component=${d.name}&sample=${m[1]}`,
    }));
  });
const packages = join(ui, "..");
const samples = [
  ...samplesIn(join(ui, "src/components")),
  ...readdirSync(packages).filter((name) => name.startsWith("plugin-") && existsSync(join(packages, name, "src"))).sort().flatMap((name) => samplesIn(join(packages, name, "src"), name)),
];

// Vite is started directly, not through pnpm, so that stopping it stops the server itself and not only a wrapper.
const viteBin = join(dirname(createRequire(join(ui, "package.json")).resolve("vite/package.json")), "bin/vite.js");
const server = spawn(process.execPath, [viteBin, "--config", "screenshots/vite.config.ts", "--port", String(PORT), "--strictPort"], { cwd: ui, stdio: "ignore" });
const stop = () => server.kill();
process.on("exit", stop);
for (let i = 0; ; i++) {
  try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* not up yet */ }
  if (i > 100) throw new Error("the sample server did not start");
  await new Promise((r) => setTimeout(r, 200));
}

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
const helper = await context.newPage();
const records = [];
for (const { component, sample, address } of samples) {
  const page = await context.newPage();
  await page.goto(`http://localhost:${PORT}/?${address}&theme=light`);
  await page.locator("[data-sample-ready]").waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.locator('[role="status"]', { hasText: "Loading" }).waitFor({ state: "detached" }).catch(() => {});
  // The same opening step as the screenshot test, so a sample is measured in the state its picture shows.
  const trigger = page.locator("[data-sample-trigger]").first();
  if ((await trigger.count()) > 0) {
    if ((await trigger.getAttribute("data-sample-trigger")) === "hover") await trigger.hover();
    else await trigger.click();
    await page.locator('[role="dialog"], [role="menu"], [role="tooltip"], [popover], [data-swipe-direction]').first().waitFor();
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
  }
  const m = await page.evaluate(measure, SCALE);
  const clip = { x: m.content.x, y: m.content.y, width: Math.max(1, Math.min(m.content.width, 1280 - m.content.x)), height: Math.max(1, Math.min(m.content.height, 800 - m.content.y)) };
  const shot = await page.screenshot({ clip });
  m.accentShare = Math.round((await helper.evaluate(accentShare, `data:image/png;base64,${shot.toString("base64")}`)) * 1000) / 10;
  records.push({ component, sample, ...m });
  await page.close();
}
await browser.close();
stop();

mkdirSync(join(here, "out"), { recursive: true });
writeFileSync(join(here, "out/counts.json"), JSON.stringify({ scale: SCALE, records }, null, 1));

// The claims, as written before measuring.
const n = records.length;
const share = (k) => `${k} of ${n} (${Math.round((k / n) * 100)}%)`;
const names = (rs) => rs.map((r) => `${r.component}/${r.sample}`).join(", ");
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const l1 = records.filter((r) => r.textKinds > 3);
const l2 = records.filter((r) => r.offText.length || r.offGap.length || r.offCorner.length);
const l3colours = records.filter((r) => r.colours > 6);
const l3accent = records.filter((r) => r.accentShare > 15);
const l4 = records.filter((r) => r.nestedBoxes > 0);
const all = (key) => [...new Set(records.flatMap((r) => r[key]))].sort((a, b) => a - b);
console.log(`\nThe counts: ${n} samples, light theme, 1280 wide.\n`);
console.log(`L1 few kinds of text (at most 3):   more than 3 in ${share(l1.length)}. Claim fails above 10%.  -> ${l1.length / n > 0.1 ? "FAILS" : "holds"}`);
console.log(`   spread: ${[1, 2, 3, 4, 5, 6].map((k) => `${k}${k === 6 ? "+" : ""}: ${records.filter((r) => (k === 6 ? r.textKinds >= 6 : r.textKinds === k)).length}`).join("  ")}  none: ${records.filter((r) => r.textKinds === 0).length}`);
console.log(`L2 one scale:                       off the scale in ${share(l2.length)}. Claim fails on any.  -> ${l2.length ? "FAILS" : "holds"}`);
console.log(`   text sizes in use: ${all("textSizes").join(", ")}   off the scale: ${all("offText").join(", ") || "none"}`);
console.log(`   corners in use: ${all("corners").join(", ")}   off the scale: ${all("offCorner").join(", ") || "none"}`);
console.log(`   gaps off the scale: ${all("offGap").join(", ") || "none"}`);
console.log(`L3 colour is rare:                  accent share, typical ${median(records.map((r) => r.accentShare))}%, highest ${Math.max(...records.map((r) => r.accentShare))}%; over 15% in ${l3accent.length}; more than 6 colours in ${share(l3colours.length)}`);
console.log(`   -> ${median(records.map((r) => r.accentShare)) > 5 || l3accent.length ? "FAILS on the accent" : "holds on the accent"}; ${l3colours.length ? "more than six colours: " + names(l3colours.slice(0, 12)) + (l3colours.length > 12 ? ", …" : "") : "six colours or fewer everywhere"}`);
console.log(`L4 few lines (no box in a box):     a box in a box in ${share(l4.length)}. Claim fails above 10%.  -> ${l4.length / n > 0.1 ? "FAILS" : "holds"}`);
console.log(`\nBeside the claims: things to press at rest, typical ${median(records.map((r) => r.pressable))}, highest ${Math.max(...records.map((r) => r.pressable))}; items per 100,000 square pixels, typical ${median(records.map((r) => r.itemsPer100k))}.`);
console.log(`\nWritten: look/out/counts.json`);
process.exit(0);
