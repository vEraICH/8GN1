import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { EASE, MOTION } from "./tokens";

/**
 * The motion scale now exists twice: as CSS variables, which every component reads, and
 * as numbers in tokens.ts, because dnd-kit configures its animations with millisecond values and a
 * CSS variable has nothing to resolve against there.
 *
 * A second copy of a token set is a slow-motion bug — someone retunes a duration in one file and the
 * board quietly keeps the old one. This is the guard that makes the copy safe: it reads theme.css
 * and fails if the two ever disagree.
 */
const css = readFileSync(join(__dirname, "styles/theme.css"), "utf8");

function cssValue(name: string): string {
  const match = css.match(new RegExp(`--${name}:\s*([^;]+);`));
  if (!match) throw new Error(`--${name} is not declared in theme.css`);
  return match[1]!.trim();
}

describe("motion tokens mirror theme.css", () => {
  it.each(Object.entries(MOTION))("--duration-%s is %ims in both", (name, ms) => {
    expect(cssValue(`duration-${name}`)).toBe(`${ms}ms`);
  });

  it("--ease-out matches", () => {
    expect(cssValue("ease-out")).toBe(EASE.out);
  });

  it("--ease-in-out matches", () => {
    expect(cssValue("ease-in-out")).toBe(EASE.inOut);
  });

  it("covers the whole scale — a token added to the CSS must be added here too", () => {
    const declared = [...css.matchAll(/--duration-([a-z]+):/g)].map((m) => m[1]);
    expect(new Set(declared)).toEqual(new Set(Object.keys(MOTION)));
  });
});
