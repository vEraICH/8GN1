#!/usr/bin/env node
// Checks the counting itself, on two hand-made pages whose right answers are known: one calm, one noisy.
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SCALE, accentShare, measure } from "./measure.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(join(here, "../packages/ui/package.json"))("@playwright/test");

const page = (body) => `<!doctype html><meta charset="utf-8"><style>html{font-size:15px}body{margin:0;font-family:sans-serif;color:rgb(20,20,20)}</style><div id="root"><div data-sample-ready style="padding:15px">${body}</div></div>`;

// Two kinds of text, one box, every value on the scale, no accent.
const calm = page(`
  <div style="border:1px solid rgb(200,200,200);border-radius:8px;padding:15px;width:300px">
    <div style="font-size:15px;font-weight:600">Harbour map</div>
    <div style="font-size:13.125px;font-weight:400;margin-top:7.5px">Survey the quay before the map is drawn.</div>
    <button style="all:unset;font-size:13.125px;font-weight:400;margin-top:15px">Open</button>
  </div>`);

// Five kinds of text, a box in a box, a text size, a gap and a corner off the scale, nine colours, a block of accent.
const noisy = page(`
  <div style="border:1px solid rgb(200,200,200);border-radius:5px;padding:13px;width:300px;background:rgb(250,250,240)">
    <div style="font-size:17px;font-weight:700;color:rgb(180,0,0)">Harbour map</div>
    <div style="font-size:13.125px;font-weight:400;color:rgb(0,120,0)">Survey</div>
    <div style="font-size:13.125px;font-weight:600;color:rgb(0,0,160)">the quay</div>
    <div style="font-size:11.25px;font-weight:400;color:rgb(120,120,120)">before</div>
    <div style="border:2px solid rgb(0,0,0);border-radius:6px;padding:7.5px;margin-top:7.5px">
      <span style="font-size:15px;font-weight:400">the map is drawn</span>
    </div>
    <div style="height:60px;margin-top:7.5px;background:#6E4FD4"></div>
  </div>`);

const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const run = async (html) => {
  await p.setContent(html);
  const m = await p.evaluate(measure, SCALE);
  const shot = await p.screenshot({ clip: { x: m.content.x, y: m.content.y, width: m.content.width, height: m.content.height } });
  m.accentShare = (await p.evaluate(accentShare, `data:image/png;base64,${shot.toString("base64")}`)) * 100;
  return m;
};
const a = await run(calm);
const b = await run(noisy);
await browser.close();

let failed = 0;
const check = (what, ok, got) => { if (!ok) failed++; console.log(`${ok ? "pass" : "FAIL"}  ${what}${ok ? "" : `   got ${JSON.stringify(got)}`}`); };
check("calm: two kinds of text", a.textKinds === 2, a.textKindList);
check("calm: nothing off the scale", a.offText.length + a.offGap.length + a.offCorner.length === 0, [a.offText, a.offGap, a.offCorner]);
check("calm: one box, none inside another", a.boxes === 1 && a.nestedBoxes === 0, [a.boxes, a.nestedBoxes]);
check("calm: two colours (text, line)", a.colours === 2, a.colours);
check("calm: no accent", a.accentShare < 0.1, a.accentShare);
check("calm: one thing to press", a.pressable === 1, a.pressable);
check("noisy: five kinds of text", b.textKinds === 5, b.textKindList);
check("noisy: the 17 pixel text is off the scale", b.offText.length === 1 && b.offText[0] === 17, b.offText);
check("noisy: the 13 pixel gap is off the scale", b.offGap.includes(13), b.offGap);
check("noisy: the 5 pixel corner is off the scale, the 6 pixel one is not", b.offCorner.length === 1 && b.offCorner[0] === 5, b.offCorner);
check("noisy: two boxes, one inside the other", b.boxes === 2 && b.nestedBoxes === 1, [b.boxes, b.nestedBoxes]);
check("noisy: nine colours (five of text, two grounds, two lines)", b.colours === 9, b.colours);
check("noisy: the accent block is between 15% and 30% of the picture", b.accentShare > 15 && b.accentShare < 30, b.accentShare);
check("planted for #679", false, "planted");
console.log(`\n${failed === 0 ? "All 13 passed." : `${failed} of 13 failed.`}`);
process.exit(failed ? 1 : 0);
