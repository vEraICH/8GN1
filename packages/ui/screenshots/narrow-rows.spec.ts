import { join } from "node:path";
import { expect, type Page } from "@playwright/test";
import { test, twiceAsLarge } from "./large-text";
import type { Asked } from "./narrow-rows.page";

// A row of tabs that does not fit scrolls in its own place; a segmented control takes a second row (#616). Only a
// browser knows the sizes.
const drawn = `/@fs${join(import.meta.dirname, "narrow-rows.page.tsx")}`;
test.skip(({ viewport }) => viewport!.width < 640, "The file sets its own windows.");

const SIX = ["Overview", "Assignments", "Attachments", "Permissions", "Notifications", "History"];
const FOUR = SIX.slice(0, 4);

/** At the width of a phone, unless the test says another. A narrow window has the phone's areas to press. */
async function draw(page: Page, asked: Asked = {}, window = 390) {
  await page.setViewportSize({ width: window, height: 844 });
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from as string)) as typeof import("./narrow-rows.page")).draw(one as Asked), [drawn, asked] as const);
  await page.getByText("Words below the row.").waitFor({ state: "attached" });
  await page.evaluate(() => document.fonts.ready);
}
const change = (page: Page, next: object) => page.evaluate((n) => (window as unknown as { change: (next: object) => void }).change(n), next);
const choose = (page: Page, value: string) => page.evaluate((v) => (window as unknown as { choose: (value: string) => void }).choose(v), value);

const row = (page: Page) => page.locator('[role="tablist"]');
const control = (page: Page) => page.locator("[data-8gn1-segmented-control]");
const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const choice = (page: Page, name: string) => page.locator("[data-8gn1-segmented-button]", { hasText: name });

/** How far the page itself goes sideways and how far it has been scrolled. */
const page_ = (page: Page) => page.evaluate(() => ({ wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, x: scrollX, y: scrollY }));
/** The tabs that lie in the row, whole, to the half pixel. */
const inSight = (page: Page) =>
  row(page).evaluate((el) => {
    const frame = el.getBoundingClientRect();
    return [...el.children].filter((c) => c.getBoundingClientRect().left >= frame.left - 0.5 && c.getBoundingClientRect().right <= frame.right + 0.5).map((c) => c.textContent);
  });
const seen = (page: Page, name: string) => expect.poll(() => inSight(page)).toContain(name);
const scrolls = (page: Page, yes: boolean) => expect(row(page)).toHaveCount(1).then(() => expect.poll(() => row(page).evaluate((el) => el.hasAttribute("data-scrolls"))).toBe(yes));
/** A row that scrolls must not go up and down as well. */
const upAndDown = (page: Page) => row(page).evaluate((el) => el.scrollHeight - el.clientHeight);

test("tabs that fit stay as they were: no scrolling box, the line a border, each tab over it", async ({ page }) => {
  await draw(page, { names: ["One", "Two"] });
  await scrolls(page, false);
  expect(await row(page).evaluate((el) => [getComputedStyle(el).overflowX, getComputedStyle(el).borderBottomWidth, getComputedStyle(el).boxShadow, el.getAttribute("tabindex")])).toEqual(["visible", "1px", "none", null]);
  await expect(tab(page, "One")).toHaveCSS("margin-bottom", "-1px");
});

test("words of a label that can still break are no reason to scroll, as before", async ({ page }) => {
  await draw(page, { names: ["Team members", "Past projects", "Open tasks", "All files"] }, 390);
  await scrolls(page, false);
  expect((await page_(page)).wide).toBe(0);
});

for (const [where, rtl] of [["block", false], ["grid", false], ["flex", false], ["block", true]] as const) {
  test(`tabs too wide for a ${where}${rtl ? ", right to left" : ""}, scroll in their own place and the page does not`, async ({ page }) => {
    await draw(page, { in: where, rtl });
    await scrolls(page, true);
    expect(await page_(page)).toEqual({ wide: 0, x: 0, y: 0 });
    expect(await upAndDown(page)).toBe(0);
    await seen(page, "Overview");
    expect(await inSight(page)).not.toContain("History");
  });

  test(`tabs in a ${where}${rtl ? ", right to left" : ""}: the chosen last tab is in sight when the page opens, and only the row scrolls`, async ({ page }) => {
    await draw(page, { in: where, rtl, below: 1500, props: { defaultValue: "History" } });
    await seen(page, "History");
    expect(await page_(page)).toEqual({ wide: 0, x: 0, y: 0 });
  });

  test(`tabs in a ${where}${rtl ? ", right to left" : ""}: arrow keys, Home and End bring the tab into sight, its ring inside it`, async ({ page }) => {
    await draw(page, { in: where, rtl });
    await scrolls(page, true);
    await tab(page, "Overview").focus();
    for (const [key, name] of [["End", "History"], ["Home", "Overview"], [rtl ? "ArrowLeft" : "ArrowRight", "Assignments"], [rtl ? "ArrowLeft" : "ArrowRight", "Attachments"], [rtl ? "ArrowLeft" : "ArrowRight", "Permissions"], [rtl ? "ArrowLeft" : "ArrowRight", "Notifications"]] as const) {
      await page.keyboard.press(key);
      await expect(tab(page, name)).toBeFocused();
      await seen(page, name);
      await expect(tab(page, name)).toHaveCSS("outline-offset", "-2px");
      await expect(tab(page, name)).toHaveCSS("outline-style", "solid");
    }
    expect((await page_(page)).x).toBe(0);
  });
}

test("tabs: an arrow key to a tab that is half out of sight brings all of it in", async ({ page }) => {
  await draw(page);
  await scrolls(page, true);
  await tab(page, "Attachments").focus();
  await row(page).evaluate((el) => {
    const half = [...el.children].find((c) => c.textContent === "Permissions")!.getBoundingClientRect();
    el.scrollLeft += half.left + half.width / 2 - el.getBoundingClientRect().right;
  });
  expect(await inSight(page)).not.toContain("Permissions");
  await page.keyboard.press("ArrowRight");
  await seen(page, "Permissions");
});

for (const rtl of [false, true]) {
  test(`tabs: a chosen tab wider than the row shows where its words begin${rtl ? ", right to left" : ""}`, async ({ page }) => {
    await draw(page, { rtl, width: 200, names: ["A", "Datenschutzeinstellungen"], props: { defaultValue: "Datenschutzeinstellungen" } }, 1280);
    await scrolls(page, true);
    const off = () =>
      row(page).evaluate((el, right) => {
        const side = right ? "right" : "left";
        return Math.abs(el.lastElementChild!.getBoundingClientRect()[side] - el.getBoundingClientRect()[side]);
      }, rtl);
    // A row is scrolled by whole pixels.
    await expect.poll(off).toBeLessThanOrEqual(1);
  });
}

// A short last tab has an area to press that reaches out of it, and out of a row that is just wide enough.
test("tabs on a phone that only just fit, the last one short, do not scroll", async ({ page }) => {
  await draw(page, { names: ["Overview", "Tasks", "A"] });
  const wide = await row(page).evaluate((el) => el.lastElementChild!.getBoundingClientRect().right - el.firstElementChild!.getBoundingClientRect().left);
  // The box has 16 pixels of padding on each side.
  await change(page, { width: Math.ceil(wide) + 32 });
  await page.waitForTimeout(100);
  await scrolls(page, false);
});

test("tabs: a value set from outside comes into sight; a row a person has swiped stays where it is", async ({ page }) => {
  await draw(page);
  await choose(page, "Notifications");
  await seen(page, "Notifications");
  await row(page).evaluate((el) => (el.scrollLeft = 0));
  // The row is drawn again, with nothing new to show.
  await change(page, {});
  await page.waitForTimeout(100);
  expect(await row(page).evaluate((el) => el.scrollLeft)).toBe(0);
  // A count that arrives makes the labels wider.
  await change(page, { count: " (12)" });
  await page.waitForTimeout(100);
  expect(await row(page).evaluate((el) => el.scrollLeft)).toBe(0);
  await choose(page, "History");
  await expect.poll(() => row(page).evaluate((el) => el.scrollLeft)).toBeGreaterThan(50);
});

test("tabs: letters that become wider, as when a font arrives, keep the chosen tab in sight", async ({ page }) => {
  await draw(page, { props: { defaultValue: "History" } });
  await seen(page, "History");
  await page.addStyleTag({ content: "[role=tab] { letter-spacing: 3px }" });
  await page.waitForTimeout(100);
  expect(await inSight(page)).toContain("History");
});

test("tabs: the chosen tab is in sight in a row that is shown later", async ({ page }) => {
  await draw(page, { in: "shut", props: { defaultValue: "History" } });
  await page.waitForTimeout(100);
  await change(page, { open: true });
  await scrolls(page, true);
  await seen(page, "History");
});

test("tabs: a window that becomes narrower brings the chosen tab into sight, and a wider one lays the row as before", async ({ page }) => {
  await draw(page, { props: { defaultValue: "History" } }, 1000);
  await scrolls(page, false);
  await page.setViewportSize({ width: 390, height: 844 });
  await scrolls(page, true);
  await seen(page, "History");
  await page.setViewportSize({ width: 1000, height: 844 });
  await scrolls(page, false);
  await expect(tab(page, "History")).toHaveCSS("margin-bottom", "-1px");
});

test("tabs: long words in a narrow box on a desk, at the usual size, scroll too", async ({ page }) => {
  await draw(page, { width: 260, names: ["Notifications", "Permissions", "Attachments"] }, 1280);
  await scrolls(page, true);
  expect((await page_(page)).wide).toBe(0);
});

test("tabs: a row that runs downwards does not scroll sideways", async ({ page }) => {
  await draw(page, { props: { orientation: "vertical" } });
  await page.waitForTimeout(100);
  await scrolls(page, false);
});

// A dialog grows into place, and is drawn smaller than it is until then.
test("tabs: the chosen tab comes whole into sight in a box that is drawn at half its size", async ({ page }) => {
  await draw(page);
  await scrolls(page, true);
  await page.addStyleTag({ content: "body { transform: scale(0.5); transform-origin: 0 0 }" });
  await choose(page, "History");
  await seen(page, "History");
});

test("tabs in a row that scrolls, with forced colours: the line under the row is there, and the row goes sideways only", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari has no forced colours, and Playwright's WebKit draws none.");
  await page.emulateMedia({ forcedColors: "active" });
  await draw(page);
  await scrolls(page, true);
  await expect(row(page)).toHaveCSS("border-bottom-width", "1px");
  await expect(row(page)).toHaveCSS("border-bottom-style", "solid");
  expect(await upAndDown(page)).toBe(0);
});

test("tabs that run downwards beside a wide panel are not pushed under it", async ({ page }) => {
  await draw(page, { panel: 900, props: { orientation: "vertical" } }, 700);
  const [last, panel] = [(await tab(page, "Notifications").boundingBox())!, (await page.getByRole("tabpanel").boundingBox())!];
  expect(last.x + last.width).toBeLessThanOrEqual(panel.x + 0.5);
  expect(await tab(page, "Notifications").evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
});

test("tabs: a row that scrolls is no stop of the Tab key, also with every tab disabled", async ({ page }) => {
  await draw(page, { off: SIX });
  await scrolls(page, true);
  await page.getByText("Words above the row.").click();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.getAttribute("role") ?? "")).not.toBe("tablist");
});

test("tabs on a phone, in a row that scrolls: the whole of a tab's 44 pixels presses that tab", async ({ page }) => {
  await draw(page, { names: ["Log", ...SIX] });
  await scrolls(page, true);
  for (const name of ["Log", "Overview"]) {
    const box = (await tab(page, name).boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(43.9);
    for (const [x, y] of [[1, 1], [box.width - 1, 1], [1, box.height - 1], [box.width - 1, box.height - 1]] as const) {
      expect(await page.evaluate(([px, py]) => document.elementFromPoint(px!, py!)?.textContent, [box.x + x, box.y + y])).toBe(name);
    }
  }
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });
  test("tabs: a finger that begins on the row scrolls the page up and down, and the row sideways", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "Only Chromium lets a test move a finger.");
    await draw(page);
    await scrolls(page, true);
    const session = await page.context().newCDPSession(page);
    const box = (await tab(page, "Assignments").boundingBox())!;
    // Each move is sent by itself, as in dialog-body.spec.ts. `Input.synthesizeScrollGesture` sends none on Linux: the
    // page hears the finger go down and up, and nothing scrolls, also not a plain box.
    const swipe = async (byX: number, byY: number) => {
      const send = (type: "touchStart" | "touchMove" | "touchEnd", part?: number) =>
        session.send("Input.dispatchTouchEvent", { type, touchPoints: part === undefined ? [] : [{ x: Math.round(box.x + 20 + byX * part), y: Math.round(box.y + 20 + byY * part) }] });
      await send("touchStart", 0);
      for (let step = 1; step <= 8; step++) await send("touchMove", step / 8);
      await send("touchEnd");
    };
    await swipe(-150, 0);
    await expect.poll(() => row(page).evaluate((el) => el.scrollLeft)).toBeGreaterThan(50);
    expect((await page_(page)).x).toBe(0);
    await swipe(0, -200);
    await expect.poll(async () => (await page_(page)).y).toBeGreaterThan(50);
  });
});

// The segmented control.

/** Each choice: its row (from 0), and whether it lies whole in the control and its words whole in it. */
const choices = (page: Page) =>
  control(page).evaluate((el) => {
    const frame = el.getBoundingClientRect();
    const tops = [...new Set([...el.children].map((c) => (c as HTMLElement).offsetTop))];
    return [...el.children].map((c) => {
      const box = c.getBoundingClientRect();
      const inside = box.left >= frame.left - 0.5 && box.right <= frame.right + 0.5 && box.top >= frame.top - 0.5 && box.bottom <= frame.bottom + 0.5;
      // The words, not `scrollHeight`, which also counts the area to press.
      const range = document.createRange();
      range.selectNodeContents(c);
      const words = range.getBoundingClientRect();
      const worded = words.left >= box.left - 0.5 && words.right <= box.right + 0.5 && words.top >= box.top - 0.5 && words.bottom <= box.bottom + 0.5;
      return { row: tops.indexOf((c as HTMLElement).offsetTop), at: c.getAttribute("data-at") ?? "", whole: inside && worded };
    });
  });

test("a segmented control that fits stays as it was", async ({ page }) => {
  await draw(page, { kind: "segmented", names: ["Day", "Week", "Month"] });
  await expect(control(page)).not.toHaveAttribute("data-wraps");
  expect((await control(page).boundingBox())!.height).toBeCloseTo(35, 0);
  await expect(choice(page, "Day")).toHaveCSS("border-left-width", "0px");
  await expect(choice(page, "Week")).toHaveCSS("border-left-width", "1px");
  await expect(choice(page, "Week")).toHaveCSS("border-top-width", "0px");
  expect(await choice(page, "Week").getAttribute("data-at")).toBeNull();
});

for (const rtl of [false, true]) {
  test(`a segmented control too wide takes a second row${rtl ? ", right to left" : ""}: all in sight, each told its edges`, async ({ page }) => {
    await draw(page, { kind: "segmented", names: FOUR, rtl });
    await expect(control(page)).toHaveAttribute("data-wraps");
    expect((await page_(page)).wide).toBe(0);
    const all = await choices(page);
    expect(all.every((c) => c.whole)).toBe(true);
    expect(all.map((c) => c.row)).toEqual([0, 0, 0, 1]);
    expect(all.map((c) => c.at)).toEqual([rtl ? "top right" : "top left", "top", rtl ? "top left" : "top right", "bottom left right"]);
    // Each row is as high as the control was.
    expect((await control(page).boundingBox())!.height).toBeCloseTo(68, 0);
    // The corners of the frame, and no others.
    const corners = (name: string) => choice(page, name).evaluate((el) => (["TopLeft", "TopRight", "BottomRight", "BottomLeft"] as const).map((c) => getComputedStyle(el)[`border${c}Radius`] !== "0px"));
    expect(await corners("Overview")).toEqual(rtl ? [false, true, false, false] : [true, false, false, false]);
    expect(await corners("Assignments")).toEqual([false, false, false, false]);
    expect(await corners("Permissions")).toEqual([false, false, true, true]);
  });
}

test("a segmented control on two rows with forced colours: lines between, none at the left edge, the chosen one filled", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari has no forced colours, and Playwright's WebKit draws none.");
  await page.emulateMedia({ forcedColors: "active" });
  await draw(page, { kind: "segmented", names: FOUR, props: { defaultValue: "Permissions" } });
  await expect(control(page)).toHaveAttribute("data-wraps");
  const line = (name: string, side: "Left" | "Top") => choice(page, name).evaluate((el, s) => (getComputedStyle(el)[`border${s}Width`] === "0px" ? "none" : getComputedStyle(el)[`border${s}Color`]), side);
  const canvas = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(await line("Overview", "Left")).toBe(canvas);
  expect(await line("Assignments", "Left")).not.toBe(canvas);
  expect(await line("Permissions", "Top")).not.toBe(canvas);
  expect(await line("Overview", "Top")).toBe("none");
  const fill = (name: string) => choice(page, name).evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(await fill("Permissions")).not.toBe(await fill("Overview"));
});

test("a segmented control on two rows on a phone: the lower half of a choice in the first row presses that choice", async ({ page }) => {
  await draw(page, { kind: "segmented", names: FOUR });
  await expect(control(page)).toHaveAttribute("data-wraps");
  for (const name of FOUR) {
    const box = (await choice(page, name).boundingBox())!;
    for (const y of [2, box.height - 2]) {
      expect(await page.evaluate(([px, py]) => document.elementFromPoint(px!, py!)?.textContent, [box.x + box.width / 2, box.y + y])).toBe(name);
    }
  }
});

test("the smallest segmented control at compact density keeps its height, though its words are the taller", async ({ page }) => {
  await draw(page, { kind: "segmented", size: "xs", density: "compact", names: ["Day", "Week"] }, 1280);
  expect((await control(page).boundingBox())!.height).toBeCloseTo(18.75, 1);
});

// Beside words that can wrap, the control stays whole and they give way, as before the control could take two rows.
for (const [window, names] of [
  [700, ["Overview", "Assignments", "Attachments"]],
  [390, ["Day", "Week", "Month"]],
] as const) {
  test(`a segmented control beside a sentence at ${window} pixels stays on one row, and the words wrap`, async ({ page }) => {
    await draw(page, { kind: "segmented", in: "words", names: [...names] }, window);
    const words = page.getByText("Choose which of your tasks");
    // More than one line of words, so that something had to give way.
    expect((await words.boundingBox())!.height).toBeGreaterThan(30);
    await expect(control(page)).not.toHaveAttribute("data-wraps");
    expect((await page_(page)).wide).toBe(0);
  });
}

test("a segmented control wider than a flexible row by itself takes a second row, and is one row again when there is room", async ({ page }) => {
  await draw(page, { kind: "segmented", in: "flex", names: FOUR });
  await expect(control(page)).toHaveAttribute("data-wraps");
  expect((await page_(page)).wide).toBe(0);
  await page.setViewportSize({ width: 800, height: 844 });
  await expect(control(page)).not.toHaveAttribute("data-wraps");
  expect((await control(page).boundingBox())!.height).toBeCloseTo(35, 0);
  await expect(choice(page, "Assignments")).not.toHaveAttribute("data-at");
});

test("a segmented control and a button in a row with flex-wrap stay on the screen", async ({ page }) => {
  await draw(page, { kind: "segmented", in: "wraps", names: FOUR });
  await expect(control(page)).toHaveAttribute("data-wraps");
  expect((await page_(page)).wide).toBe(0);
});

// The limit, as segmented.md says it. In a row that cannot wrap, the control gives way to nothing beside it while it fits
// the row by itself, so the two together can be wider than the window. It was so before the control could take two rows.
test("a segmented control beside a button in a row without flex-wrap stays whole, and the row can leave the window", async ({ page }) => {
  await draw(page, { kind: "segmented", names: ["Day", "Week", "Month"] });
  const alone = (await control(page).boundingBox())!.width;
  // A box with room for the control and not for the button as well, and the box's own padding.
  await draw(page, { kind: "segmented", in: "beside", names: ["Day", "Week", "Month"], width: Math.ceil(alone) + 40 }, Math.ceil(alone) + 40);
  await expect(control(page)).not.toHaveAttribute("data-wraps");
  expect((await control(page).boundingBox())!.width).toBeCloseTo(alone, 1);
  expect((await page_(page)).wide).toBeGreaterThan(0);
});

// The page hears it as an error when what a size observer does changes the size of the thing it was called for.
test("a segmented control that goes from one row to two and back says no error, and is marked without a jump", async ({ page }) => {
  await page.addInitScript(() => {
    const at = window as unknown as { faults: string[] };
    at.faults = [];
    addEventListener("error", (event) => at.faults.push(event.message));
  });
  await draw(page, { kind: "segmented", names: ["Overview", "Tasks", "People"] });
  for (const width of [270, 390, 270, 390, 270]) {
    await page.setViewportSize({ width, height: 844 });
    await expect.poll(() => control(page).evaluate((el) => el.hasAttribute("data-wraps"))).toBe(width === 270);
  }
  expect(await page.evaluate(() => (window as unknown as { faults: string[] }).faults)).toEqual([]);
  // As a server draws it: not marked yet.
  const [marked, not] = await control(page).evaluate((el) => {
    const with_ = el.getBoundingClientRect().height;
    el.removeAttribute("data-wraps");
    return [with_, el.getBoundingClientRect().height];
  });
  expect(not).toBeCloseTo(marked!, 1);
});

test("a segmented control beside a button that fits does not break", async ({ page }) => {
  await draw(page, { kind: "segmented", in: "beside", names: ["Day", "Week", "Month"] });
  await expect(control(page)).not.toHaveAttribute("data-wraps");
});

test("a choice wider than a narrow box breaks its words and is not cut, at each size", async ({ page }) => {
  for (const size of ["xs", "lg"] as const) {
    await draw(page, { kind: "segmented", size, width: 160, names: ["Day", "Datenschutzeinstellungen"] }, 1280);
    await expect(control(page)).toHaveAttribute("data-wraps");
    expect((await choices(page)).every((c) => c.whole)).toBe(true);
    expect((await page_(page)).wide).toBe(0);
  }
});

// With the person's own larger text. WebKit cannot be set: there the root has the size the setting gives the theme.
test("twice as large text at 390 pixels: the tabs scroll to the chosen one, and the page does not", async ({ large }) => {
  const page = await large.page();
  await draw(page, { names: ["Overview", "Tasks", "People", "History"], props: { defaultValue: "History" } });
  await twiceAsLarge(page);
  await scrolls(page, true);
  await seen(page, "History");
  expect(await page_(page)).toEqual({ wide: 0, x: 0, y: 0 });
  expect(await upAndDown(page)).toBe(0);
});

test("twice as large text at 390 pixels: the segmented control takes a second row, all whole", async ({ large }) => {
  const page = await large.page();
  await draw(page, { kind: "segmented", names: ["Overview", "Tasks", "People", "History"] });
  await twiceAsLarge(page);
  await expect(control(page)).toHaveAttribute("data-wraps");
  expect((await choices(page)).every((c) => c.whole)).toBe(true);
  expect((await page_(page)).wide).toBe(0);
});

test("a text size changed under an open page: the control starts to wrap", async ({ large, page }) => {
  await draw(page, { kind: "segmented", names: ["Overview", "Tasks", "People"] }, 600);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(control(page)).not.toHaveAttribute("data-wraps");
  test.skip(!(await large.change(page)), "Firefox reads its setting only when it starts.");
  await twiceAsLarge(page);
  await expect(control(page)).toHaveAttribute("data-wraps");
});

// #689: with less movement asked for, the theme gives every element a transition of 0.01 ms, of every property, and a
// client may give the tabs one of their own. The size read right after the row started or stopped to scroll was then the
// size before, so it did the other, without end, until React took the whole page away.
for (const [who, motion, css] of [
  ["with less movement", "reduce", ""],
  ["with a client's own transition on the tabs", "no-preference", '[role="tab"] { transition: all 200ms }'],
  ["with less movement and a client's own transition", "reduce", '[role="tab"] { transition: all 200ms }'],
] as const)
  test(`tabs on a phone ${who}: a row that does not fit scrolls, and the page stays`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.emulateMedia({ reducedMotion: motion });
    await page.addInitScript((own) => document.addEventListener("DOMContentLoaded", () => (document.head.appendChild(document.createElement("style")).textContent = own)), css);
    await draw(page);
    await scrolls(page, true);
    await tab(page, "History").click();
    await expect(page.getByRole("tabpanel")).toHaveText("Panel History");
    await seen(page, "History");
    await change(page, { names: ["One", "Two"] });
    await scrolls(page, false);
    await change(page, { names: SIX });
    await scrolls(page, true);
    expect(errors).toEqual([]);
  });

// #689: stretched tabs share the row from nothing, and on a phone a tab that scrolls may be as narrow as 44 pixels. So
// the row that scrolled seemed to fit, stopped, did not fit, and so without end.
for (const [who, css] of [
  ["by a class", "@layer utilities { [role=tab] { flex: 1 } }"],
  ["by a rule of the client's own", "[role=tab] { flex: 1 }"],
] as const)
  test(`tabs on a phone, stretched ${who}: a row that does not fit scrolls, and the page stays`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript((own) => document.addEventListener("DOMContentLoaded", () => (document.head.appendChild(document.createElement("style")).textContent = own)), css);
    await draw(page);
    await scrolls(page, true);
    await change(page, { names: ["One", "Two"] });
    await scrolls(page, false);
    await change(page, { names: SIX });
    await scrolls(page, true);
    expect(errors).toEqual([]);
  });

// #689: a client's style can make a row fit only while it scrolls, as a grid of the list did. So a row that scrolls stops
// only when something changed from outside. The second style is made up to fit only while the row scrolls.
for (const [what, css] of [
  ["a list made a grid", "[role=tablist] { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr }"],
  ["a style that fits only while the row scrolls", "[role=tablist][data-scrolls] [role=tab] { font-size: 2px }"],
] as const)
  test(`tabs on a phone, ${what}: the row turns once and stays`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript((own) => document.addEventListener("DOMContentLoaded", () => (document.head.appendChild(document.createElement("style")).textContent = own)), css);
    await draw(page);
    await scrolls(page, true);
    const turns = (width: number) =>
      row(page).evaluate(async (el, to) => {
        let count = 0;
        const watch = new MutationObserver((all) => (count += all.length));
        watch.observe(el, { attributeFilter: ["data-scrolls"] });
        (window as unknown as { change: (next: object) => void }).change({ width: to });
        await new Promise((done) => setTimeout(done, 200));
        watch.disconnect();
        return count;
      }, width);
    expect(await turns(380)).toBeLessThanOrEqual(2);
    await scrolls(page, true);
    // No tab lies on the next one.
    const overlap = await row(page).evaluate((el) => [...el.children].some((tab, i, all) => i > 0 && tab.getBoundingClientRect().left < all[i - 1]!.getBoundingClientRect().right - 0.5));
    expect(overlap).toBe(false);
    await change(page, { names: ["One", "Two"] });
    await scrolls(page, false);
    expect(errors).toEqual([]);
  });

// #689: what gives way while a row scrolls is the client's layout, and not that the client hides the row: for a `Select`
// on a phone, or in print.
test("tabs that scroll can be hidden by the client, by a class and by the window's width", async ({ page }) => {
  await draw(page, { width: 350 }, 700);
  await scrolls(page, true);
  await page.addStyleTag({ content: "@layer utilities { .gone { display: none } @media (max-width: 500px) { [role=tablist] { display: none } } }" });
  await row(page).evaluate((el) => el.classList.add("gone"));
  await expect(row(page)).toBeHidden();
  await row(page).evaluate((el) => el.classList.remove("gone"));
  await expect(row(page)).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(row(page)).toBeHidden();
});
