import { defineConfig } from "@playwright/test";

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
  reporter: [["list"]],
  // Text is drawn in greys on every machine. Left to itself, a machine with a setting for flat screens draws the edges
  // of letters in colours, and one without it does not: GitHub's machine and ours differed in 658 of 806 pictures by
  // that alone (#318). Hinting is left as the machine has it: switching it off was tried, changed nearly every picture,
  // was not needed, and made a chart's Arabic name measure wider than the chart had room for.
  use: { baseURL: "http://localhost:4173", launchOptions: { args: ["--disable-lcd-text"] } },
  // threshold 0: a pixel counts as different as soon as its colour differs at all. Playwright's default (0.2)
  // lets small colour changes pass. maxDiffPixels 0 (set in the test): no pixel may differ. Playwright still leaves
  // out what it takes for the smoothing of an edge, so screenshots/same-picture.ts compares every pixel as well.
  expect: { toHaveScreenshot: { animations: "disabled", caret: "hide", scale: "css", threshold: 0 } },
  projects: [
    { name: "desktop", use: { browserName: "chromium", viewport: { width: 1280, height: 800 } } },
    { name: "phone", use: { browserName: "chromium", viewport: { width: 390, height: 844 } } },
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
