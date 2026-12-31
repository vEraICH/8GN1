import { defineConfig } from "@playwright/test";

// The browser tests are of two kinds, and on GitHub each kind has jobs of its own (BROWSER_PART, set in check.yml).
// A picture test is one whose name ends in "/ light" or "/ dark": it holds a page to an official picture. Every other
// test asks how a page behaves. They run side by side, so that one run says both.
// The file must be named here too: a new file fails the run until somebody writes that it holds pictures.
// With BROWSER_PART unset, everything runs.
//
// The behaviour tests also run in Safari's or Firefox's engine, on GitHub and on a machine that has it installed:
//   BROWSER_ENGINE=webkit pnpm -C packages/ui exec playwright test      (or firefox)
// Call `playwright test` and not `pnpm screenshots`: that script lets a run with no test pass. Pictures are Chromium's alone.
const PICTURES = /(^| )(samples|shell-section)\.spec\.ts .* \/ (light|dark)$/;
const part = process.env.BROWSER_PART;
const engine = process.env.BROWSER_ENGINE;
// TEMPORARY, undone before the merge: which processor draws GitHub's pictures.
if (process.env.CI && !process.env.TEST_WORKER_INDEX) {
  const cpu = (await import("node:fs")).readFileSync("/proc/cpuinfo", "utf8");
  console.log("CPU", /model name\s*:\s*(.*)/.exec(cpu)?.[1], "|", /flags\s*:\s*(.*)/.exec(cpu)?.[1]?.split(" ").filter((f) => /^(avx|fma|sse4)/.test(f)).join(" "));
}
if (engine && engine !== "webkit" && engine !== "firefox") throw new Error(`BROWSER_ENGINE is webkit or firefox, not "${engine}".`);
// In another engine a run that finds no test is a mistake in the command, and must not be taken for a pass.
if (engine && process.argv.includes("--pass-with-no-tests")) throw new Error("With BROWSER_ENGINE, run `playwright test`: --pass-with-no-tests is not allowed.");
const browserName = (engine || "chromium") as "chromium" | "webkit" | "firefox";

export default defineConfig({
  testDir: "./screenshots",
  testMatch: "*.spec.ts",
  // Baselines are kept per operating system: text is drawn slightly differently
  // on each, so an image made on one machine is only compared on the same kind.
  // For the screenshot match (`pnpm screenshots:match`), MATCH_DIR names another folder: the pictures
  // rendered from the source package, which are never committed.
  snapshotPathTemplate: process.env.MATCH_DIR
    ? `${process.env.MATCH_DIR}/{projectName}/{arg}{ext}`
    : "{testDir}/__screenshots__/{platform}/{projectName}/{arg}{ext}",
  fullyParallel: true,
  forbidOnly: true,
  ...((part === "behaviour" || engine) && { grepInvert: PICTURES }),
  ...(part === "pictures" && { grep: PICTURES }),
  reporter: [["list"]],
  // Text is drawn in greys on every machine. Left to itself, a machine with a setting for flat screens draws the edges
  // of letters in colours, and one without it does not: GitHub's machine and ours differed in 658 of 806 pictures by
  // that alone (#318). Hinting is left as the machine has it: switching it off was tried, changed nearly every picture,
  // was not needed, and made a chart's Arabic name measure wider than the chart had room for.
  // Every picture is drawn whole: else Chromium keeps some pixels of an earlier frame, and a picture depends on it (#530).
  // An arc in an SVG path (the `A` command) is worked out with the mathematics of the machine, whose last digit differs
  // from one system to the next, and then a pixel on the edge can too. A pie's slices are curves for that reason (#563).
  // A bar's rounded corners are not such a path: CSS clips them (`inset(… round …)`, from --corner). `clip-path: path()`
  // takes no var(), so curves would leave the theme's corners behind. Whether the clip can differ the same way is not
  // proven, and no picture is near an edge (#569). If one differs by a pixel in a corner, look here first.
  // The two switches are Chromium's: WebKit does not start with them (#543).
  use: { baseURL: "http://localhost:4173", launchOptions: { args: engine ? [] : ["--disable-lcd-text", "--disable-partial-raster"] } },
  // threshold 0: a pixel counts as different as soon as its colour differs at all. Playwright's default (0.2)
  // lets small colour changes pass. maxDiffPixels 0 (set in the test): no pixel may differ. Playwright still leaves
  // out what it takes for the smoothing of an edge, so screenshots/same-picture.ts compares every pixel as well.
  expect: { toHaveScreenshot: { animations: "disabled", caret: "hide", scale: "css", threshold: 0 } },
  projects: [
    { name: "desktop", use: { browserName, viewport: { width: 1280, height: 800 } } },
    { name: "phone", use: { browserName, viewport: { width: 390, height: 844 } } },
  ],
  webServer: {
    command: "vite --config screenshots/vite.config.ts",
    url: "http://localhost:4173",
    // Each run starts a server of its own, and stops when the port is taken. A server that was left behind may draw
    // the code of another folder, and the run would compare that. SCREENSHOTS_REUSE=1 takes the one that runs, for a
    // person who draws one sample many times. A match run never does: its two renders need two different servers.
    reuseExistingServer: Boolean(process.env.SCREENSHOTS_REUSE) && !process.env.MATCH_DIR,
  },
});
