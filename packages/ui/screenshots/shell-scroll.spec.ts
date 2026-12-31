import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import type { Page as Drawn } from "./shell-scroll.page";

// The page of a `Shell` scrolls inside `ShellMain`, so `main` follows the rule for parts that scroll: it is a stop of the
// Tab key while it can scroll (docs/conventions/parts-that-scroll.md). Only a browser knows the sizes.
const drawn = `/@fs${join(import.meta.dirname, "shell-scroll.page.tsx")}`;

async function draw(page: Page, it: Drawn = {}, server = false) {
  const faults: string[] = [];
  page.on("pageerror", (error) => faults.push(error.message));
  page.on("console", (message) => message.type() === "error" && faults.push(message.text()));
  await page.goto("/");
  await page.evaluate(async ([from, one, first]) => ((await import(from)) as typeof import("./shell-scroll.page")).draw(one, first), [drawn, it, server] as const);
  if (!it.hidden) await expect(main(page)).toBeVisible();
  return faults;
}
const change = (page: Page, it: Drawn) => page.evaluate((detail) => void window.dispatchEvent(new CustomEvent("shell-page", { detail })), it);
const main = (page: Page) => page.getByRole("main");
/** Frames enough for what has changed to be drawn and looked at. */
const settled = (page: Page) =>
  page.evaluate(async () => {
    for (let frame = 0; frame < 4; frame++) await new Promise(requestAnimationFrame);
  });
const skip = (page: Page) => page.getByRole("link", { name: "Skip to content" });
const down = (page: Page) => main(page).evaluate((el) => el.scrollTop);
const inFocus = (page: Page) => page.evaluate(() => document.activeElement?.tagName ?? "");
/** Tab until `main` has the focus, at most `most` times. How many it took, or 0 when it never did. */
async function tabToMain(page: Page, most = 12) {
  for (let presses = 1; presses <= most; presses++) {
    await page.keyboard.press("Tab");
    if ((await inFocus(page)) === "MAIN") return presses;
  }
  return 0;
}
const stops = async (of: Locator) => {
  await expect(of).toHaveAttribute("tabindex", "0");
  await expect(of).toHaveAttribute("data-8gn1-scroll-stop", "");
};
const passed = async (of: Locator) => {
  await expect(of).toHaveAttribute("tabindex", "-1");
  await expect(of).not.toHaveAttribute("data-8gn1-scroll-stop");
};

test.describe("shell, the page from 640 pixels up", () => {
  test.skip(({ viewport }) => viewport!.width < 640, "under 640 pixels the document scrolls, and has its own tests");

  for (const nav of ["side", "top", "none"] as const)
    for (const key of ["PageDown", " "] as const) {
      test(`shell scroll, nav ${nav}: Tab alone reaches the page, and ${key === " " ? "Space" : key} scrolls it`, async ({ page }) => {
        const faults = await draw(page, { nav });
        // The page does not take the focus by itself when it opens.
        expect(await inFocus(page)).toBe("BODY");
        expect(await tabToMain(page)).toBeGreaterThan(0);
        await page.keyboard.press(key);
        await expect.poll(() => down(page)).toBeGreaterThan(20);
        expect(faults).toEqual([]);
      });
    }

  test("shell scroll: the page is main and nothing else, with the ring inside its edge", async ({ page }) => {
    await draw(page);
    await stops(main(page));
    await tabToMain(page);
    for (const name of ["role", "aria-label", "aria-labelledby"]) await expect(main(page)).not.toHaveAttribute(name);
    const ring = await main(page).evaluate((el) => [getComputedStyle(el).outlineStyle, parseFloat(getComputedStyle(el).outlineOffset)] as const);
    expect(ring[0]).not.toBe("none");
    expect(ring[1]).toBeLessThan(0);
  });

  test("shell scroll: the skip link lands on the page, and PageDown scrolls it", async ({ page }) => {
    await draw(page);
    await skip(page).focus();
    await page.keyboard.press("Enter");
    await expect(main(page)).toBeFocused();
    await page.keyboard.press("PageDown");
    await expect.poll(() => down(page)).toBeGreaterThan(20);
  });

  test("shell scroll, a page that fits: the Tab key passes it by, and the skip link still lands on it", async ({ page }) => {
    await draw(page, { lines: 3 });
    await passed(main(page));
    expect(await tabToMain(page)).toBe(0);
    await skip(page).focus();
    await page.keyboard.press("Enter");
    await expect(main(page)).toBeFocused();
  });

  test("shell scroll: words that come later make the page a stop, and words that go take it away", async ({ page }) => {
    await draw(page, { lines: 3 });
    await passed(main(page));
    await change(page, { lines: 80 });
    await stops(main(page));
    await main(page).focus();
    await change(page, { lines: 3 });
    await passed(main(page));
    // The focus is not lost with it.
    await expect(main(page)).toBeFocused();
  });

  test("shell scroll: words that run out of a box as high as the page make it a stop", async ({ page }) => {
    await draw(page, { lines: 3, full: true });
    await passed(main(page));
    await change(page, { lines: 80 });
    await stops(main(page));
  });

  test("shell scroll: a picture that arrives late makes the page a stop", async ({ page }) => {
    let send = () => {};
    const asked = new Promise<void>((resolve) => (send = resolve));
    await page.route("**/late.svg", async (route) => {
      await asked;
      await route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="3000"/>' });
    });
    await draw(page, { picture: "/late.svg" });
    await passed(main(page));
    send();
    await stops(main(page));
  });

  test("shell scroll: words that change in place make the page a stop", async ({ page }) => {
    await draw(page, { lines: 0, text: "One line." });
    await passed(main(page));
    await change(page, { text: "A line about the berth plan, long enough to be read. ".repeat(300) });
    await stops(main(page));
  });

  for (const box of [true, "in-density"] as const)
    test(`shell scroll: a stylesheet that arrives late makes a box${box === true ? "" : " in a Density"} high, and the page a stop`, async ({ page }) => {
      await draw(page, { lines: 1 });
      await change(page, { box });
      await expect(page.locator("[data-box]")).toBeAttached();
      await settled(page);
      await passed(main(page));
      await page.addStyleTag({ content: "[data-box] { height: 3000px }" });
      await stops(main(page));
    });

  test("shell scroll: drawn by a server, the page becomes a stop when the code runs, with nothing to complain about", async ({ page }) => {
    const faults = await draw(page, {}, true);
    await stops(main(page));
    expect(faults).toEqual([]);
  });

  test("shell scroll: a shell that is drawn hidden becomes a stop when it is shown", async ({ page }) => {
    await draw(page, { hidden: true });
    const hidden = page.locator("main");
    await passed(hidden);
    await change(page, { hidden: false });
    await stops(hidden);
  });

  test("shell scroll: a press on the words draws no ring", async ({ page }) => {
    await draw(page);
    await page.getByText("Line 2 about").click();
    await expect(main(page)).toBeFocused();
    expect(await main(page).evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("none");
  });

  test("shell scroll: a box that takes a while to grow makes the page a stop when it has grown", async ({ page }) => {
    await draw(page, { lines: 0, grown: 10 });
    await passed(main(page));
    await change(page, { grown: 3000 });
    await stops(main(page));
  });

  test("shell scroll: what is only far down while it moves leaves no stop behind", async ({ page }) => {
    await draw(page, { lines: 0 });
    await change(page, { rises: true });
    await stops(main(page));
    await passed(main(page));
  });

  test("shell scroll: nothing is written while nothing changes", async ({ page }) => {
    await draw(page);
    await stops(main(page));
    const writes = await main(page).evaluate(async (el) => {
      let count = 0;
      const watch = new MutationObserver((all) => (count += all.length));
      watch.observe(el, { attributes: true });
      el.firstElementChild!.textContent = "Another line.";
      for (let frame = 0; frame < 6; frame++) await new Promise(requestAnimationFrame);
      watch.disconnect();
      return count;
    });
    expect(writes).toBe(0);
  });

  test("shell scroll: a page that only runs out sideways is a stop, and an arrow key moves it", async ({ page }) => {
    await draw(page, { lines: 1, wide: 3000 });
    await stops(main(page));
    await tabToMain(page);
    // WebKit does nothing at the first press after the focus, so it is pressed again.
    await expect
      .poll(async () => {
        await page.keyboard.press("ArrowRight");
        return main(page).evaluate((el) => el.scrollLeft);
      })
      .toBeGreaterThan(10);
  });

  test("shell scroll: a page whose own class does not let it scroll is no stop", async ({ page }) => {
    await draw(page, { mainClass: "sm:overflow-hidden" });
    await passed(main(page));
    await change(page, { mainClass: "" });
    await stops(main(page));
    await change(page, { mainClass: "sm:overflow-hidden" });
    await passed(main(page));
  });

  test("shell scroll: a tabIndex of the app's own stands, also when it is taken away again", async ({ page }) => {
    await draw(page, { tabIndex: -1 });
    await expect(main(page)).toHaveAttribute("tabindex", "-1");
    await change(page, { tabIndex: 0, lines: 3 });
    await expect(main(page)).toHaveAttribute("tabindex", "0");
    await change(page, { tabIndex: undefined, lines: 80 });
    await stops(main(page));
    await change(page, { tabIndex: -1 });
    await passed(main(page));
  });

  test("shell scroll: a window made narrow takes the stop away, and a wide one brings it back", async ({ page }) => {
    await draw(page);
    await stops(main(page));
    await page.setViewportSize({ width: 500, height: 800 });
    await passed(main(page));
    await page.setViewportSize({ width: 1280, height: 800 });
    await stops(main(page));
  });

  test("shell scroll: a low window makes a short page a stop", async ({ page }) => {
    await draw(page, { lines: 12 });
    await passed(main(page));
    await page.setViewportSize({ width: 1280, height: 200 });
    await stops(main(page));
  });
});

test.describe("shell, the page under 640 pixels", () => {
  test.skip(({ viewport }) => viewport!.width >= 640, "from 640 pixels up the page scrolls inside main");

  for (const nav of ["side", "top", "none"] as const) {
    test(`shell scroll, phone, nav ${nav}: main is no stop, and PageDown scrolls the document at once`, async ({ page }) => {
      const faults = await draw(page, { nav });
      await passed(main(page));
      await page.keyboard.press("PageDown");
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(20);
      expect(faults).toEqual([]);
    });
  }
});

// On paper there is no window to scroll in. The page of a shell prints whole, without the navigation and the bar (#411).
test.describe("shell, printed", () => {
  test.skip(({ viewport }) => viewport!.width < 640, "the widths are set here");

  /** What is on the paper. The browser is told to lay the page out as it does for printing. */
  const paper = (page: Page) =>
    page.evaluate(() => {
      const main = document.querySelector("main")!;
      const lines = main.querySelectorAll("p");
      const shown = (what: string) => [...document.querySelectorAll(what)].filter((el) => el.checkVisibility()).length;
      return {
        runsOut: main.scrollHeight - main.clientHeight,
        // A box that scrolls is not broken over several sheets by every browser, whatever its height.
        scrolls: getComputedStyle(main).overflowY,
        belowTheEnd: Math.round(lines[lines.length - 1]!.getBoundingClientRect().bottom + window.scrollY - document.documentElement.scrollHeight),
        around: shown("[data-8gn1-shell-nav], [data-8gn1-shell-bar], [data-8gn1-shell] > a"),
      };
    });

  for (const nav of ["side", "top", "none"] as const)
    for (const width of [1280, 390]) {
      test(`shell printed, nav ${nav}, from a window ${width} wide: the whole page, and nothing around it`, async ({ page, browserName }) => {
        await page.setViewportSize({ width, height: 600 });
        const faults = await draw(page, { nav, lines: 200 });
        await page.emulateMedia({ media: "print" });
        const seen = await paper(page);
        expect(seen.runsOut).toBeLessThanOrEqual(1);
        expect(seen.scrolls).toBe("visible");
        expect(seen.belowTheEnd).toBeLessThanOrEqual(0);
        expect(seen.around).toBe(0);
        // Only Chromium makes a PDF. Two hundred lines are several sheets of paper.
        if (browserName === "chromium") {
          const sheets = (await page.pdf({ format: "A4" })).toString("latin1").match(/\/Type\s*\/Page\b/g)!.length;
          expect(sheets).toBeGreaterThanOrEqual(4);
        }
        expect(faults).toEqual([]);
      });
    }

  // The two classes that shell.md names.
  test("shell printed: a part that fills the window has a sheet of its own, with print:h-dvh", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 600 });
    await draw(page, { fills: true, mainClass: "print:h-dvh" });
    await page.emulateMedia({ media: "print" });
    expect(await page.locator("[data-fills]").evaluate((el) => el.clientHeight)).toBeGreaterThanOrEqual(590);
  });

  for (const nav of ["side", "top", "none"] as const) {
    test(`shell printed, nav ${nav}: the bar is on the paper with print:flex`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 600 });
      await draw(page, { nav, lines: 200, barClass: "print:flex" });
      await page.emulateMedia({ media: "print" });
      const bar = page.locator("[data-8gn1-shell-bar]");
      await expect(bar).toBeVisible();
      await expect(bar).toHaveCSS("display", "flex");
      expect((await paper(page)).runsOut).toBeLessThanOrEqual(1);
    });
  }

  test("shell printed with the drawer open: the drawer is not on the paper", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 600 });
    await draw(page, { lines: 40 });
    await page.getByRole("button", { name: "Open the navigation" }).click();
    await expect(page.getByRole("dialog", { name: "Main" })).toBeVisible();
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("[data-8gn1-shell-drawer]")).toBeHidden();
    expect((await paper(page)).around).toBe(0);
  });
});
