// Makes every picture of the icon from the SVG files in assets/brand, so there is one source.
// Run after changing an SVG: node scripts/brand.mjs
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const brand = join(root, "assets/brand");
const site = join(root, "apps/catalogue/public");
// The browser comes from the package that already has it for the screenshot tests.
const { chromium } = createRequire(join(root, "packages/ui/package.json"))("@playwright/test");

const svg = (name) => readFileSync(join(brand, name), "utf8");
const page = (body, style = "") => `<!doctype html><meta charset="utf-8"><style>html,body{margin:0}${style}</style>${body}`;

mkdirSync(join(brand, "png"), { recursive: true });
mkdirSync(site, { recursive: true });

const browser = await chromium.launch();
async function shot(file, width, height, html, transparent = false) {
  const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await p.setContent(html);
  await p.screenshot({ path: file, omitBackground: transparent });
  await p.close();
  console.log(`wrote ${file.slice(root.length + 1)}`);
}
const fill = (name, size) => page(svg(name).replace("<svg ", `<svg width="${size}" height="${size}" `));

await shot(join(brand, "png/tile-512.png"), 512, 512, fill("tile.svg", 512), true);
await shot(join(brand, "png/tile-180.png"), 180, 180, fill("tile.svg", 180), true);
await shot(join(brand, "png/avatar-512.png"), 512, 512, fill("avatar.svg", 512));
await shot(
  join(brand, "png/social-preview.png"),
  1280,
  640,
  page(
    `<main>${svg("mark-on-dark.svg").replace("<svg ", '<svg width="150" height="150" ')}<div><h1>8GN1</h1><p>What <span>tomorrow</span> is built on.</p><small>An agent-first design system for React</small></div></main>`,
    `body{background:#0b0c0e;color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,"Inter Variable",Inter,"Segoe UI",system-ui,sans-serif}
     main{height:640px;display:flex;align-items:center;justify-content:center;gap:44px}
     h1{margin:0;font-size:104px;font-weight:700;letter-spacing:-0.03em;line-height:1}
     p{margin:14px 0 0;font-size:40px;font-weight:500;letter-spacing:-0.01em}
     /* The dot's colour on a dark ground, as in mark-on-dark.svg. */
     span{color:#a590f0}
     small{display:block;margin-top:14px;font-size:24px;color:#9a9ca3}`,
  ),
);
await browser.close();

// The catalogue's copies.
copyFileSync(join(brand, "tile-small.svg"), join(site, "favicon.svg"));
copyFileSync(join(brand, "png/tile-180.png"), join(site, "apple-touch-icon.png"));
console.log("copied the tab icon and the touch icon to apps/catalogue/public");
