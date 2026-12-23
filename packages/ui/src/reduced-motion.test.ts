import { afterEach, describe, expect, it, vi } from "vitest";
import { prefersReducedMotion } from "./tokens";

/**
 * The global CSS reset owns reduced motion everywhere CSS can express it. This
 * helper exists for the one place it provably cannot reach — a JavaScript scroll that names its own
 * `behavior` — and these tests pin the two things that would quietly break it: answering the wrong
 * question, and throwing where there is no browser.
 */
const realMatchMedia = window.matchMedia;

afterEach(() => {
  Object.defineProperty(window, "matchMedia", { value: realMatchMedia, configurable: true, writable: true });
  vi.restoreAllMocks();
});

function stubMatchMedia(matches: boolean) {
  const spy = vi.fn((query: string) => ({ matches, media: query }) as MediaQueryList);
  Object.defineProperty(window, "matchMedia", { value: spy, configurable: true, writable: true });
  return spy;
}

describe("prefersReducedMotion", () => {
  it("is true when the OS asks for reduced motion", () => {
    stubMatchMedia(true);
    expect(prefersReducedMotion()).toBe(true);
  });

  it("is false when it does not", () => {
    stubMatchMedia(false);
    expect(prefersReducedMotion()).toBe(false);
  });

  it("asks the reduce query, not some near-miss spelling", () => {
    const spy = stubMatchMedia(true);
    prefersReducedMotion();
    expect(spy).toHaveBeenCalledWith("(prefers-reduced-motion: reduce)");
  });

  // jsdom has matchMedia; a server render does not. The helper is imported by client components that
  // still get rendered on the server, so returning false beats throwing — motion is the default, and
  // the first client frame corrects it.
  it("returns false rather than throwing where matchMedia does not exist", () => {
    Object.defineProperty(window, "matchMedia", { value: undefined, configurable: true, writable: true });
    expect(() => prefersReducedMotion()).not.toThrow();
    expect(prefersReducedMotion()).toBe(false);
  });
});
