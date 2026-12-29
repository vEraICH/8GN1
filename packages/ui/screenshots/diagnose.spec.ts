// A trial for #318, not for merging: what does this machine's browser use to draw the words in a native select?
import { createHash } from "node:crypto";
import { execSync } from "node:child_process";
import { test } from "@playwright/test";

const VARIANTS: Record<string, string> = {
  asItIs: "",
  noAppearance: "select { appearance: none !important; }",
  noOpticalSize: "select { font-optical-sizing: none !important; }",
  precise: "select { text-rendering: geometricPrecision !important; }",
  legible: "select { text-rendering: optimizeLegibility !important; }",
  weight450: "select { font-weight: 450 !important; }",
  noKerning: "select { font-kerning: none !important; font-feature-settings: normal !important; }",
  ownColour: "select { color: rgb(20, 20, 20) !important; opacity: 1 !important; }",
};

test("what draws a select", async ({ page }, info) => {
  const say = (what: string, value: unknown) => console.log(`DIAG ${info.project.name} ${what} ${typeof value === "string" ? value : JSON.stringify(value)}`);
  if (info.project.name === "desktop") {
    for (const ask of ["fc-match Inter", "fc-match sans-serif", "fc-match system-ui", "fc-list | grep -i inter | head -5", "fc-match --verbose sans-serif | grep -E 'hint|antialias|rgba|lcd|autohint'"]) {
      let out = "";
      try {
        out = execSync(ask, { encoding: "utf8" }).trim().replace(/\n/g, " ; ");
      } catch (error) {
        out = `failed: ${String(error).slice(0, 80)}`;
      }
      say(`[${ask}]`, out);
    }
  }
  await page.goto("/?component=input&sample=select&theme=light");
  await page.locator("[data-sample-ready]").waitFor();
  await page.evaluate(() => document.fonts.ready);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const { root } = await cdp.send("DOM.getDocument");
  for (const selector of ["select", "input"]) {
    const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
    if (!nodeId) continue;
    const fonts = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
    say(`${selector} fonts`, fonts.fonts);
    say(
      `${selector} style`,
      await page.$eval(selector, (el) => {
        const s = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        return {
          family: s.fontFamily, size: s.fontSize, weight: s.fontWeight, stretch: s.fontStretch, optical: s.fontOpticalSizing, variation: s.fontVariationSettings,
          features: s.fontFeatureSettings, kerning: s.fontKerning, rendering: s.textRendering, smoothing: s.getPropertyValue("-webkit-font-smoothing"), appearance: s.appearance,
          color: s.color, opacity: s.opacity, letter: s.letterSpacing, box: [box.x, box.y, box.width, box.height], ratio: devicePixelRatio,
        };
      }),
    );
  }
  say("loaded faces", await page.evaluate(() => [...document.fonts].filter((f) => f.status === "loaded").map((f) => `${f.family} ${f.weight} ${f.style} ${f.unicodeRange.slice(0, 30)}`)));
  const first = page.locator("select").first();
  for (const [name, css] of Object.entries(VARIANTS)) {
    const tag = css ? await page.addStyleTag({ content: css }) : null;
    const shot = await first.screenshot({ animations: "disabled", caret: "hide", scale: "css" });
    say(`picture ${name}`, `${createHash("sha256").update(shot).digest("hex").slice(0, 16)} ${shot.length}`);
    await tag?.evaluate((el) => (el as HTMLElement).remove());
  }
  // The same words in a plain element with the select's own font settings.
  await page.evaluate(() => {
    const select = document.querySelector("select")!;
    const s = getComputedStyle(select);
    const span = document.createElement("span");
    span.id = "diag-plain";
    span.textContent = "Last updated";
    span.style.cssText = `display:inline-block;padding:4px;background:#fff;font:${s.font};color:${s.color};letter-spacing:${s.letterSpacing}`;
    document.body.append(span);
  });
  const plain = await page.locator("#diag-plain").screenshot({ animations: "disabled", scale: "css" });
  say("picture plainSpan", `${createHash("sha256").update(plain).digest("hex").slice(0, 16)} ${plain.length}`);
});
