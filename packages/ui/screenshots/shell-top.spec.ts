import { join } from "node:path";
import { expect, type Page } from "@playwright/test";
import { test, twiceAsLarge } from "./large-text";
import { expectFonts } from "./ready";
import { PHONE_QUERY } from "../src/lib/use-phone";
import { type Case, PLACES } from "./shell-top.page";

// What only a browser can say of the top frame: what fits in its row, where things stand, and where the focus goes when
// the row changes. The other tests make the widths up. No test says which places fit at a width: that is the font's, and
// it is not the same on every machine.
test.skip(({ viewport }) => viewport!.width < 640, "A phone has the drawer. What it gets is tried here too, in a narrow window.");

const drawn = `/@fs${join(import.meta.dirname, "shell-top.page.tsx")}`;
async function put(page: Page, it: Case, how: "draw" | "serve" = "draw", width = 700, height = 500) {
  await page.setViewportSize({ width, height });
  await page.goto("/");
  await page.evaluate(
    async ([from, one, by]) => ((await import(from)) as typeof import("./shell-top.page"))[by](one),
    [drawn, it, how] as const,
  );
  // Drawn, then in our fonts, then drawn again with them: a row measured in another font holds other places.
  await expect(page.locator("[data-8gn1-shell-nav]")).toBeAttached();
  await expectFonts(page);
  await settled(page);
}
/** Two frames: what measures sizes has heard of them. */
const settled = (page: Page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
const nav = (page: Page) => page.locator("[data-8gn1-shell-nav]");
const more = (page: Page) => page.locator("[data-8gn1-shell-more]");
const panel = (page: Page) => page.locator("[data-8gn1-shell-more-panel]");
const link = (page: Page, name: string) => page.getByRole("link", { name, exact: true });
const resize = async (page: Page, width: number) => {
  await page.setViewportSize({ width, height: 500 });
  await settled(page);
};

/** What is seen in the row, and whether anything is wrong with it. */
const row = (page: Page) =>
  nav(page).evaluate((el) => {
    const seen = (one: Element) => !one.closest("[data-8gn1-popover-content]") && getComputedStyle(one).visibility !== "hidden" && one.getClientRects().length > 0;
    const name = (one: Element) => (one.matches("a") ? one : one.querySelector("button"))!.textContent!;
    const places = [...el.querySelectorAll("[data-8gn1-shell-entry]")].filter(seen);
    // Everything that stands in the row, from left to right: nothing may lie on its neighbour.
    const boxes = [...el.querySelectorAll("[data-8gn1-shell-brand], [data-8gn1-shell-entry], [data-8gn1-shell-more], [data-8gn1-shell-nav-footer]")]
      .filter(seen)
      .map((one) => one.getBoundingClientRect())
      .sort((a, b) => a.left - b.left);
    return {
      places: places.map(name),
      height: el.getBoundingClientRect().height,
      wider: el.scrollWidth - el.clientWidth,
      scrolled: el.scrollLeft,
      overlaps: boxes.filter((box, i) => i > 0 && box.left < boxes[i - 1]!.right - 0.5).length,
      outside: boxes.filter((box) => box.left < -0.5 || box.right > el.getBoundingClientRect().right + 0.5 || Math.abs(box.top + box.height / 2 - el.getBoundingClientRect().height / 2) > 1).length,
    };
  });
const sound = { wider: 0, scrolled: 0, overlaps: 0, outside: 0 };
const places = async (page: Page) => (await row(page)).places;
const inMore = async (page: Page) => {
  await more(page).click();
  await expect(panel(page)).toBeVisible();
  const names = await panel(page).locator("a").allTextContents();
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  return names;
};

const TWENTY = Array.from({ length: 20 }, (_, i) => `Place ${i + 1}`);

test("shell top: at every width it is one row, and each place is in it or behind More, once", async ({ page }) => {
  await put(page, { places: TWENTY, current: "Place 14", section: 3, group: 9 }, "draw", 1280);
  const all = [...TWENTY.slice(0, 3), "Harbours", ...TWENTY.slice(3)];
  for (const width of [1280, 1100, 940, 800, 700, 640, 641, 700, 1280, 2200]) {
    await resize(page, width);
    await expect.poll(async () => ({ width, ...(await row(page)), places: undefined })).toEqual({ width, height: 52.5, ...sound, places: undefined });
    const inRow = await places(page);
    expect(inRow, `${width}`).toContain("Place 14");
    if (width === 2200) {
      expect(inRow).toEqual(all);
      await expect(more(page)).toBeHidden();
      continue;
    }
    const behind = await inMore(page);
    // The section's three stand under its heading.
    const there = inRow.includes("Harbours") ? behind : behind.filter((name) => !["North", "South", "East"].includes(name));
    expect([...inRow, ...there].filter((name) => name !== "Harbours").sort(), `${width}`).toEqual([...TWENTY].sort());
    expect(inRow.includes("Harbours"), `${width}`).toBe(!["North", "South", "East"].every((name) => behind.includes(name)));
  }
});

test("shell top: More comes at the width where one place no longer fits, not before", async ({ page }) => {
  await put(page, { current: "Today" }, "draw", 1280);
  const fits = async (width: number) => {
    await resize(page, width);
    return !(await more(page).isVisible());
  };
  let [low, high] = [640, 1280];
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (await fits(middle)) high = middle;
    else low = middle;
  }
  expect(await fits(high)).toBe(true);
  await expect.poll(() => places(page)).toEqual(PLACES);
  expect(await fits(low)).toBe(false);
  // They leave from the end: one, or two where "More" is wider than the last.
  const left = await places(page);
  expect(left).toEqual(PLACES.slice(0, left.length));
  expect([PLACES.length - 1, PLACES.length - 2]).toContain(left.length);
  await expect.poll(async () => ({ ...(await row(page)), places: undefined })).toEqual({ height: 52.5, ...sound, places: undefined });
});

test("shell top: the last place, when it is current, changes places with the last that fits", async ({ page }) => {
  await put(page, { current: "Reports" });
  await expect(more(page)).toBeVisible();
  const [inRow, behind] = [await places(page), await inMore(page)];
  // How many fit depends on how a system draws the letters: the first ones, then the current one, and the rest in More.
  expect(inRow.at(-1)).toBe("Reports");
  expect(inRow.length).toBeGreaterThan(2);
  expect([...inRow.slice(0, -1), ...behind]).toEqual(["Today", "Berths", "Arrivals", "Tides", "Tasks", "Repairs", "Files"]);
});

test("shell top: a place chosen from More comes into the row, and the focus is on More", async ({ page }) => {
  await put(page, { current: "Today" });
  await more(page).click();
  await link(page, "Reports").click();
  await expect.poll(async () => (await places(page)).at(-1)).toBe("Reports");
  const inRow = await places(page);
  expect(inRow).toEqual([...PLACES.slice(0, inRow.length - 1), "Reports"]);
  await expect(panel(page)).toHaveCount(0);
  await expect(more(page)).toBeFocused();
  await expect(link(page, "Reports")).toHaveAttribute("aria-current", "page");
  await expect(link(page, "Reports")).toHaveCount(1);
});

test("shell top: the Tab key meets the places in the row, More, and the account, each once", async ({ page }) => {
  await put(page, { current: "Arrivals" });
  await expect(more(page)).toBeVisible();
  const walk = async (times: number) => {
    const met: string[] = [];
    for (let i = 0; i < times; i++) {
      await page.keyboard.press("Tab");
      met.push(await page.evaluate(() => document.activeElement!.textContent!));
    }
    return met;
  };
  const inRow = await places(page);
  expect(await walk(inRow.length + 4)).toEqual(["Skip to content", "HHarbour", ...inRow, "More", "MLMara Lindholm"]);
  // The same for a screen reader: what has left the row is not in it.
  await expect(nav(page).getByRole("link")).toHaveCount(inRow.length + 2);
  await more(page).focus();
  await page.keyboard.press("Enter");
  await expect(panel(page)).toBeFocused();
  const behind = await panel(page).locator("a").allTextContents();
  expect(await walk(behind.length + 1)).toEqual([...behind, "MLMara Lindholm"]);
  await expect(panel(page)).toHaveCount(0);
});

test("shell top: More stays right while the window changes, and goes when all fit", async ({ page }) => {
  await put(page, { current: "Today" }, "draw", 770);
  await more(page).click();
  await expect(panel(page)).toBeVisible();
  const behind = () => panel(page).locator("a").allTextContents();
  const first = await behind();
  expect(first).toEqual(PLACES.slice(-first.length));
  // Narrower by more than a place is wide.
  await resize(page, 645);
  await expect.poll(async () => (await behind()).length).toBeGreaterThan(first.length);
  const then = await behind();
  expect(then).toEqual(PLACES.slice(-then.length));
  await expect(panel(page)).toBeFocused();
  const under = async () => {
    const [button, box] = [(await more(page).boundingBox())!, (await panel(page).boundingBox())!];
    return [box.y >= button.y + button.height, Math.abs(box.x - button.x) < 1 || box.x + box.width > 650];
  };
  await expect.poll(under).toEqual([true, true]);
  await resize(page, 1280);
  await expect(panel(page)).toHaveCount(0);
  await expect(more(page)).toBeHidden();
  // The focus was on More, which is gone: it is on a place, and the row has not been scrolled for it.
  await expect(link(page, "Reports")).toBeFocused();
  await resize(page, 700);
  await expect(more(page)).toBeVisible();
  await expect(panel(page)).toHaveCount(0);
  await expect.poll(async () => (await row(page)).scrolled).toBe(0);
});

test("shell top: places in elements of the app's own leave no gaps behind", async ({ page }) => {
  await put(page, { places: TWENTY, current: "Place 14", wrapped: true });
  await expect(more(page)).toBeVisible();
  const [last, button] = [(await link(page, "Place 14").boundingBox())!, (await more(page).boundingBox())!];
  expect(button.x - last.x - last.width).toBeLessThan(8);
  // As many places as without them.
  const wrapped = await places(page);
  await put(page, { places: TWENTY, current: "Place 14" });
  await expect.poll(() => places(page)).toEqual(wrapped);
});

test("shell top: a menu and a dialog open from a place behind More, and give the focus back", async ({ page }) => {
  await put(page, { current: "Today", opens: true });
  const change = panel(page).getByRole("button", { name: "Change" });
  await more(page).click();
  await change.click();
  await expect(page.getByRole("menuitem", { name: "North harbour" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(change).toBeFocused();
  await panel(page).getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("button", { name: "Keep" })).toBeFocused();
  await expect(panel(page)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(more(page)).toBeFocused();
  // It says so, and opens again at the first press.
  await expect(more(page)).toHaveAttribute("aria-expanded", "false");
  expect(await inMore(page)).toContain("Tipped");
  // Back in the row, each still opens its own, beside itself.
  await resize(page, 1280);
  const place = page.getByRole("button", { name: "Change" });
  await place.click();
  const [button, menu] = [(await place.boundingBox())!, page.getByRole("menu")];
  await expect.poll(async () => Math.abs((await menu.boundingBox())!.x + (await menu.boundingBox())!.width / 2 - button.x - button.width / 2)).toBeLessThan(120);
});

test("shell top: a place taken from the list while it has the focus in More leaves it in More", async ({ page }) => {
  await put(page, { current: "Today" }, "draw", 645);
  await more(page).click();
  await panel(page).getByRole("link", { name: "Reports" }).focus();
  const before = await panel(page).getByRole("link").allTextContents();
  await page.evaluate(
    async ([from, one]) => ((await import(from)) as typeof import("./shell-top.page")).draw(one),
    [drawn, { current: "Today", places: PLACES.slice(0, -1) }] as const,
  );
  await expect(panel(page).getByRole("link")).toHaveText(before.slice(0, -1));
  await expect(panel(page)).toBeFocused();
});

test("shell top: a row that was hidden is measured when it is shown", async ({ page }) => {
  await put(page, { places: [] });
  await page.evaluate(() => (document.body.lastElementChild as HTMLElement).style.setProperty("display", "none"));
  await page.evaluate(
    async ([from, one]) => ((await import(from)) as typeof import("./shell-top.page")).draw(one),
    [drawn, { places: TWENTY }] as const,
  );
  await page.evaluate(() => (document.body.lastElementChild as HTMLElement).style.removeProperty("display"));
  await expect(more(page)).toBeVisible();
  await expect.poll(async () => (await row(page)).wider).toBe(0);
});

test("shell top: in a low window the panel of More scrolls inside the window", async ({ page }) => {
  await put(page, { places: TWENTY }, "draw", 700, 150);
  await more(page).click();
  const last = panel(page).getByRole("link", { name: "Place 20" });
  await last.focus();
  await expect(last).toBeInViewport({ ratio: 0.9 });
  const box = (await panel(page).boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(150);
});

test("shell top: what has the focus and leaves the row gives it to More", async ({ page }) => {
  await put(page, { current: "Today" }, "draw", 770);
  await expect(more(page)).toBeVisible();
  await link(page, (await places(page)).at(-1)!).focus();
  await resize(page, 645);
  await expect(more(page)).toBeFocused();
});

test("shell top: a section opens under its name, and its panel goes when the section goes behind More", async ({ page }) => {
  await put(page, { current: "Today", section: 5 }, "draw", 1280);
  const button = page.getByRole("button", { name: "Harbours" });
  const section = page.getByRole("group", { name: "Harbours" });
  await button.click();
  await expect(section.getByRole("link")).toHaveText(["North", "South", "East"]);
  // It grows into its place.
  await page.evaluate(() => Promise.all(document.getAnimations().map((movement) => movement.finished.catch(() => undefined))));
  const [name, box] = [(await button.boundingBox())!, (await section.boundingBox())!];
  expect(box.y).toBeGreaterThanOrEqual(name.y + name.height);
  expect(Math.abs(box.x - name.x)).toBeLessThan(1);
  await resize(page, 645);
  await expect(section).toHaveCount(0);
  await expect(more(page)).toBeFocused();
  await more(page).click();
  await expect(panel(page).getByRole("group", { name: "Harbours" }).getByRole("link")).toHaveText(["North", "South", "East"]);
  await page.keyboard.press("Escape");
  await resize(page, 1280);
  await expect(button).toHaveAttribute("aria-expanded", "false");
});

test("shell top: a section that holds the current place stays in the row, in its colour", async ({ page }) => {
  await put(page, { current: "South", section: 8 });
  await expect.poll(() => places(page)).toContain("Harbours");
  const colour = (name: string) => nav(page).getByText(name, { exact: true }).evaluate((el) => getComputedStyle(el).color);
  expect(await colour("Harbours")).not.toBe(await colour("Today"));
});

for (const [what, it] of [
  ["left to right", { current: "Reports", section: 2, group: 4 }],
  ["right to left", { current: "Reports", section: 2, group: 4, dir: "rtl" }],
  ["with less room around everything", { current: "Reports", section: 2, group: 4, compact: true }],
  ["with names too long for it", { brand: "Harbour of the Northern Lights and Seas", places: ["A very long name of a place that goes on and on and on", "Tides", "Tasks"], current: "A very long name of a place that goes on and on and on", account: "Maximiliane Bartholomew-Lindholm" }],
  ["with names too long for it, the current place in a section", { brand: "Harbour of the Northern Lights and Seas", places: ["Today", "Tides"], current: "South", section: 1, account: "Maximiliane Bartholomew-Lindholm" }],
  ["without an account", { current: "Reports", account: null }],
] satisfies [string, Case][]) {
  test(`shell top: one sound row ${what}`, async ({ page }) => {
    for (const width of [640, 700, 900]) {
      await put(page, it, "draw", width);
      await expect.poll(async () => ({ width, ...(await row(page)), places: undefined })).toEqual({ width, height: "compact" in it ? 45 : 52.5, ...sound, places: undefined });
      const now = await places(page);
      expect(now.length, `${width}`).toBeGreaterThan(0);
      // The current place is there, and is not cut to nothing: a short name is whole, a long one keeps room to be told.
      const current = it.current!.length > 8 || it.section === 1 ? 75 : 60;
      const at = it.section === 1 ? page.getByRole("button", { name: "Harbours" }) : link(page, it.current!);
      expect((await at.boundingBox())!.width, `${width}`).toBeGreaterThanOrEqual(current);
    }
  });
}

const openNavigation = (page: Page) => page.getByRole("button", { name: "Open the navigation" });

// With text twice as large the line between phone and desk, `sm`, lies at 1280 pixels. So a window 900 wide takes the phone's
// form, and at 1280 the row is still a row.
const CASE: Case = { current: "Tides", section: 2 };
/** The case, for a person who has the setting on: under the open page where the engine can change it, else drawn again. */
async function twice(page: Page, large: { change: (open: Page) => Promise<boolean>; page: () => Promise<Page> }, width: number) {
  await put(page, CASE, "draw", width);
  if (!(await large.change(page))) await put((page = await large.page()), CASE, "draw", width);
  await twiceAsLarge(page);
  return page;
}

test("shell top: with the text twice as large it is one row where the window is wide enough", async ({ page, large }) => {
  await put(page, CASE, "draw", 1280);
  const before = await places(page);
  const at = await twice(page, large, 1280);
  await expect.poll(async () => (await places(at)).length).toBeLessThan(before.length);
  await expect.poll(async () => ({ ...(await row(at)), places: undefined, height: undefined })).toEqual({ ...sound, places: undefined, height: undefined });
  expect(await places(at)).toContain("Tides");
  await expect(openNavigation(at)).toBeHidden();
});

test("shell top: with the text twice as large a window 900 wide has the drawer, and it holds every place", async ({ large, browserName }) => {
  test.skip(browserName === "webkit", "the setting cannot be made there, and a written root size does not move the breakpoints");
  // The person has the setting on when the page comes. A change under an open page was not heard by the code here until
  // the window changed: the browser sent no event for its media query.
  const at = await large.page();
  await put(at, CASE, "draw", 900);
  await twiceAsLarge(at);
  await openNavigation(at).click();
  await expect(at.getByRole("button", { name: "Close the navigation" })).toBeVisible();
  const section = at.getByRole("button", { name: "Harbours" });
  if ((await section.getAttribute("aria-expanded")) !== "true") await section.click();
  for (const name of [...PLACES, "North", "South", "East", "Mara Lindholm"]) {
    const place = nav(at).getByRole("link", { name, exact: name !== "Mara Lindholm" });
    await place.scrollIntoViewIfNeeded();
    await expect(place, name).toBeInViewport({ ratio: 0.95 });
  }
  await expect(more(at)).toBeHidden();
});

// The code asks what `sm` asks. Were the two ever apart, a page would be laid out as a phone and think it is a desk.
test("shell top: the code and the stylesheet say phone at the same widths, 639 yes and 640 no", async ({ page, browserName }) => {
  await page.goto("/");
  // In a frame of its own, also drawn half as large again: that is how a width with a fraction comes, as in a zoomed window.
  // An engine may round it, and then both sides must round the same way. Not in WebKit: in a frame drawn larger its
  // stylesheet and its matchMedia disagree with each other.
  const asked = await page.evaluate(async ([query, zooms]) => {
    const frame = document.body.appendChild(document.createElement("iframe"));
    frame.style.border = "0";
    frame.srcdoc = "<style>@media (width >= 40rem) { html { --wide: yes } }</style>";
    await new Promise((done) => (frame.onload = done));
    const view = frame.contentWindow!;
    const found = [];
    for (const zoom of zooms) {
      for (const width of [638, 639, 639.5, 639.98, 640, 640.5, 641]) {
        frame.style.zoom = zoom;
        frame.style.width = `${width}px`;
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        found.push({ zoom, width, code: view.matchMedia(query).matches, sheet: view.getComputedStyle(view.document.documentElement).getPropertyValue("--wide").trim() !== "yes" });
      }
    }
    return found;
  }, [PHONE_QUERY, browserName === "webkit" ? ["1"] : ["1", "1.5"]] as const);
  for (const { zoom, width, code, sheet } of asked) expect(code, `${width} at ${zoom}`).toBe(sheet);
  expect(asked.filter((one) => one.zoom === "1" && (one.width === 639 || one.width === 640)).map((one) => one.code)).toEqual([true, false]);
  for (const [width, phone] of [[639, true], [640, false]] as const) {
    await put(page, CASE, "draw", width);
    await expect(openNavigation(page), `${width}`).toBeVisible({ visible: phone });
  }
});

test("shell top: places that grow wider by themselves, as when a font comes late, are measured again", async ({ page }) => {
  await put(page, { current: "Today" }, "draw", 1280);
  await expect.poll(async () => (await places(page)).length).toBe(8);
  // Nothing else changes size: not the row, not the window.
  await page.addStyleTag({ content: "[data-8gn1-shell-entry] { letter-spacing: 1.2em }" });
  await expect.poll(async () => (await places(page)).length).toBeLessThan(8);
  await expect.poll(async () => ({ ...(await row(page)), places: undefined })).toEqual({ height: 52.5, ...sound, places: undefined });
});

test("shell top: what the app has put in the row is measured again when it grows by itself", async ({ page }) => {
  await put(page, { current: "Today", own: true }, "draw", 1000);
  await expect.poll(async () => (await places(page)).length).toBe(8);
  // As a picture that comes late.
  await page.evaluate(() => (document.getElementById("own")!.style.width = "300px"));
  await expect(more(page)).toBeVisible();
  await expect.poll(async () => ({ ...(await row(page)), places: undefined })).toEqual({ height: 52.5, ...sound, places: undefined });
});

test("shell top: what the app has put in a group stays in the row when the group's places have left", async ({ page }) => {
  await put(page, { current: "Today", own: true, group: 5 }, "draw", 640);
  await expect(more(page)).toBeVisible();
  expect(await inMore(page)).toEqual(expect.arrayContaining(["Repairs", "Files", "Reports"]));
  await expect(page.getByRole("button", { name: "Add" })).toBeVisible();
});

test("shell top: a place that opens a popover stays in the row, and the popover stands under it", async ({ page }) => {
  for (const group of [undefined, 6]) {
    await put(page, { places: TWENTY, current: "Place 14", filter: true, group });
    const button = page.getByRole("button", { name: "Filter" });
    await expect(more(page)).toBeVisible();
    await button.click();
    await expect(page.getByRole("button", { name: "Only mine" })).toBeFocused();
    const [at, box] = [(await button.boundingBox())!, page.locator("[data-8gn1-popover-content]")];
    await expect.poll(async () => (await box.boundingBox())!.y - at.y - at.height).toBeGreaterThanOrEqual(0);
    await expect.poll(async () => Math.abs((await box.boundingBox())!.x + (await box.boundingBox())!.width / 2 - at.x - at.width / 2)).toBeLessThan(5);
    await page.keyboard.press("Escape");
    await expect(button).toBeFocused();
    expect(await inMore(page)).not.toContain("Filter");
  }
});

test("shell top: before the code runs, nothing is seen between the account and the edge of the window", async ({ page }) => {
  for (const dir of [undefined, "rtl"] as const) {
    await put(page, { places: TWENTY, dir }, "serve", 1000);
    expect((await row(page)).wider).toBeGreaterThan(0);
    const there = await page.evaluate((rtl) => Boolean(document.elementFromPoint(rtl ? 3 : innerWidth - 3, 22)!.closest("[data-8gn1-shell-nav-footer]")), dir === "rtl");
    expect(there, dir).toBe(true);
  }
});

test("shell top: a row from a server is one row, and nothing moves when its code runs, but what goes behind More", async ({ page }) => {
  await put(page, { current: "Today", section: 2 }, "serve");
  const stands = () =>
    page.evaluate(() =>
      [...document.querySelectorAll("[data-8gn1-shell-brand], [data-8gn1-shell-entry], [data-8gn1-shell-nav-footer], [data-8gn1-shell-nav], [data-8gn1-shell-bar], [data-8gn1-shell-main]")].map((el) => {
        const box = el.getBoundingClientRect();
        return [box.x, box.y, box.width, box.height].map(Math.round).join(" ");
      }),
    );
  await expect(nav(page)).toBeVisible();
  const before = await stands();
  expect((await row(page)).height).toBe(52.5);
  expect((await row(page)).wider).toBeGreaterThan(0);
  await expect(more(page)).toHaveCount(0);
  await page.evaluate(() => (window as unknown as { wake: () => void }).wake());
  await expect(more(page)).toBeVisible();
  // Every part, the places behind More too, is measured before and after: only those may have moved.
  const after = await stands();
  const left = await nav(page).evaluate((el) => [...el.querySelectorAll("[data-8gn1-shell-entry]")].map((one) => one.hasAttribute("data-8gn1-shell-over")));
  const same = before.map((box, i) => box === after[i]);
  // The nav, the brand, then the places and sections in order, then the foot, the bar and the page.
  expect(same).toEqual([true, true, ...left.map((gone) => !gone), true, true, true]);
});

test("shell top: in a window as narrow as a phone there is the drawer and nothing of the row", async ({ page }) => {
  await put(page, { current: "Reports", section: 2 });
  await expect(more(page)).toBeVisible();
  await more(page).focus();
  await resize(page, 390);
  const open = page.getByRole("button", { name: "Open the navigation" });
  await expect(open).toBeFocused();
  await expect(nav(page)).toBeHidden();
  await open.click();
  await expect(page.getByRole("dialog").getByRole("link")).toHaveCount(10);
  await expect(page.getByRole("dialog").getByRole("button", { name: "Harbours" })).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("[data-8gn1-shell-more], [data-8gn1-shell-over], [data-more]")).toHaveCount(0);
  await link(page, "Files").focus();
  await resize(page, 700);
  // It is behind More in the row.
  await expect(more(page)).toBeFocused();
  await expect.poll(() => places(page)).toContain("Reports");
  // And from inside the panel of More, which a phone does not have.
  await more(page).click();
  await panel(page).getByRole("link", { name: "Files" }).focus();
  await resize(page, 390);
  await expect(open).toBeFocused();
});

/** For each place in the row with a count: the room from its name to the count, and from the count to the next name.
 *  Measured between the letters, as a person sees it. */
const counts = (page: Page) =>
  nav(page).evaluate((el) => {
    const letters = (one: Node) => {
      const range = document.createRange();
      range.selectNodeContents(one);
      return range.getBoundingClientRect();
    };
    const between = (a: DOMRect, b: DOMRect) => Math.max(b.left - a.right, a.left - b.right);
    const shown = [...el.querySelectorAll("[data-8gn1-shell-nav-item]")].filter((one) => !one.closest("[data-8gn1-popover-content], [data-8gn1-shell-nav-footer]") && getComputedStyle(one).visibility !== "hidden");
    return shown.flatMap((one, i) => {
      const [name, count] = one.querySelectorAll(":scope > span");
      const next = shown[i + 1]?.querySelector(":scope > span");
      return count && next ? [{ place: name!.textContent, own: Math.round(between(letters(name!), letters(count))), next: Math.round(between(letters(count), letters(next))) }] : [];
    });
  });

for (const { name, query } of [
  { name: "comfortable", query: "sample=top" },
  { name: "compact", query: "sample=top&density=compact" },
  { name: "right to left", query: "sample=top&dir=rtl" },
  { name: "behind More", query: "sample=topMore" },
  { name: "beside a section", query: "sample=topSection" },
]) {
  test(`a count stands by its own place, ${name}`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 500 });
    await page.goto(`/?component=shell&${query}&theme=light`);
    if (name === "right to left") await page.evaluate(() => (document.documentElement.dir = "rtl"));
    await expectFonts(page);
    await settled(page);
    for (const figures of [null, "128"]) {
      if (figures) {
        await nav(page).evaluate((el, text) => el.querySelectorAll("[data-8gn1-shell-nav-item] > span:nth-of-type(2)").forEach((count) => (count.textContent = text)), figures);
        await settled(page);
      }
      const seen = await counts(page);
      if (name === "comfortable") console.log("ROOM", figures ?? "as it is", JSON.stringify(seen));
      // The section's row has its places behind the section: a count is in the row only where a place is.
      if (name !== "beside a section") expect(seen.length).toBeGreaterThan(0);
      for (const { place, own, next } of seen) expect(own, `${place}: ${own} to its count, ${next} on to the next`).toBeLessThanOrEqual(next / 2);
    }
  });
}

test("a count stays by its name where a place has more room than its words", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.goto("/?component=shell&sample=top&theme=light");
  await expectFonts(page);
  await settled(page);
  const wide = await link(page, "Arrivals 12").evaluate((el) => {
    (el as HTMLElement).style.width = "220px";
    const [name, count] = el.querySelectorAll(":scope > span");
    return count!.getBoundingClientRect().left - name!.getBoundingClientRect().right;
  });
  expect(wide).toBeLessThanOrEqual(12);
});

test("behind More a count still stands at the far end of its line", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 500 });
  await page.goto("/?component=shell&sample=top&theme=light");
  await expectFonts(page);
  await settled(page);
  await more(page).click();
  const item = panel(page).locator("[data-8gn1-shell-nav-item]").filter({ has: page.locator(":scope > span:nth-of-type(2)") }).first();
  const end = await item.evaluate((el) => el.getBoundingClientRect().right - el.querySelector(":scope > span:nth-of-type(2)")!.getBoundingClientRect().right);
  // The padding of the line, and no more.
  expect(end).toBeLessThanOrEqual(9);
});
