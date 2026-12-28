// Draws the pictures: node research/sketches/408/draw.mjs [folder]. It starts its own small server and stops it.
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.argv[2] ?? `${here}pictures`;
const from = createRequire(new URL("../../../packages/ui/package.json", import.meta.url));
const load = (name) => import(pathToFileURL(from.resolve(name)).href);
const { build, preview } = await load("vite");
const react = await load("@vitejs/plugin-react");
const tailwind = await load("@tailwindcss/vite");
const { chromium } = from("@playwright/test");

// The sketch lies outside the package, so what it imports by name is looked for in the package.
const byName = { name: "from-the-package", enforce: "pre", resolveId: (id) => (/^(react|react-dom)(\/|$)/.test(id) ? from.resolve(id) : null) };
const built = mkdtempSync(join(tmpdir(), "sketch-408-"));
const config = { configFile: false, root: here, logLevel: "error", plugins: [byName, react.default(), tailwind.default()], build: { outDir: built, emptyOutDir: true, chunkSizeWarningLimit: 1e5 }, preview: { port: 4408, strictPort: true } };
await build(config);
const server = await preview(config);
const address = "http://localhost:4408/";

const pictures = [];
for (const width of [390, 1280]) {
  for (const theme of ["light", "dark"]) {
    for (const [way, n, open] of [["A", 1], ["A", 3], ["B", 1], ["B", 3], ["B", 3, true]]) pictures.push({ width, theme, way, n, open });
  }
  pictures.push({ width, theme: "light", way: "today", n: 3 });
  for (const open of [false, true]) pictures.push({ width, theme: "light", way: "failure", n: 3, open });
}
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
async function draw({ width, theme, way, n, open }) {
  const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 800 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  page.on("pageerror", (error) => console.error(error.message));
  await page.goto(`${address}?way=${way}&n=${n}&theme=${theme}`);
  await page.waitForSelector("ol li");
  await page.evaluate(() => document.fonts.ready);
  if (open) await page.hover("[data-pile] li:last-child", { position: { x: 60, y: 12 } });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/${way}-${n}${open ? "-open" : ""}-${width}-${theme}.png` });
  await page.close();
}
for (let i = 0; i < pictures.length; i += 6) await Promise.all(pictures.slice(i, i + 6).map(draw));
await browser.close();
await server.close();
rmSync(built, { recursive: true });
console.log(`${pictures.length} pictures in ${out}`);
