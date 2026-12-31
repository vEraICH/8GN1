import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { buildAsAClient } from "./built/build.mjs";
import { toldApart } from "./told-apart";

// Every other test draws our sources on the dev server. A client gets the packed package, and their own build rewrites
// its CSS: Vite's own settings write `:dir(rtl)` as a list of languages, and then bars filled from the wrong side in a
// client's app while every test here was green (#594, #600). So this page is built as a client builds it, once, and
// asked what a build can break.
// One worker, and so one build. A test that fails does not stop the ones after it.
test.describe.configure({ mode: "default" });

let folder: string | undefined;
let built: string;
test.beforeAll(() => {
  // Asked here and not above: a skip outside comes after this, and the phone would build for nothing.
  test.skip(test.info().project.use.viewport!.width < 640, "One width is enough: the build is the same.");
  test.setTimeout(60_000);
  folder = mkdtempSync(join(tmpdir(), "8gn1-client-"));
  built = buildAsAClient(folder);
});
test.afterAll(() => folder && rmSync(folder, { recursive: true, force: true }));

async function open(page: Page, query = "") {
  await page.route("http://client.test/**", (route) => {
    const { pathname } = new URL(route.request().url());
    return route.fulfill({ path: join(built, pathname === "/" ? "index.html" : pathname) });
  });
  await page.goto(`http://client.test/${query}`);
  await expect(page.locator("[data-at=page]")).toBeVisible();
}

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const style = (it: Locator, name: string) => it.evaluate((el, of) => getComputedStyle(el).getPropertyValue(of), name);

/** How far a bar's fill stands from each end of its track, in pixels. */
const ends = (track: Locator, fill: string) =>
  track.evaluate((el, of) => {
    const room = el.getBoundingClientRect();
    const full = el.querySelector(of)!.getBoundingClientRect();
    return { left: Math.max(room.left, full.left) - room.left, right: room.right - Math.min(room.right, full.right) };
  }, fill);

/** The bars and the avatars of one part begin at this side. */
async function beginsAt(page: Page, at: string, side: "left" | "right") {
  const other = side === "left" ? "right" : "left";
  const part = page.locator(`[data-at=${at}]`);
  for (const [name, fill] of [["progress", ":scope > div"], ["workload", ":scope > div > div"]] as const) {
    const found = await ends(part.locator(`[data-8gn1-${name}]`), fill);
    expect(found[side], `${at} ${name}: from the ${side}`).toBeLessThan(2);
    expect(found[other], `${at} ${name}: not from the ${other}`).toBeGreaterThan(50);
  }
  // Not mirrored is `1`, or `none` where a drawing asks for nothing: they look the same.
  expect(await style(part.locator("[data-8gn1-loading-bar]"), "scale"), `${at} loading bar`).toMatch(side === "right" ? /^-1 1$/ : /^(1|none)$/);
  const [first, last] = await part.locator("[data-8gn1-avatar-stack] [data-8gn1-avatar]").evaluateAll((all) => [all[0]!, all.at(-1)!].map((el) => el.getBoundingClientRect().left));
  expect(side === "left" ? first! < last! : first! > last!, `${at} avatars: the first at the ${side}`).toBe(true);
}

test("in a page from left to right, a part from right to left begins at the right", async ({ page }) => {
  await open(page);
  await beginsAt(page, "page", "left");
  await beginsAt(page, "rtl", "right");
  await beginsAt(page, "ltr", "left");
});

test("in a page from right to left, a part from left to right begins at the left", async ({ page }) => {
  await open(page, "?dir=rtl");
  await beginsAt(page, "page", "right");
  await beginsAt(page, "rtl", "right");
  await beginsAt(page, "ltr", "left");
  // The mark between two places points the way the page is read.
  expect(await style(page.locator("[data-8gn1-breadcrumbs] li svg").first(), "scale")).toBe("-1 1");
});

// The signs ask the theme's number, `--mirror`. A build that writes the theme's two rules, or a value worked out with the
// number, in another way would show here: the arrow back was not mirrored in a client's build (#590).
for (const [name, query, mirrored] of [
  ["a page from left to right", "?screen=shell", false],
  ["a page from right to left", "?screen=shell&dir=rtl", true],
  ["a part from left to right in a page from right to left", "?screen=shell&dir=rtl&part=ltr", false],
  ["a part from right to left in a page from left to right", "?screen=shell&part=rtl", true],
] as const) {
  test(`the arrow back and the signs of a shell, ${name}`, async ({ page }) => {
    await open(page, query);
    const scale = mirrored ? /^-1 1$/ : /^(1|none)$/;
    expect(await style(page.locator("[data-8gn1-back]"), "scale"), "the arrow back").toMatch(scale);
    expect(await style(page.locator("[data-8gn1-breadcrumbs] li > svg"), "scale"), "the sign between two names").toMatch(scale);
    expect(await style(button(page, "Fold the navigation").locator("svg"), "scale"), "the fold sign").toMatch(scale);
    expect(await style(button(page, "Projects").locator("svg").last(), "rotate"), "a closed section's chevron").toBe(mirrored ? "90deg" : "-90deg");
    // The drawer of a phone, closed: it stands just outside the side where the page begins.
    await page.setViewportSize({ width: 390, height: 800 });
    await expect.poll(() => style(page.locator('nav[aria-label="Main"]').locator(".."), "translate")).toBe(mirrored ? "100%" : "-100%");
  });
}

test("both themes, on the page and on a part", async ({ page }) => {
  const colours = () => page.evaluate(() => ["body", "[data-at=dark]"].map((at) => getComputedStyle(document.querySelector(at)!).backgroundColor));
  await open(page);
  const [light, part] = await colours();
  await open(page, "?theme=dark");
  const [dark] = await colours();
  expect(dark).not.toBe(light);
  expect(part).toBe(dark);
});

test("both densities", async ({ page }) => {
  await open(page);
  const height = async (name: string) => (await button(page, name).boundingBox())!.height;
  expect(await height("Compact")).toBeCloseTo(30, 0);
  expect(await height("Comfortable")).toBeCloseTo(35, 0);
});

test("a pressed button is told from one that is not, where the system forces its colours", async ({ page }) => {
  test.skip(test.info().project.use.browserName === "webkit", "Safari has no forced colours.");
  await page.emulateMedia({ forcedColors: "active" });
  await open(page);
  expect(await toldApart(button(page, "On"), button(page, "Off"))).toBe(true);
});

/** The panel is open, just under or over its button, and whole in the window. */
async function standsBy(page: Page, trigger: string, panel: Locator) {
  await button(page, trigger).click();
  await expect(panel).toBeVisible();
  await panel.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
  const [at, its] = [(await button(page, trigger).boundingBox())!, (await panel.boundingBox())!];
  const gap = Math.max(its.y - (at.y + at.height), at.y - (its.y + its.height));
  expect(gap, `${trigger}: beside its button`).toBeGreaterThanOrEqual(0);
  expect(gap, `${trigger}: close to it`).toBeLessThan(12);
  expect(its.x, `${trigger}: in the window`).toBeGreaterThanOrEqual(0);
  expect(its.x + its.width, `${trigger}: in the window`).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(Math.min(at.x + at.width, its.x + its.width) - Math.max(at.x, its.x), `${trigger}: over its button`).toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
}

for (const query of ["", "?dir=rtl"]) {
  test(`a panel and a menu open by their buttons, and a window in the middle${query && ", from right to left"}`, async ({ page }) => {
    await open(page, query);
    await standsBy(page, "Panel", page.getByRole("dialog", { name: "About the berth" }));
    await standsBy(page, "Menu", page.getByRole("menu"));
    await button(page, "Window").click();
    const window = page.getByRole("dialog", { name: "Berth plan" });
    await window.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    const its = (await window.boundingBox())!;
    expect(its.x + its.width / 2).toBeCloseTo(page.viewportSize()!.width / 2, 0);
    expect(its.y).toBeGreaterThan(0);
  });
}

// These classes are written in `src/lib`, not beside a component. The theme has to name that folder for Tailwind too.
test("a menu has its own width, its padding and its closing movement", async ({ page }) => {
  await open(page);
  await button(page, "Menu").click();
  const menu = page.getByRole("menu");
  await expect(menu).toBeVisible();
  // 48 steps and one of 4.375 pixels.
  expect(await style(menu, "min-width")).toBe("210px");
  expect(await style(menu, "padding-left")).toBe("4.375px");
  expect(await style(menu, "transition-duration")).toBe("0.12s");
});

test("a class that the client adds counts", async ({ page }) => {
  await open(page);
  const own = button(page, "The client's own size");
  const box = (await own.boundingBox())!;
  // 48 and 12 steps of 4.375 pixels.
  expect(box.width).toBeCloseTo(210, 0);
  expect(box.height).toBeCloseTo(52.5, 0);
  expect(await style(own, "border-top-left-radius")).toBe("0px");
  expect(await style(own, "padding-left")).toBe("35px");
});

// Our classes with `:where` count for nothing, so that a client's own class wins; those with `:has` say what a part
// looks like around another. A build that writes them otherwise can turn that round, or drop them.
test("our classes with :where and :has stand after the client's build", async ({ page }) => {
  await open(page);
  expect(await style(page.locator("label", { has: page.getByRole("radio", { name: "South" }) }), "opacity")).toBe("0.5");
  await button(page, "Window").click();
  const footer = page.locator("[data-8gn1-dialog-footer]");
  await expect(footer).toBeVisible();
  // The client's `justify-start` over our `justify-end`: the first button begins where the footer's room does.
  const fromStart = await footer.evaluate((el) => el.querySelector("button")!.getBoundingClientRect().left - el.getBoundingClientRect().left - Number.parseFloat(getComputedStyle(el).paddingLeft));
  expect(Math.abs(fromStart)).toBeLessThan(2);
  expect(await style(button(page, "Keep"), "max-width")).toBe("100%");
  expect(await style(button(page, "Keep"), "text-align")).toBe("center");
  expect(await style(button(page, "Keep"), "white-space")).toBe("normal");
  expect(await style(button(page, "Save"), "max-width"), "the client's class over ours on a button").toBe("175px");
});

// The message of a Field reaches a plug-in's editor by a React context. With two copies of the context, one the app's and
// one the plug-in's, nothing would be said and nothing would fail: only the packed packages can show that there is one.
test("the message of a Field is heard with the Markdown plug-in's editor, in both modes", async ({ page }) => {
  await open(page, "?screen=editor");
  const words = page.getByRole("textbox", { name: "Words" });
  for (const box of ["div.ProseMirror#words", "textarea#words"]) {
    await expect(page.locator(box)).toBeVisible();
    await expect(words).toHaveAccessibleDescription("Write something.");
    await expect(words).toHaveAttribute("aria-invalid", "true");
    if (box.startsWith("div")) await button(page, "Markdown (MD)").click();
  }
});
