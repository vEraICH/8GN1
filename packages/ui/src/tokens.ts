/**
 * 8GN1 tokens. Structure lives here; skin (accent) comes from
 * the client's brand layer at runtime. Full CSS-variable theme sets live in styles/theme.css.
 * Density: 4/6/8px radii,
 * Inter Variable UI face. No monospace anywhere — numerics use
 * font-variant-numeric: tabular-nums.
 */
export const base = {
  radius: { sm: "4px", md: "6px", lg: "8px" },
  space: [0, 4, 8, 12, 16, 24, 32, 48, 64],
  font: {
    body: "'Inter Variable', Inter, ui-sans-serif, system-ui, sans-serif",
    display: "'Space Grotesk', ui-sans-serif, system-ui, sans-serif",
  },
} as const;

export type ThemeName = "light" | "dark" | "tower";
export const THEMES: readonly ThemeName[] = ["light", "dark", "tower"] as const;

/**
 * The motion scale as NUMBERS, for the one place a CSS variable cannot reach: a JavaScript library
 * that wants a duration in milliseconds. dnd-kit is the only consumer today — its drop and reorder
 * animations are configured with `{ duration, easing }` objects rather than classes, so a
 * `var(--duration-move)` has nothing to resolve against.
 *
 * styles/theme.css stays the source everything else reads. These mirror it, and motion-tokens.test.ts
 * fails if the two ever drift — which is the only thing that makes a second copy safe to keep.
 * Reach for these ONLY when handing a number to a library; in a component, use the class.
 */
export const MOTION = {
  press: 100,
  fast: 120,
  base: 160,
  move: 240,
} as const;

/** The easing curves as CSS strings, for the same reason and the same rule. */
export const EASE = {
  out: "cubic-bezier(0.23, 1, 0.32, 1)",
  inOut: "cubic-bezier(0.77, 0, 0.175, 1)",
} as const;

/**
 * Does this user ask for reduced motion?
 *
 * The global CSS reset in styles/theme.css owns this everywhere CSS can express it, and
 * new motion needs no per-component media query. This function is for the ONE thing that reset
 * provably cannot reach: a scroll requested from JavaScript that names its own `behavior`.
 *
 * CSSOM-View consults an element's computed `scroll-behavior` only when a script passes
 * `behavior: "auto"`. An explicit `behavior: "smooth"` performs a smooth scroll whatever the CSS
 * says — so the `scroll-behavior: auto !important` sitting in the reduced-motion block does NOT
 * govern `el.scrollTo({ behavior: "smooth" })`. The call has to ask first.
 *
 * That is worth stating plainly, because the two look redundant and are not: delete this check
 * believing the CSS has it covered and you silently reintroduce a WCAG 2.3.3 failure while the
 * stylesheet keeps looking like it is handling it. The Gantt shell's "Today" button is the only
 * consumer today.
 *
 * The alternative — put `scroll-behavior: smooth` on the scroller and pass `behavior: "auto"`, so
 * the CSS reset governs everything — was rejected: that same element takes direct
 * `el.scrollLeft = next` writes to re-anchor an in-flight zoom, and easing those would break the
 * anchor that keeps the reader oriented while the scale changes underneath them.
 *
 * One exported function rather than a `matchMedia` per call site, for exactly the reason MOTION is
 * a single export: a second hand-rolled copy is where two answers to one question start to drift.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
