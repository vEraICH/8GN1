import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { type Browser, expect, type Page, type TestInfo } from "@playwright/test";

// Holds a page to its official picture, pixel for pixel.
//
// Playwright's own comparison cannot do that. It leaves out every pixel it takes for the smoothing of an edge, before it
// counts, and it has no option to stop that: `threshold: 0` and `maxDiffPixels: 0` do not. A small change of a corner is
// only such pixels, so it passed, and `--update-snapshots` did not write the new picture either.
// Playwright still does the rest: a picture that is missing, and the report of a difference it sees.

/** How long the page stands before the second drawing, in thousandths of a second. */
const SETTLE = 400;
/** More pixels than this are no wobble: the picture fails at once, without a second drawing. */
const WOBBLE = 200;
const SHOT = { animations: "disabled", caret: "hide", scale: "css" } as const;

/** A PNG as a browser writes it: 8 bits, with or without an alpha channel, not interlaced. */
function read(png: Buffer) {
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  const [depth, kind, , , interlaced] = png.subarray(24, 29);
  const size = kind === 6 ? 4 : 3;
  if (depth !== 8 || (kind !== 2 && kind !== 6) || interlaced) throw new Error(`This PNG is of a kind that is not read here: ${depth} bits, kind ${kind}.`);
  const packed: Buffer[] = [];
  for (let at = 8; at < png.length; at += 12 + png.readUInt32BE(at)) {
    if (png.toString("latin1", at + 4, at + 8) === "IDAT") packed.push(png.subarray(at + 8, at + 8 + png.readUInt32BE(at)));
  }
  const raw = inflateSync(Buffer.concat(packed));
  const row = width * size;
  const bytes = Buffer.alloc(row * height);
  // Each line says how its bytes were written: as they are, or as the step from the one to the left, above, or both.
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (row + 1)];
    for (let x = 0; x < row; x++) {
      const at = y * row + x;
      const left = x >= size ? bytes[at - size]! : 0;
      const above = y > 0 ? bytes[at - row]! : 0;
      const corner = x >= size && y > 0 ? bytes[at - row - size]! : 0;
      let from = 0;
      if (filter === 1) from = left;
      else if (filter === 2) from = above;
      else if (filter === 3) from = (left + above) >> 1;
      else if (filter === 4) {
        const [l, a, c] = [Math.abs(above - corner), Math.abs(left - corner), Math.abs(left + above - 2 * corner)];
        from = l <= a && l <= c ? left : a <= c ? above : corner;
      }
      bytes[at] = raw[y * (row + 1) + 1 + x]! + from;
    }
  }
  const pixel = (x: number, y: number) => {
    const at = y * row + x * size;
    return ((bytes[at]! << 24) | (bytes[at + 1]! << 16) | (bytes[at + 2]! << 8) | (size === 4 ? bytes[at + 3]! : 255)) >>> 0;
  };
  return { width, height, pixel };
}

/** A pixel's colour in words: red, green and blue, and how solid it is where that is not all the way. */
const colour = (pixel: number) => [24, 16, 8, ...((pixel & 255) === 255 ? [] : [0])].map((at) => (pixel >>> at) & 255).join(" ");

/** How many pixels differ between two pictures, also in words, or null when every pixel has the same colour. The words
 *  give both colours of the first that differs: `other` is the official picture, `one` the one drawn here. A run on
 *  GitHub cannot always show its pictures, and these say how far apart the two are. */
export function difference(one: Buffer, other: Buffer): { count: number; words: string } | null {
  // The same browser writes the same pixels as the same file, so nearly always this is all there is to do.
  if (one.equals(other)) return null;
  const [a, b] = [read(one), read(other)];
  if (a.width !== b.width || a.height !== b.height) {
    return { count: Infinity, words: `The size differs: ${a.width} by ${a.height}, and ${b.width} by ${b.height}.` };
  }
  let count = 0;
  let first = "";
  let [left, top, right, bottom] = [a.width, a.height, 0, 0];
  for (let y = 0; y < a.height; y++) {
    for (let x = 0; x < a.width; x++) {
      if (a.pixel(x, y) === b.pixel(x, y)) continue;
      if (!count++) first = `at ${x},${y}: ${colour(b.pixel(x, y))} in the official picture, ${colour(a.pixel(x, y))} here`;
      [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)];
    }
  }
  if (!count) return null;
  return { count, words: count === 1 ? `1 pixel differs, ${first}.` : `${count} pixels differ, all between ${left},${top} and ${right},${bottom}; the first ${first}.` };
}

interface Drawing {
  page: Page;
  browser: Browser;
  info: TestInfo;
  name: string;
  /** Opens the sample and makes it ready for its picture. `settle`: how long the page stands before it is drawn anew. */
  draw: (page: Page, settle: number) => Promise<void>;
}

export async function expectSamePicture({ page, browser, info, name, draw }: Drawing) {
  const file = info.snapshotPath(name, { kind: "screenshot" });
  const official = existsSync(file) ? readFileSync(file) : null;
  const writes = info.config.updateSnapshots === "changed" || info.config.updateSnapshots === "all";
  let shot: Buffer | null = null;
  let differs: ReturnType<typeof difference> = null;
  if (official) {
    await draw(page, 0);
    shot = await page.screenshot(SHOT);
    differs = difference(shot, official);
    if (!differs) return;
  }

  // It differs, or there is none yet. A page that is drawn anew before it has settled is now and then a few pixels off
  // by one step of colour, so it is drawn a second time, in a new window that stands for a moment first. A real change
  // differs both times. A picture that is written is always the second drawing, never one that was taken too early.
  // One shot of each page, and that same shot is compared and written: a later shot of the same page is not always equal.
  if (!shot || !differs || writes || differs.count <= WOBBLE) {
    const context = await browser.newContext();
    const again = await context.newPage();
    await draw(again, SETTLE);
    shot = await again.screenshot(SHOT);
    await context.close();
    differs = official && difference(shot, official);
    if (official && !differs) {
      // On GitHub a line that starts like this is shown on the pull request.
      const loud = process.env.GITHUB_ACTIONS ? "::warning::" : "";
      console.log(`${loud}${info.project.name}/${name} needed a second drawing: the first was not the official picture, the second is.`);
      return;
    }
  }

  // Playwright writes a picture that is missing or updated, and reports a difference that it sees. Our count stands first.
  const words = differs ? `${name} is not the official picture. ${differs.words} Every pixel is counted here; Playwright leaves out the edges of shapes.` : name;
  expect(shot, words).toMatchSnapshot(name, { maxDiffPixels: 0, threshold: 0 });

  // Playwright is content, or has just written the picture. Now what it leaves out.
  if (!difference(shot, readFileSync(file))) return;
  if (writes) {
    writeFileSync(file, shot);
    console.log(`${file} is not the same to the pixel, writing actual.`);
    return;
  }
  const base = name.replace(/\.png$/, "");
  for (const [side, picture] of [["expected", readFileSync(file)], ["actual", shot]] as const) {
    const path = info.outputPath(`${base}-${side}.png`);
    writeFileSync(path, picture);
    info.attachments.push({ name: `${base}-${side}.png`, contentType: "image/png", path });
  }
  throw new Error(words);
}
