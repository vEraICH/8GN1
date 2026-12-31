import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import type { Case } from "./one-press.page";

// One press beside closes one thing, the upper one (#598). The browser closes its own popovers on any press outside, so
// only a real browser can say: run it in WebKit and Firefox too. A finger does not hover and ends differently from a
// mouse, so each case is pressed with both.
const drawn = `/@fs${join(import.meta.dirname, "one-press.page.tsx")}`;

async function draw(page: Page, it: Case) {
  const faults: string[] = [];
  page.on("pageerror", (error) => faults.push(error.message));
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./one-press.page")).draw(one), [drawn, it] as const);
  return faults;
}
const panel = (page: Page, name: string) => page.getByRole("dialog", { name, exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const menu = (page: Page) => page.getByRole("menu", { name: "Orders" });
const list = (page: Page) => page.getByRole("listbox");
const told = (page: Page) => page.locator("output");
/** What a browser would still tell has come. */
const quiet = (page: Page) => page.waitForTimeout(150);

type How = "mouse" | "finger";
/** A press on an empty place, low on the page, away from every panel. */
async function beside(page: Page, how: How) {
  const at = { x: 8, y: page.viewportSize()!.height - 8 };
  if (how === "mouse") await page.mouse.click(at.x, at.y);
  else await page.touchscreen.tap(at.x, at.y);
  await quiet(page);
}
const press = async (page: Page, name: string, how: How) => {
  await (how === "mouse" ? button(page, name).click() : button(page, name).tap());
  await quiet(page);
};

for (const how of ["mouse", "finger"] as const) {
  test.describe(how, () => {
    test.use({ hasTouch: how === "finger" });

    test(`one press beside: the menu closes and the popover stays (${how})`, async ({ page }) => {
      const faults = await draw(page, { inside: "menu" });
      await press(page, "Filters", how);
      await press(page, "Sort", how);
      await expect(menu(page)).toBeVisible();
      await beside(page, how);
      await expect(menu(page)).toHaveCount(0);
      await expect(panel(page, "Filters")).toBeVisible();
      await expect(told(page)).toHaveText("filters true, menu true, menu false");
      // Nothing was chosen, and the focus is not pulled back.
      expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
      await beside(page, how);
      await expect(panel(page, "Filters")).toHaveCount(0);
      await expect(told(page)).toHaveText("filters true, menu true, menu false, filters false");
      expect(faults).toEqual([]);
    });

    test(`one press beside: the inner popover closes and the outer stays (${how})`, async ({ page }) => {
      await draw(page, { inside: "popover" });
      await press(page, "Filters", how);
      await press(page, "Shade", how);
      await beside(page, how);
      await expect(panel(page, "Shades")).toHaveCount(0);
      await expect(panel(page, "Filters")).toBeVisible();
      await expect(told(page)).toHaveText("filters true, inner true, inner false");
      await beside(page, how);
      await expect(panel(page, "Filters")).toHaveCount(0);
      await expect(told(page)).toHaveText("filters true, inner true, inner false, filters false");
    });

    test(`one press beside: the list of a combobox closes and the popover stays (${how})`, async ({ page }) => {
      await draw(page, { inside: "list" });
      await press(page, "Filters", how);
      await page.getByRole("combobox", { name: "Country" }).press("ArrowDown");
      await expect(list(page)).toBeVisible();
      await quiet(page);
      await beside(page, how);
      await expect(list(page)).toHaveCount(0);
      await expect(panel(page, "Filters")).toBeVisible();
      // Firefox tells a combobox `false` twice after a tap, also on a page without a popover. That is its own fault.
      await expect(told(page)).toHaveText(/^filters true, list true, list false(, list false)?$/);
      await beside(page, how);
      await expect(panel(page, "Filters")).toHaveCount(0);
      await expect(told(page)).toHaveText(/^filters true, list true(, list false)+, filters false$/);
    });

    test(`one press beside: three deep, one at a time (${how})`, async ({ page }) => {
      await draw(page, { inside: "deep" });
      await press(page, "Filters", how);
      await press(page, "Shade", how);
      await press(page, "Sort", how);
      await beside(page, how);
      await expect(menu(page)).toHaveCount(0);
      await expect(panel(page, "Shades")).toBeVisible();
      await expect(panel(page, "Filters")).toBeVisible();
      await beside(page, how);
      await expect(panel(page, "Shades")).toHaveCount(0);
      await expect(panel(page, "Filters")).toBeVisible();
      await beside(page, how);
      await expect(panel(page, "Filters")).toHaveCount(0);
      await expect(told(page)).toHaveText("filters true, inner true, menu true, menu false, inner false, filters false");
    });

    test(`one press beside: the browser's calendar closes and the popover stays (${how})`, async ({ page, browserName }) => {
      await draw(page, { inside: "date" });
      await press(page, "Filters", how);
      const field = page.getByLabel("Due", { exact: true });
      await (how === "mouse" ? field.click() : field.tap());
      await expect.poll(() => field.evaluate((el) => el.matches(":open"))).toBe(true);
      await quiet(page);
      await beside(page, how);
      // Safari's engine goes on saying that it is open after a tap. The next tap must close the popover all the same.
      if (browserName !== "webkit") expect(await field.evaluate((el) => el.matches(":open"))).toBe(false);
      await expect(panel(page, "Filters")).toBeVisible();
      await beside(page, how);
      await expect(panel(page, "Filters")).toHaveCount(0);
      await expect(told(page)).toHaveText("filters true, filters false");
    });

    test(`one press beside: a menu that came after the popover opened (${how})`, async ({ page }) => {
      const faults = await draw(page, { inside: "late menu" });
      await press(page, "Filters", how);
      await expect(button(page, "Sort")).toBeVisible();
      await quiet(page);
      // Becoming one that stays does not take the focus away, and nobody is told of it.
      await expect(page.getByRole("textbox", { name: "Search" })).toBeFocused();
      await expect(told(page)).toHaveText("filters true");
      await press(page, "Sort", how);
      await beside(page, how);
      await expect(menu(page)).toHaveCount(0);
      await expect(panel(page, "Filters")).toBeVisible();
      await expect(told(page)).toHaveText("filters true, menu true, menu false");
      expect(faults).toEqual([]);
    });

    // What scrolls is a stop of the Tab key, so that the keys reach it. It is no control all the same.
    for (const [around, stop, words] of [
      ["page", "main", "Line 25 of many."],
      ["table", "[data-8gn1-table-frame]", "Boat number 2"],
      ["body", "[data-8gn1-dialog-body]", "Line 14 of many."],
    ] as const)
      test(`one press beside, on words in what scrolls, ${around}: the menu closes and the popover stays (${how})`, async ({ page }) => {
        test.skip(around === "page" && page.viewportSize()!.width < 640, "under 640 pixels the document scrolls, and the page is no stop");
        await draw(page, { inside: "menu", around });
        await expect(page.locator(stop)).toHaveAttribute("tabindex", "0");
        await press(page, "Filters", how);
        await press(page, "Sort", how);
        await expect(menu(page)).toBeVisible();
        const at = (await page.getByText(words, { exact: true }).boundingBox())!;
        const on = async () => {
          if (how === "mouse") await page.mouse.click(at.x + 2, at.y + at.height / 2);
          else await page.touchscreen.tap(at.x + 2, at.y + at.height / 2);
          await quiet(page);
        };
        await on();
        await expect(menu(page)).toHaveCount(0);
        await expect(panel(page, "Filters")).toBeVisible();
        await expect(told(page)).toHaveText("filters true, menu true, menu false");
        await on();
        await expect(panel(page, "Filters")).toHaveCount(0);
        await expect(told(page)).toHaveText("filters true, menu true, menu false, filters false");
      });

    test(`one press beside: in a dialog, menu, then popover, then dialog (${how})`, async ({ page }) => {
      await draw(page, { inside: "menu", around: "dialog" });
      await press(page, "Filters", how);
      await press(page, "Sort", how);
      await beside(page, how);
      await expect(menu(page)).toHaveCount(0);
      await expect(panel(page, "Filters")).toBeVisible();
      await beside(page, how);
      await expect(panel(page, "Filters")).toHaveCount(0);
      await expect(panel(page, "Rename it")).toBeVisible();
      await expect(told(page)).toHaveText("filters true, menu true, menu false, filters false");
    });

    test(`one press beside: in the drawer, the menu, then the popover (${how})`, async ({ page }) => {
      test.skip(page.viewportSize()!.width >= 640, "a drawer is a phone's");
      await draw(page, { inside: "menu", around: "drawer" });
      await press(page, "Open the navigation", how);
      const drawer = page.locator("[data-8gn1-shell-drawer]");
      await expect(drawer).toHaveAttribute("open", "");
      await page.waitForTimeout(400);
      await press(page, "Filters", how);
      await press(page, "Sort", how);
      // Beside the drawer's panel, on the shade.
      const shade = async () => {
        const at = { x: page.viewportSize()!.width - 8, y: 8 };
        await (how === "mouse" ? page.mouse.click(at.x, at.y) : page.touchscreen.tap(at.x, at.y));
        await quiet(page);
      };
      await shade();
      await expect(menu(page)).toHaveCount(0);
      await expect(panel(page, "Filters")).toBeVisible();
      await shade();
      await expect(panel(page, "Filters")).toHaveCount(0);
      await expect(drawer).toHaveAttribute("open", "");
      await shade();
      await expect(drawer).not.toHaveAttribute("open", "");
    });

    // A press on something goes where it is aimed, as it did: everything closes, and the thing does its work.
    for (const name of ["Elsewhere", "Other"] as const) {
      test(`one press on a button outside closes both, and the button does its work: ${name} (${how})`, async ({ page }) => {
        await draw(page, { inside: "menu" });
        await press(page, "Filters", how);
        await press(page, "Sort", how);
        await press(page, name, how);
        await expect(menu(page)).toHaveCount(0);
        await expect(panel(page, "Filters")).toHaveCount(0);
        if (name === "Other") await expect(panel(page, "Others")).toBeVisible();
        // The menu goes with the popover, and Safari and Firefox take it away before it hears the press. So it is told once
        // or not at all, as before. The popover is told exactly once.
        const after = (await told(page).innerText()).split(", ").slice(2).filter((what) => what !== "menu false");
        expect(after.sort()).toEqual(["filters false", name === "Other" ? "other true" : "elsewhere"].sort());
        expect((await told(page).innerText()).match(/menu false/g)?.length ?? 0).toBeLessThan(2);
      });
    }

    test(`one press inside the popover closes only the menu (${how})`, async ({ page }) => {
      await draw(page, { inside: "menu" });
      await press(page, "Filters", how);
      await press(page, "Sort", how);
      const words = page.getByText("Narrow the list");
      await (how === "mouse" ? words.click() : words.tap());
      await quiet(page);
      await expect(menu(page)).toHaveCount(0);
      await expect(panel(page, "Filters")).toBeVisible();
    });
  });
}

for (const inside of ["menu", "popover", "list"] as const) {
  test(`Escape closes the upper one only, then the popover: ${inside}`, async ({ page }) => {
    await draw(page, { inside });
    await button(page, "Filters").click();
    if (inside === "list") await page.getByRole("combobox", { name: "Country" }).press("ArrowDown");
    else await button(page, inside === "menu" ? "Sort" : "Shade").click();
    const upper = inside === "menu" ? menu(page) : inside === "list" ? list(page) : panel(page, "Shades");
    await expect(upper).toBeVisible();
    await quiet(page);
    await page.keyboard.press("Escape");
    await quiet(page);
    await expect(upper).toHaveCount(0);
    await expect(panel(page, "Filters")).toBeVisible();
    await page.keyboard.press("Escape");
    await quiet(page);
    await expect(panel(page, "Filters")).toHaveCount(0);
    await expect(button(page, "Filters")).toBeFocused();
    await expect(told(page)).toContainText("filters false");
    expect((await told(page).innerText()).match(/filters false/g)).toHaveLength(1);
  });
}

// What the client has opened itself, on the bare browser, lies over the popover too.
for (const own of ["popover", "dialog"] as const) {
  test(`Escape closes a ${own} of the client's own first, then the popover`, async ({ page }) => {
    await draw(page, { inside: `own ${own}` });
    await button(page, "Filters").click();
    await button(page, "Own").click();
    await quiet(page);
    await page.keyboard.press("Escape");
    await quiet(page);
    await expect(panel(page, "Filters")).toBeVisible();
    await expect(told(page)).toHaveText("filters true, own false");
    await page.keyboard.press("Escape");
    await quiet(page);
    await expect(told(page)).toHaveText("filters true, own false, filters false");
  });
}

test("Escape closes a dialog of the client's own first, also when what had the focus in it is gone", async ({ page }) => {
  await draw(page, { inside: "own dialog" });
  await button(page, "Filters").click();
  await button(page, "Own").click();
  await button(page, "In it").click();
  await expect(button(page, "In it")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await quiet(page);
  await expect(told(page)).toHaveText("filters true, own false");
  await page.keyboard.press("Escape");
  await quiet(page);
  await expect(told(page)).toHaveText("filters true, own false, filters false");
});

test("Escape in a dialog of the client's own that is only a box in the popover closes the popover", async ({ page }) => {
  await draw(page, { inside: "own box" });
  await button(page, "Filters").click();
  await button(page, "In it").focus();
  await page.keyboard.press("Escape");
  await quiet(page);
  await expect(told(page)).toHaveText("filters true, filters false");
});

test("one press beside closes a popover of the client's own first, then the popover", async ({ page }) => {
  await draw(page, { inside: "own popover" });
  await button(page, "Filters").click();
  await button(page, "Own").click();
  await beside(page, "mouse");
  await expect(told(page)).toHaveText("filters true, own false");
  await beside(page, "mouse");
  await expect(told(page)).toHaveText("filters true, own false, filters false");
});

test("Escape closes the browser's calendar first, then the popover", async ({ page, browserName }) => {
  await draw(page, { inside: "date" });
  await button(page, "Filters").click();
  const field = page.getByLabel("Due", { exact: true });
  await field.click();
  await expect.poll(() => field.evaluate((el) => el.matches(":open"))).toBe(true);
  await quiet(page);
  await page.keyboard.press("Escape");
  await quiet(page);
  await expect(panel(page, "Filters")).toBeVisible();
  // Safari's engine leaves the key to the page and its calendar open. The popover must close all the same, at the next one.
  if (browserName !== "webkit") expect(await field.evaluate((el) => el.matches(":open"))).toBe(false);
  await page.keyboard.press("Escape");
  await quiet(page);
  await expect(panel(page, "Filters")).toHaveCount(0);
});

test("a press on a text that can be written in closes both, however it says so", async ({ page }) => {
  await draw(page, { inside: "menu" });
  await button(page, "Filters").click();
  await button(page, "Sort").click();
  await page.getByTestId("text").click();
  await quiet(page);
  await expect(menu(page)).toHaveCount(0);
  await expect(panel(page, "Filters")).toHaveCount(0);
});

// The way back of an Android phone is the browser's own request to close. In a test's browser, of all three engines, the Escape
// key sends the same request, when the page does not see the key.
for (const inside of ["menu", "popover"] as const) {
  test(`the way back of a phone closes one thing at a time, in a dialog: ${inside}`, async ({ page }) => {
    await page.goto("/");
    test.skip(!(await page.evaluate(() => "CloseWatcher" in window)), "this browser has no such request");
    await page.addInitScript(() => {
      for (const type of ["keydown", "keyup"]) window.addEventListener(type, (event) => (event as KeyboardEvent).key === "Escape" && event.stopImmediatePropagation(), true);
    });
    await draw(page, { inside, around: "dialog" });
    await button(page, "Filters").click();
    if (inside === "popover") {
      await button(page, "Shade").click();
      await quiet(page);
      await page.keyboard.press("Escape");
      await quiet(page);
      await expect(panel(page, "Shades")).toHaveCount(0);
    }
    await quiet(page);
    await expect(panel(page, "Filters")).toBeVisible();
    await page.keyboard.press("Escape");
    await quiet(page);
    await expect(panel(page, "Filters")).toHaveCount(0);
    await expect(panel(page, "Rename it")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel(page, "Rename it")).toHaveCount(0);
    expect((await told(page).innerText()).match(/filters false/g)).toHaveLength(1);
  });
}

test("a menu that comes later does not play the popover's opening movement again", async ({ page }) => {
  await draw(page, { inside: "late menu" });
  // From the moment it becomes one that stays: is it seen in full, in every frame?
  await page.evaluate(() => {
    const seen: number[] = ((window as unknown as { seen: number[] }).seen = []);
    const look = () => {
      const el = document.querySelector("[data-8gn1-popover-held]");
      if (el) seen.push(Number(getComputedStyle(el).opacity));
      requestAnimationFrame(look);
    };
    look();
  });
  await button(page, "Filters").click();
  await expect(button(page, "Sort")).toBeVisible();
  await page.waitForTimeout(300);
  const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen);
  expect(seen.length).toBeGreaterThan(3);
  expect(Math.min(...seen)).toBe(1);
});

test("a menu that comes later leaves a movement of the client's own alone that never ends", async ({ page }) => {
  const faults = await draw(page, { inside: "late menu", endless: true });
  await page.addStyleTag({ content: "@keyframes endless { to { outline-offset: 1px } }" });
  await button(page, "Filters").click();
  await press(page, "Sort", "mouse");
  await expect(menu(page)).toBeVisible();
  await expect(panel(page, "Filters")).toBeVisible();
  expect(faults).toEqual([]);
});

test("Escape in a dialog: the popover that holds a menu goes before the dialog", async ({ page }) => {
  await draw(page, { inside: "menu", around: "dialog" });
  await button(page, "Filters").click();
  await quiet(page);
  await page.keyboard.press("Escape");
  await quiet(page);
  await expect(panel(page, "Filters")).toHaveCount(0);
  await expect(panel(page, "Rename it")).toBeVisible();
  await expect(button(page, "Filters")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel(page, "Rename it")).toHaveCount(0);
});

test("a popover that holds a menu closes when the Tab key leaves it, and on its own button", async ({ page }) => {
  await draw(page, { inside: "menu" });
  await button(page, "Filters").click();
  await quiet(page);
  await button(page, "Filters").click();
  await expect(panel(page, "Filters")).toHaveCount(0);
  await button(page, "Filters").click();
  await quiet(page);
  await page.keyboard.press("Tab");
  await quiet(page);
  await expect(panel(page, "Filters")).toHaveCount(0);
  await expect(told(page)).toHaveText("filters true, filters false, filters true, filters false");
});

// A popover in a popover, both open from the start, is another matter: the inner one closes (#588), as it did.
// StrictMode shows everything a second time, and could hide a fault of the first.
for (const strict of [true, false]) test(`a menu open from the start in a popover is on top, and one press closes it (StrictMode: ${strict})`, async ({ page }) => {
  await draw(page, { inside: "menu", start: true, strict });
  const upper = menu(page);
  await expect(upper).toBeVisible();
  await quiet(page);
  // On top at its upper edge too, where it may lie over "Filters".
  await expect
    .poll(() =>
      upper.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return [box.top + 3, box.top + box.height / 2].every((y) => el.contains(document.elementFromPoint(box.left + box.width / 2, y)));
      }),
    )
    .toBe(true);
  await beside(page, "mouse");
  await expect(upper).toHaveCount(0);
  await expect(panel(page, "Filters")).toBeVisible();
});

test("a popover in a popover, both open from the start: the inner one closes and says so", async ({ page }) => {
  await draw(page, { inside: "popover", start: true });
  await expect(panel(page, "Filters")).toBeVisible();
  await expect(panel(page, "Shades")).toHaveCount(0);
  await expect(told(page)).toHaveText("inner false");
});

test("a drawing in the tick of a menu has the size a button gives, and keeps one of its own", async ({ page }) => {
  await draw(page, { inside: "ticks" });
  await button(page, "Filters").click();
  await button(page, "Sort").click();
  await page.waitForTimeout(400);
  const size = (id: string) => page.getByTestId(id).evaluate((el) => `${el.clientWidth || el.getBoundingClientRect().width}x${el.clientHeight || el.getBoundingClientRect().height}`);
  const of = (id: string) => page.getByTestId(id).evaluate((el) => [getComputedStyle(el).width, getComputedStyle(el).height, getComputedStyle(el).flexShrink].join(" "));
  expect(await size("bare")).not.toBe("0x0");
  // 4 steps of the spacing, whatever the density makes a step.
  const step = await page.getByTestId("bare").evaluate((el) => {
    const probe = el.ownerDocument.createElement("div");
    probe.style.width = "calc(var(--spacing) * 4)";
    el.parentElement!.parentElement!.append(probe);
    const width = getComputedStyle(probe).width;
    probe.remove();
    return width;
  });
  expect(await of("bare")).toBe(`${step} ${step} 0`);
  // To a tenth: Firefox keeps a size in sixtieths of a pixel.
  const tenth = (one: number) => Math.round(one * 10) / 10;
  const sides = async (id: string) => (await of(id)).split(" ").slice(0, 2).map(parseFloat).map(tenth);
  const four = parseFloat(step);
  for (const three of ["class", "around", "box"]) expect(await sides(three), three).toEqual([tenth((four * 3) / 4), tenth((four * 3) / 4)]);
  expect(await sides("sides")).toEqual([tenth((four * 7) / 4), tenth(four)]);
  expect(await sides("attributes")).toEqual([10, 10]);
});
