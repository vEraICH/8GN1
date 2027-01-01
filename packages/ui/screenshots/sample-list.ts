import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";

// Every sample there is, and how one is opened: for the pictures and for the test of the focus ring.
const componentsDir = join(import.meta.dirname, "../src/components");

export const samples = readdirSync(componentsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .flatMap((d) => {
    let source: string;
    try {
      source = readFileSync(join(componentsDir, d.name, `${d.name}.samples.tsx`), "utf8");
    } catch {
      return [];
    }
    return [...source.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => ({ component: d.name, sample: m[1]!, kind: "component" }));
  });

// A block's example is drawn the same way: one picture for each state it exports.
const blocksDir = join(import.meta.dirname, "../src/blocks");
export const blockSamples = readdirSync(blocksDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .flatMap((d) => {
    let source: string;
    try {
      source = readFileSync(join(blocksDir, d.name, `${d.name}.example.tsx`), "utf8");
    } catch {
      return [];
    }
    return [...source.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => ({ component: d.name, sample: m[1]!, kind: "block" }));
  });

// A plug-in's samples, found in its own folder. The address and the picture's name carry the plug-in's name.
const packagesDir = join(import.meta.dirname, "../..");
export const pluginSamples = readdirSync(packagesDir)
  .filter((name) => name.startsWith("plugin-"))
  .flatMap((folder) =>
    readdirSync(join(packagesDir, folder, "src"), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .flatMap((d) => {
        const source = readFileSync(join(packagesDir, folder, "src", d.name, `${d.name}.samples.tsx`), "utf8");
        const plugin = folder.slice("plugin-".length);
        return [...source.matchAll(/^export (?:const|function) (\w+)/gm)].map((m) => ({ component: d.name, sample: m[1]!, kind: "plugin", plugin }));
      }),
  );

/** A sample that opens something marks its trigger: data-sample-trigger="click" or "hover".
 *  The test opens it; the catalogue leaves it closed. */
export async function openSample(page: Page) {
  const trigger = page.locator("[data-sample-trigger]").first();
  if ((await trigger.count()) === 0) return;
  if ((await trigger.getAttribute("data-sample-trigger")) === "hover") await trigger.hover();
  else await trigger.click();
  // `data-swipe-direction` is on every toast.
  await page.locator('[role="dialog"], [role="menu"], [role="tooltip"], [popover], [data-swipe-direction]').first().waitFor();
  // Let the opening movement finish by itself. The picture is taken with movement switched off, and
  // switching it off in the middle of an opening sometimes closed what had just opened (about 1 in 100).
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
}
