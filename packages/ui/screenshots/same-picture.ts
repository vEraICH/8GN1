import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { expect, type Page, type TestInfo } from "@playwright/test";

// Holds a page to its official picture, pixel for pixel.
//
// Playwright's own comparison cannot do that. It leaves out every pixel it takes for the smoothing of an edge, before it
// counts, and it has no option to stop that: `threshold: 0` and `maxDiffPixels: 0` do not. A small change of a corner is
// only such pixels, so it passed, and `--update-snapshots` did not write the new picture either.
// Playwright still does the rest: a picture that is missing, one that is not still yet, and the report of a difference.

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

/** What differs between two pictures, in words, or null when every pixel has the same colour. */
export function difference(one: Buffer, other: Buffer): string | null {
  // The same browser writes the same pixels as the same file, so nearly always this is all there is to do.
  if (one.equals(other)) return null;
  const [a, b] = [read(one), read(other)];
  if (a.width !== b.width || a.height !== b.height) return `The size differs: ${a.width} by ${a.height}, and ${b.width} by ${b.height}.`;
  let count = 0;
  let [left, top, right, bottom] = [a.width, a.height, 0, 0];
  for (let y = 0; y < a.height; y++) {
    for (let x = 0; x < a.width; x++) {
      if (a.pixel(x, y) === b.pixel(x, y)) continue;
      count++;
      [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)];
    }
  }
  return count ? `${count} pixels differ, all between ${left},${top} and ${right},${bottom}.` : null;
}

export async function expectSamePicture(page: Page, name: string, info: TestInfo) {
  const file = info.snapshotPath(name, { kind: "screenshot" });
  const had = existsSync(file);
  let shot = had ? await page.screenshot(SHOT) : null;
  if (shot && !difference(shot, readFileSync(file))) return;

  await expect(page).toHaveScreenshot(name, { maxDiffPixels: 0, threshold: 0 });
  if (!had) return;

  // Playwright is content, or has just written the picture. Now without what it leaves out, once the page is still.
  let differs: string | null = null;
  for (let tries = 0; tries < 5; tries++) {
    const next = await page.screenshot(SHOT);
    differs = difference(next, readFileSync(file));
    if (!differs) return;
    const still = shot?.equals(next);
    shot = next;
    if (still) break;
  }
  if (info.config.updateSnapshots === "changed" || info.config.updateSnapshots === "all") {
    writeFileSync(file, shot!);
    console.log(`${file} is not the same to the pixel, writing actual.`);
    return;
  }
  const base = name.replace(/\.png$/, "");
  for (const [side, picture] of [["expected", readFileSync(file)], ["actual", shot!]] as const) {
    const path = info.outputPath(`${base}-${side}.png`);
    writeFileSync(path, picture);
    info.attachments.push({ name: `${base}-${side}.png`, contentType: "image/png", path });
  }
  throw new Error(`${name} is not the official picture. ${differs} They are at the edge of a shape, where Playwright's own comparison does not look.`);
}
