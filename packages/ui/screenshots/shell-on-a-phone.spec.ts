import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";

// What only a browser can see of the shell on a phone: what lies on top, what stays in sight, where the focus is. The
// shell's own tests have no stylesheet. The page is a sample, without its picture.
test.skip(({ viewport }) => viewport!.width >= 640, "A phone only.");

const open = async (page: Page, sample: string) => {
  await page.goto(`/?component=shell&sample=${sample}&theme=light`);
  await expect(page.locator("[data-sample-ready]")).toBeVisible();
  // More than one window tall, so that it can scroll.
  await page.evaluate(() => void document.querySelector("main")!.appendChild(document.createElement("div")).style.setProperty("height", "2000px"));
};
const menuButton = (page: Page) => page.locator("header [aria-haspopup=dialog]");
const nav = (page: Page) => page.locator("dialog nav");
const calm = (page: Page) => page.evaluate(() => Promise.allSettled(document.querySelector("dialog")!.getAnimations({ subtree: true }).map((movement) => movement.finished)));
/** The top of the bar in the window, after the page was scrolled. */
const barAfter = async (page: Page) => {
  await page.evaluate(() => scrollTo(0, 700));
  return page.evaluate(() => Math.round(document.querySelector("header")!.getBoundingClientRect().top));
};

test("shell: the bar stays in sight only where it holds the menu button", async ({ page }) => {
  await open(page, "side");
  expect(await barAfter(page)).toBe(0);
  await expect(menuButton(page)).toBeVisible();
  await open(page, "noNavigation");
  expect(await barAfter(page)).toBe(-700);
  await expect(menuButton(page)).toBeHidden();
});

test("shell: the drawer lies over the page, stands still over it, and gives the focus back", async ({ page }) => {
  await open(page, "side");
  await expect(nav(page)).toBeHidden();
  await menuButton(page).click();
  await calm(page);
  await expect(nav(page)).toBeVisible();
  await page.mouse.move(370, 400);
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  // Beside it: closed, and what lies there was not pressed.
  await page.mouse.click(370, 400);
  await calm(page);
  await expect(nav(page)).toBeHidden();
  await expect(menuButton(page)).toBeFocused();
});

test("shell: the current place is in sight in a long navigation, not behind the account", async ({ page }) => {
  await open(page, "longNavigation");
  await page.evaluate(() => {
    document.querySelector("dialog [aria-current]")!.removeAttribute("aria-current");
    [...document.querySelectorAll("dialog nav a")].find((place) => place.textContent === "Tug crews")!.setAttribute("aria-current", "page");
  });
  await menuButton(page).click();
  await calm(page);
  const seen = await page.evaluate(() => {
    const place = document.querySelector("dialog [aria-current]")!;
    const box = place.getBoundingClientRect();
    return [box.top + 2, box.bottom - 2].map((y) => place.contains(document.elementFromPoint(box.left + 40, y)));
  });
  expect(seen).toEqual([true, true]);
});

test("shell: a double tap on the menu button opens the drawer and presses nothing in it", async ({ page }) => {
  await open(page, "side");
  const box = (await menuButton(page).boundingBox())!;
  await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2, { delay: 20 });
  await calm(page);
  await expect(nav(page)).toBeVisible();
  expect(new URL(page.url()).hash).toBe("");
});

test("shell: turned to a desk and back, the page scrolls and the focus is kept", async ({ page }) => {
  await open(page, "side");
  await menuButton(page).click();
  await page.setViewportSize({ width: 1100, height: 600 });
  await expect(page.getByRole("button", { name: "Fold the navigation" })).toBeFocused();
  await expect(nav(page)).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(menuButton(page)).toBeFocused();
  await expect(nav(page)).toBeHidden();
  expect(await barAfter(page)).toBe(0);
});

test("shell: a section opens in the drawer, and only a place closes the drawer", async ({ page }) => {
  await open(page, "sectionClosed");
  await menuButton(page).click();
  await calm(page);
  const section = page.getByRole("button", { name: "Berths", exact: true });
  const place = page.getByRole("link", { name: "South quay" });
  await expect(place).toBeHidden();
  await section.click();
  await calm(page);
  // Under the section's name, in a row of its own, and as tall as a finger needs.
  const [name, first, second] = (await Promise.all([section, page.getByRole("link", { name: "North quay" }), place].map((one) => one.boundingBox()))) as { x: number; y: number; width: number; height: number }[];
  expect(first!.y).toBeGreaterThanOrEqual(name!.y + name!.height);
  expect(second!.y).toBeGreaterThanOrEqual(first!.y + first!.height);
  for (const row of [name!, first!, second!]) expect(row.height).toBeGreaterThanOrEqual(44);
  await place.click();
  await calm(page);
  await expect(nav(page)).toBeHidden();
  await expect(menuButton(page)).toBeFocused();
});

for (const by of ["a press", "the Enter key"]) {
  test(`shell: made as narrow as a phone while a section's panel is open by ${by}, the focus is kept`, async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 700 });
    await open(page, "sectionsFolded");
    const section = page.getByRole("button", { name: "Berths", exact: true });
    // Chromium takes the focus before or after it tells of the new width, so once says nothing.
    for (let i = 0; i < 4; i++) {
      await (by === "a press" ? section.click() : section.press("Enter"));
      await expect(page.getByRole("group", { name: "Berths" })).toBeVisible();
      await page.setViewportSize({ width: 390, height: 700 });
      await expect(menuButton(page)).toBeFocused();
      await page.setViewportSize({ width: 1100, height: 700 });
      // The page hears of a new width a moment later. A key sent before that opens the section in place, not its panel.
      // The button that folds the navigation says when it has heard.
      await expect(page.getByRole("button", { name: "Open the navigation", exact: true })).toBeVisible();
      await expect(page.locator("[data-8gn1-popover-content]")).toHaveCount(0);
    }
  });
}

// A window that was opened from a section, and the window of the browser turned across 640 pixels while it is up: what had
// the focus may be hidden when the dialog sends it back (#496). Chromium, Firefox and WebKit each lose it in their own way.
const dialogs = `/@fs${join(import.meta.dirname, "shell-on-a-phone.page.tsx")}`;
const PHONE = 390;
const DESK = 1100;
const wide = async (page: Page, width: number) => {
  await page.setViewportSize({ width, height: 800 });
  // The page hears of it a moment later, after the stylesheet has. Under 640 the shell then leaves room below its bar.
  await expect.poll(() => page.evaluate(() => document.documentElement.style.scrollPaddingTop !== "")).toBe(width < 640);
};
const draw = async (page: Page, width: number, frame?: "top") => {
  await page.setViewportSize({ width, height: 800 });
  await page.goto("/");
  await page.evaluate(async ([from, frame]) => ((await import(from!)) as typeof import("./shell-on-a-phone.page")).draw(frame as "top" | undefined), [dialogs, frame] as const);
  await expect(page.getByRole("button", { name: "Add a ship" })).toBeAttached();
};
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const shutIt = async (page: Page) => {
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog[open]:not([data-8gn1-shell-drawer])")).toHaveCount(0);
};
const fold = (page: Page) => press(page, "Fold the navigation");
/** What the shell does after a window has left, it does a frame later. */
const later = (page: Page) => page.evaluate(() => new Promise<unknown>((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
const section = (page: Page) => page.getByRole("button", { name: /Berths$/ });

test("shell: a dialog from a section at a desk, the window made narrow: the focus goes to the menu button", async ({ page }) => {
  await draw(page, DESK);
  await press(page, "Add a berth");
  await wide(page, PHONE);
  // The page goes on changing behind the window.
  await page.evaluate(() => void document.body.appendChild(document.createElement("div")));
  await later(page);
  await shutIt(page);
  await expect(menuButton(page)).toBeFocused();
});

test("shell: a dialog from a section in the drawer, a wide window with a folded navigation: the focus goes to the section's name", async ({ page }) => {
  await draw(page, DESK);
  await fold(page);
  await wide(page, PHONE);
  await menuButton(page).click();
  await press(page, "Add a berth");
  await wide(page, DESK);
  await shutIt(page);
  await expect(section(page)).toBeFocused();
});

test("shell: a dialog from the panel of a folded section, the window made narrow: the focus goes to the menu button", async ({ page }) => {
  await draw(page, DESK);
  await fold(page);
  await section(page).click();
  await press(page, "Add a berth");
  await wide(page, PHONE);
  // Its panel is gone, and the dialog that was written in it.
  await expect(page.locator("dialog[open]:not([data-8gn1-shell-drawer])")).toHaveCount(0);
  await expect(menuButton(page)).toBeFocused();
});

test("shell: a dialog from a section in the drawer of a top frame, the window made wide: the focus goes to the section's name", async ({ page }) => {
  await draw(page, PHONE, "top");
  await menuButton(page).click();
  await press(page, "Add a berth");
  await wide(page, DESK);
  await shutIt(page);
  await expect(section(page)).toBeFocused();
});

test("shell: a dialog from the panel of a section of a top frame, the window made narrow: the focus goes to the menu button", async ({ page }) => {
  await draw(page, DESK, "top");
  await section(page).click();
  await press(page, "Add a berth");
  await wide(page, PHONE);
  await expect(page.locator("dialog[open]:not([data-8gn1-shell-drawer])")).toHaveCount(0);
  await expect(menuButton(page)).toBeFocused();
});

test("shell: a dialog from a section whose button is still seen in the wide window: the focus goes back to it", async ({ page }) => {
  await draw(page, PHONE);
  await menuButton(page).click();
  await press(page, "Add a berth");
  await wide(page, DESK);
  await shutIt(page);
  await expect(page.getByRole("button", { name: "Add a berth" })).toBeFocused();
});

// The way that the instructions advise. The place is pressed in the drawer, which shuts, and the menu button has the focus
// before the window opens.
test("shell: a dialog that stands outside the navigation, opened from the drawer, the window made wide: the focus goes to its place", async ({ page }) => {
  await draw(page, PHONE);
  await menuButton(page).click();
  await press(page, "Add a quay");
  await expect(page.getByRole("dialog", { name: "Add a quay" })).toBeVisible();
  await wide(page, DESK);
  await shutIt(page);
  await expect(page.getByRole("button", { name: "Add a quay" })).toBeFocused();
});

test("shell: a dialog from the navigation, and the app puts the focus into a frame when it closes: it stays there", async ({ page }) => {
  await draw(page, DESK);
  await page.getByRole("link", { name: "North quay" }).focus();
  await page.evaluate(() => document.dispatchEvent(new CustomEvent("quay", { detail: "away" })));
  await expect(page.getByRole("dialog", { name: "Add a quay" })).toBeVisible();
  await wide(page, PHONE);
  await shutIt(page);
  await later(page);
  await expect(page.locator("iframe")).toBeFocused();
});

test("shell: a dialog whose button gets no focus from the press, as in Safari: the focus goes to the menu button", async ({ page }) => {
  await draw(page, DESK);
  await page.evaluate(() => document.addEventListener("mousedown", (event) => event.preventDefault(), true));
  await press(page, "Add a berth");
  await wide(page, PHONE);
  await shutIt(page);
  await expect(menuButton(page)).toBeFocused();
});

test("shell: a window from the page whose button has gone, after the navigation had the focus: the shell leaves the focus alone", async ({ page }) => {
  await draw(page, DESK);
  await page.getByRole("link", { name: "North quay" }).click();
  await press(page, "Once");
  await wide(page, PHONE);
  await shutIt(page);
  await later(page);
  await expect(menuButton(page)).not.toBeFocused();
});

test("shell: a dialog with its button in the page, opened by a key in the navigation: it gives the focus to that button", async ({ page }) => {
  await draw(page, DESK);
  await page.getByRole("link", { name: "North quay" }).focus();
  await page.keyboard.press("s");
  await expect(page.getByRole("dialog", { name: "Add a ship" })).toBeVisible();
  await wide(page, PHONE);
  await shutIt(page);
  await later(page);
  await expect(page.getByRole("button", { name: "Add a ship" })).toBeFocused();
});

test("shell: a window of the app's own, which stays in the page when it is shut: the focus goes to the menu button", async ({ page }) => {
  await draw(page, DESK);
  await press(page, "Notes");
  await wide(page, PHONE);
  await shutIt(page);
  await expect(menuButton(page)).toBeFocused();
});
