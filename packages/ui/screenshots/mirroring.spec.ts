import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import type { Page as Drawn } from "./mirroring.page";

// One way to mirror a drawing (docs/design/0.2.0-foundations.md, part 7): each asks the theme's `--mirror`, which the
// nearest `dir` gives. So in each case only `<html>` says the page's direction, and a part may say another. Only a
// browser works the number out.
const drawn = `/@fs${join(import.meta.dirname, "mirroring.page.tsx")}`;

async function draw(page: Page, html: "ltr" | "rtl" | null, it: Drawn = {}) {
  const faults: string[] = [];
  page.on("pageerror", (error) => faults.push(error.message));
  page.on("console", (message) => message.type() === "error" && faults.push(message.text()));
  await page.goto("/");
  await page.evaluate(
    async ([from, one, dir]) => {
      if (dir) document.documentElement.dir = dir;
      ((await import(from)) as typeof import("./mirroring.page")).draw(one);
    },
    [drawn, it, html] as const,
  );
  return faults;
}
const style = (of: Locator, name: string) => of.evaluate((el, what) => getComputedStyle(el).getPropertyValue(what), name);

/** Each case: what `<html>` says, what a part around the drawings says, and whether they are mirrored. */
const CASES = [
  ["a page from left to right", "ltr", undefined, false],
  ["a page with no dir at all", null, undefined, false],
  ["a page from right to left", "rtl", undefined, true],
  ["a part from left to right in a page from right to left", "rtl", "ltr", false],
  ["a part from right to left in a page from left to right", "ltr", "rtl", true],
] as const;

for (const [name, html, part, mirrored] of CASES) {
  // Not mirrored is `1`, or `none` where a drawing asks for nothing: they look the same.
  const faces = async (of: Locator, what: string) => expect(await style(of, "scale"), what).toMatch(mirrored ? /^-1 1$/ : /^(1|none)$/);

  test(`mirroring, ${name}: the bars and the line of a sparkline`, async ({ page }) => {
    const faults = await draw(page, html, { part });
    await faces(page.getByRole("progressbar").first(), "progress");
    await faces(page.locator("[data-8gn1-workload]"), "workload");
    await faces(page.locator("[data-8gn1-loading-bar]"), "loading bar");
    await faces(page.locator('[data-8gn1-chart="kind=sparkline"] svg'), "sparkline");
    expect(faults).toEqual([]);
  });

  test(`mirroring, ${name}: the sign between two names, and the editor's lists`, async ({ page }) => {
    await draw(page, html, { part });
    const trail = page.getByRole("navigation", { name: "Breadcrumb" });
    await faces(trail.locator("li > svg"), "the sign between two names");
    for (const tool of ["Bulleted list", "Numbered list"]) await faces(page.getByRole("button", { name: tool }).locator("svg"), tool);
  });

  test(`mirroring, ${name}: the signs of a shell, and the arrow back`, async ({ page }) => {
    const phone = page.viewportSize()!.width < 640;
    await draw(page, html, { part, shell: true });
    const nav = page.locator('nav[aria-label="Main"]').locator("..");
    if (phone) {
      // Closed, the drawer stands just outside the side where the page begins.
      await expect.poll(() => style(nav, "translate")).toBe(mirrored ? "100%" : "-100%");
      await page.getByRole("button", { name: "Open the navigation" }).click();
    } else await faces(page.getByRole("button", { name: "Fold the navigation" }).locator("svg"), "the fold sign");
    await faces(page.locator("[data-8gn1-back]"), "the arrow back");
    const section = page.getByRole("button", { name: "Projects" });
    const arrow = section.locator("svg").last();
    // The chevron is drawn pointing down, and turned to point the way the page is read on.
    await expect.poll(() => style(arrow, "rotate")).toBe(mirrored ? "90deg" : "-90deg");
    await section.click();
    await expect.poll(() => style(arrow, "rotate")).toBe("0deg");
    if (!phone) return;
    // Open, it stands at that side.
    const edge = () => nav.evaluate((el, side) => Math.round(el.getBoundingClientRect()[side]), mirrored ? ("right" as const) : ("left" as const));
    await expect.poll(edge).toBe(mirrored ? page.viewportSize()!.width : 0);
  });
}
