// Where the heights in table.json come from: draws a few samples and measures the controls in them.
//   node research/verifier/heights.mjs        (from the repository root, after pnpm install)
// It changes nothing. The way it starts the sample server is copied from look/count.mjs.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ui = join(dirname(fileURLToPath(import.meta.url)), "../../packages/ui");
const require = createRequire(join(ui, "package.json"));
const { chromium } = require("@playwright/test");
const PORT = 4192;
const WANT = [
  ["button", "sizes", "button"], ["button", "withIcon", "button"], ["input", "textInput", "input"], ["input", "textarea", "textarea"],
  ["input", "select", "select"], ["input", "checkbox", "input"], ["switch", "offAndOn", '[role="switch"]'],
  ["segmented", "threeChoices", '[aria-label="View"]'], ["inline-value", "basic", "button"],
  ["inline-date", "basic", ".max-w-52 > *"], ["inline-date", "boxed", ".max-w-52 > *"], ["tabs", "basic", '[role="tablist"]'],
];
const vite = join(dirname(require.resolve("vite/package.json")), "bin/vite.js");
const server = spawn(process.execPath, [vite, "--config", "screenshots/vite.config.ts", "--port", String(PORT), "--strictPort"], { cwd: ui, stdio: "ignore" });
process.on("exit", () => server.kill());
for (let i = 0; ; i++) {
  try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* not up yet */ }
  if (i > 100) throw new Error("the sample server did not start");
  await new Promise((r) => setTimeout(r, 200));
}
const browser = await chromium.launch();
for (const width of [1280, 390]) {
  const context = await browser.newContext({ viewport: { width, height: 800 } });
  await Promise.all(WANT.map(async ([component, sample, selector]) => {
    const page = await context.newPage();
    await page.goto(`http://localhost:${PORT}/?component=${component}&sample=${sample}&theme=light`);
    await page.locator("[data-sample-ready]").waitFor();
    const found = await page.locator(selector).evaluateAll((els) => els.map((e) => `${(e.textContent || e.getAttribute("aria-label") || e.tagName).trim().slice(0, 14)}=${Math.round(e.getBoundingClientRect().height * 100) / 100}`));
    console.log(width, `${component}/${sample}`, found.join("  "));
  }));
}
await browser.close();
process.exit(0);
