import { join } from "node:path";
import { expect, type Page } from "@playwright/test";
import { test, twiceAsLarge } from "./large-text";
import type { Case } from "./dialog-body.page";

// The body of a dialog: the part that scrolls, while the header and the footer stay. Only a browser knows the sizes.
const drawn = `/@fs${join(import.meta.dirname, "dialog-body.page.tsx")}`;

async function draw(page: Page, it: Case = {}) {
  const faults: string[] = [];
  page.on("pageerror", (error) => faults.push(error.message));
  page.on("console", (message) => message.type() === "error" && faults.push(message.text()));
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./dialog-body.page")).draw(one), [drawn, { strict: true, ...it }] as const);
  await page.getByRole("button", { name: "Open", exact: true }).click();
  await expect(win(page)).toBeVisible();
  await win(page).evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  return faults;
}
const win = (page: Page) => page.getByRole("dialog", { name: "Berth plan" });
const body = (page: Page) => page.locator("[data-8gn1-dialog-body]").first();
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const footer = (page: Page) => page.locator("[data-8gn1-dialog-footer]");
const header = (page: Page) => page.locator("[data-8gn1-dialog-header]");
const lines = (page: Page, count: number) => page.evaluate((n) => window.dispatchEvent(new CustomEvent("lines", { detail: n })), count);
const box = async (of: ReturnType<typeof body>) => (await of.boundingBox())!;
const scrolled = (of: ReturnType<typeof body>) => of.evaluate((el) => el.scrollTop);
/** How far the element reaches past the box that cuts it, at most. 0 or less: it is seen whole. */
const cut = (page: Page, name: string, ring = 2) =>
  page.getByRole("textbox", { name }).evaluate((el, around) => {
    const it = el.getBoundingClientRect();
    const out = el.closest("[data-8gn1-dialog-body]")!.getBoundingClientRect();
    return Math.max(out.top - (it.top - around), it.bottom + around - out.bottom, out.left - (it.left - around), it.right + around - out.right);
  }, ring);
/** Header, footer and body in their places: one under the other, inside the window. */
async function stands(page: Page, parts = [header(page), body(page), footer(page)]) {
  const around = await box(win(page));
  let from = around.y;
  for (const part of parts) {
    const it = await box(part);
    expect(it.y).toBeGreaterThanOrEqual(from - 5);
    from = it.y + it.height;
  }
  expect(from).toBeLessThanOrEqual(around.y + around.height + 1);
  expect(await win(page).evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0);
}
const tabStop = async (page: Page, is: boolean) => (is ? expect(body(page)).toHaveAttribute("tabindex", "0") : expect(body(page)).not.toHaveAttribute("tabindex"));

for (const size of ["sm", "md", "lg"] as const) {
  test(`dialog body, ${size}: a short one is no stop, a long one is, and header and footer stay`, async ({ page }) => {
    const faults = await draw(page, { size });
    await tabStop(page, false);
    await stands(page);
    await lines(page, 60);
    await tabStop(page, true);
    await stands(page);
    const before = [await box(header(page)), await box(footer(page))];
    await body(page).hover();
    await page.mouse.wheel(0, 5000);
    await expect.poll(() => scrolled(body(page))).toBeGreaterThan(100);
    await page.mouse.wheel(0, 5000);
    expect([await box(header(page)), await box(footer(page))]).toEqual(before);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await lines(page, 2);
    await tabStop(page, false);
    expect(faults).toEqual([]);
  });

  test(`dialog body, ${size}: the keys reach it, it has a ring inside, and it keeps the focus when it stops scrolling`, async ({ page }) => {
    await draw(page, { size, lines: 60 });
    await tabStop(page, true);
    await expect(win(page).getByRole("button", { name: "Cancel" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(body(page)).toBeFocused();
    expect(await body(page).evaluate((el) => [getComputedStyle(el).outlineStyle, getComputedStyle(el).outlineOffset])).toEqual(["solid", "-2px"]);
    await page.keyboard.press("PageDown");
    await expect.poll(() => scrolled(body(page))).toBeGreaterThan(50);
    await lines(page, 2);
    await page.waitForTimeout(100);
    await expect(body(page)).toBeFocused();
    await page.keyboard.press("Tab");
    await tabStop(page, false);
  });
}

test("dialog body: the focus starts at the first field, not at the body, also when it scrolls", async ({ page }) => {
  await draw(page, { lines: 60, fields: true });
  await expect(page.getByRole("textbox", { name: "First" })).toBeFocused();
  await tabStop(page, true);
});

for (const size of ["md", "lg"] as const) {
  test(`dialog body, ${size}: a field at each end is seen whole with its ring, when the focus goes to it`, async ({ page }) => {
    await draw(page, { size, lines: 60, fields: true });
    await tabStop(page, true);
    expect(await cut(page, "First")).toBeLessThanOrEqual(0);
    await page.getByRole("textbox", { name: "Last" }).focus();
    await expect.poll(() => cut(page, "Last")).toBeLessThanOrEqual(0);
    await page.getByRole("textbox", { name: "First" }).focus();
    await expect.poll(() => cut(page, "First")).toBeLessThanOrEqual(0);
    // One that is half there is moved in by the browser, ring and all.
    await page.getByRole("textbox", { name: "First" }).focus();
    await page.getByRole("textbox", { name: "Last" }).evaluate((el) => {
      const out = el.closest("[data-8gn1-dialog-body]")!;
      out.scrollTop += el.getBoundingClientRect().bottom - el.getBoundingClientRect().height / 2 - out.getBoundingClientRect().bottom;
    });
    await page.getByRole("textbox", { name: "Last" }).focus();
    await expect.poll(() => cut(page, "Last")).toBeLessThanOrEqual(0);
    await page.getByRole("textbox", { name: "First" }).focus();
    // One of which 2 pixels are cut off. Firefox takes it for one that is all there.
    for (const [name, edge] of [["Last", "bottom"], ["First", "top"]] as const) {
      await button(page, "Cancel").focus();
      await page.getByRole("textbox", { name }).evaluate((el, edge) => {
        const out = el.closest("[data-8gn1-dialog-body]")!;
        out.scrollTop += el.getBoundingClientRect()[edge] - out.getBoundingClientRect()[edge] + (edge === "bottom" ? -2 : 2);
      }, edge);
      await page.getByRole("textbox", { name }).focus();
      await expect.poll(() => cut(page, name)).toBeLessThanOrEqual(0);
    }
    await page.getByRole("textbox", { name: "First" }).focus();
    // One that is all there, but flush with the lower edge: its ring is not, so it is moved up.
    await page.getByRole("textbox", { name: "Last" }).evaluate((el) => {
      const out = el.closest("[data-8gn1-dialog-body]")!;
      out.scrollTop += el.getBoundingClientRect().bottom - out.getBoundingClientRect().bottom;
    });
    expect(await cut(page, "Last")).toBeGreaterThan(1);
    await page.getByRole("textbox", { name: "Last" }).focus();
    await expect.poll(() => cut(page, "Last")).toBeLessThanOrEqual(0);
  });

  test(`dialog body, ${size}: a window made low brings the field that has the focus along`, async ({ page }) => {
    await draw(page, { size, lines: 6, fields: true });
    await page.getByRole("textbox", { name: "Last" }).focus();
    const tall = page.viewportSize()!;
    await page.setViewportSize({ width: tall.width, height: 360 });
    await expect.poll(() => cut(page, "Last")).toBeLessThanOrEqual(0);
    await tabStop(page, true);
    await stands(page);
    await page.setViewportSize(tall);
    await tabStop(page, false);
  });
}

/** Two pictures later the page has heard of a scroll. */
const frames = (page: Page) => page.evaluate(() => new Promise<unknown>((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
/** Where the field stands under the top of the body. */
const under = (page: Page, name: string) =>
  page.getByRole("textbox", { name }).evaluate((el) => el.getBoundingClientRect().top - el.closest("[data-8gn1-dialog-body]")!.getBoundingClientRect().top);

for (const size of ["md", "lg"] as const) {
  // A line in the footer, or the keys of a phone, make the body lower. A person who has scrolled away from the field
  // they wrote in is reading, and stays where they read (#567).
  for (const [name, high] of [["lower", 620], ["so low that the window scrolls", 200]] as const) {
    test(`dialog body, ${size}: made ${name} while the person reads elsewhere, it does not jump to the field`, async ({ page }) => {
      await draw(page, { size, lines: 60, fields: true });
      await tabStop(page, true);
      const last = page.getByRole("textbox", { name: "Last" });
      await last.focus();
      // Some browsers move it into sight a moment after the focus. Then the person scrolls away, which is told a frame later.
      await expect(last).toBeInViewport();
      await frames(page);
      const line = page.getByText("Line 10 of the body");
      await line.evaluate((el) => {
        const out = el.closest("[data-8gn1-dialog-body]")!;
        // Rounded down: a line begins at a fraction of a pixel, and a box scrolls by whole ones, which could cut it by a hair.
        out.scrollTop += Math.floor(el.getBoundingClientRect().top - out.getBoundingClientRect().top);
      });
      await frames(page);
      const at = await scrolled(body(page));
      await expect(line).toBeInViewport({ ratio: 1 });
      const tall = page.viewportSize()!;
      await page.setViewportSize({ width: tall.width, height: high });
      await page.waitForTimeout(300);
      await expect(last).toBeFocused();
      await expect(line).toBeInViewport({ ratio: 0.9 });
      await expect(last).not.toBeInViewport();
      await page.setViewportSize(tall);
      await tabStop(page, true);
      await expect.poll(async () => Math.abs((await scrolled(body(page))) - at)).toBeLessThan(2);
    });
  }

  test(`dialog body, ${size}: a field taken up after reading elsewhere comes along, also where nothing scrolled to it`, async ({ page }) => {
    await draw(page, { size, lines: 20, fields: true });
    await tabStop(page, true);
    const [first, last] = [page.getByRole("textbox", { name: "First" }), page.getByRole("textbox", { name: "Last" })];
    await expect(first).toBeFocused();
    await body(page).evaluate((el) => (el.scrollTop = el.scrollHeight));
    await frames(page);
    await last.focus();
    await page.setViewportSize({ width: page.viewportSize()!.width, height: 400 });
    await expect.poll(() => cut(page, "Last")).toBeLessThanOrEqual(0);
  });

  // To copy something, for one. A browser tells of the focus again when its window has it again.
  test(`dialog body, ${size}: made lower after the person read elsewhere, went to another window and came back, it does not jump to the field`, async ({ page }) => {
    await draw(page, { size, lines: 60, fields: true });
    await tabStop(page, true);
    const last = page.getByRole("textbox", { name: "Last" });
    await last.focus();
    await expect(last).toBeInViewport();
    await frames(page);
    await body(page).evaluate((el) => (el.scrollTop = 300));
    await frames(page);
    // A test has no other window: this is what the page hears, while the field stays the page's active element.
    await last.evaluate((el) => ["focusout", "focusin"].forEach((kind) => el.dispatchEvent(new FocusEvent(kind, { bubbles: true, composed: true }))));
    await frames(page);
    const width = page.viewportSize()!.width;
    await page.setViewportSize({ width, height: 600 });
    await page.waitForTimeout(300);
    await expect(last).toBeFocused();
    expect(await scrolled(body(page))).toBe(300);
    // They write on: it is theirs again.
    await page.keyboard.type("a");
    await expect(last).toBeInViewport();
    await page.setViewportSize({ width, height: 500 });
    await expect.poll(() => cut(page, "Last")).toBeLessThanOrEqual(0);
  });

  // The field is theirs while they write in it or press it, however little of it is seen.
  for (const how of ["written in", "pressed again", "gone to again"] as const) {
    test(`dialog body, ${size}: a high field of which little is seen, ${how}, comes along`, async ({ page }) => {
      await draw(page, { size, lines: 20, area: true });
      await tabStop(page, true);
      const notes = page.getByRole("textbox", { name: "Notes" });
      await notes.focus();
      await frames(page);
      await body(page).evaluate((el) => (el.scrollTop += el.querySelector("textarea")!.getBoundingClientRect().top - el.getBoundingClientRect().bottom + 30));
      await frames(page);
      if (how === "written in") {
        // Each new line is moved into sight by the browser, which is no scroll of the person's.
        await page.keyboard.type("one\ntwo\n");
      } else if (how === "gone to again") {
        await notes.evaluate((el) => (el.blur(), el.focus({ preventScroll: true })));
      } else {
        const at = await box(notes);
        await page.mouse.click(at.x + 40, at.y + 10);
      }
      await frames(page);
      await page.setViewportSize({ width: page.viewportSize()!.width, height: 600 });
      // As much of it as there is room for.
      const least = await body(page).evaluate((el) => Math.min(300, el.clientHeight - 20));
      await expect.poll(async () => (await body(page).evaluate((el) => el.clientHeight)) - (await under(page, "Notes"))).toBeGreaterThanOrEqual(least);
      expect(await under(page, "Notes")).toBeGreaterThanOrEqual(0);
    });
  }

  // A browser shows the first line of it, and no more.
  test(`dialog body, ${size}: a field higher than the body that takes the focus comes along`, async ({ page }) => {
    await draw(page, { size, lines: 60, area: true });
    await tabStop(page, true);
    await page.getByRole("textbox", { name: "Notes" }).focus();
    await expect(page.getByRole("textbox", { name: "Notes" })).toBeInViewport();
    await frames(page);
    await page.setViewportSize({ width: page.viewportSize()!.width, height: 400 });
    await expect.poll(() => under(page, "Notes")).toBeLessThan(40);
    expect(await under(page, "Notes")).toBeGreaterThanOrEqual(0);
  });

  test(`dialog body, ${size}: made lower in many small steps, as by a keyboard that slides in, the field comes along to the last`, async ({ page }) => {
    await draw(page, { size, lines: 60, fields: true });
    await tabStop(page, true);
    await page.getByRole("textbox", { name: "Last" }).focus();
    await expect.poll(() => cut(page, "Last")).toBeLessThanOrEqual(0);
    await body(page).evaluate(async () => {
      for (let high = innerHeight; high > 400; high -= 70) {
        document.documentElement.style.setProperty("--seen", `${high}px`);
        // The next step comes after the body has moved, and before the page is told that it has.
        await new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
      }
    });
    expect(await body(page).evaluate((el) => el.clientHeight)).toBeLessThan(400);
    await expect.poll(() => cut(page, "Last")).toBeLessThanOrEqual(0);
  });

  test(`dialog body, ${size}: a field that came back into sight because the body grew comes along`, async ({ page }) => {
    const width = page.viewportSize()!.width;
    await draw(page, { size, lines: 20, fields: true, area: true });
    await page.setViewportSize({ width, height: 500 });
    await tabStop(page, true);
    const last = page.getByRole("textbox", { name: "Last" });
    await last.focus();
    await expect(last).toBeInViewport();
    await frames(page);
    // Out of sight, under the lower edge.
    await body(page).evaluate((el) => (el.scrollTop += el.querySelector("[aria-label=Last]")!.getBoundingClientRect().top - el.getBoundingClientRect().bottom - 40));
    await frames(page);
    await page.setViewportSize({ width, height: 700 });
    await expect.poll(() => cut(page, "Last")).toBeLessThanOrEqual(0);
    await frames(page);
    await page.setViewportSize({ width, height: 500 });
    await expect.poll(() => cut(page, "Last")).toBeLessThanOrEqual(0);
  });

  test(`dialog body, ${size}: a field higher than the lowered body is not pushed past its top`, async ({ page }) => {
    await draw(page, { size, lines: 20, area: true });
    await tabStop(page, true);
    await page.getByRole("textbox", { name: "Notes" }).focus();
    await body(page).evaluate((el) => {
      const field = el.querySelector("textarea")!;
      el.scrollTop += field.getBoundingClientRect().top - el.getBoundingClientRect().top - 60;
    });
    await page.setViewportSize({ width: page.viewportSize()!.width, height: 400 });
    await expect.poll(() => under(page, "Notes")).toBeLessThan(40);
    expect(await body(page).evaluate((el) => el.clientHeight), "the field is the higher one").toBeLessThan(300);
    await page.waitForTimeout(100);
    expect(await under(page, "Notes")).toBeGreaterThanOrEqual(0);
  });

  test(`dialog body, ${size}: words for a screen reader at its end scroll with it, and the window does not`, async ({ page }) => {
    await draw(page, { size, lines: 60, unseen: true });
    await tabStop(page, true);
    await stands(page);
    const words = page.getByText("For a screen reader");
    const before = (await words.boundingBox())!.y;
    await body(page).evaluate((el) => (el.scrollTop = 100));
    expect(before - (await words.boundingBox())!.y).toBeCloseTo(100, 0);
  });

  test(`dialog body, ${size}: shut without asking and open again, the focus is on a control and not on the body`, async ({ page }) => {
    await draw(page, { size, lines: 60, stays: true });
    await tabStop(page, true);
    const cancel = win(page).getByRole("button", { name: "Cancel" });
    await expect(cancel).toBeFocused();
    // As the browser does it, when a second Escape comes without a press between: the window is closed, nobody is asked.
    await win(page).evaluate((el) => (el as HTMLDialogElement).close());
    await expect(win(page)).toBeVisible();
    await expect(cancel).toBeFocused();
  });
}

test("dialog body: the room it is left, at least, grows with the person's text size", async ({ page, large }) => {
  await draw(page, { lines: 30 });
  // Where the engine can change the setting under the open dialog it does; else the same dialog, for a person who has it on.
  if (!(await large.change(page))) await draw((page = await large.page()), { lines: 30 });
  await twiceAsLarge(page);
  await tabStop(page, true);
  // Room for the body of about 130 pixels: more than six lines of 16, fewer than six of 30.
  const around = await win(page).evaluate((el) => el.scrollHeight - el.querySelector("[data-8gn1-dialog-body]")!.clientHeight);
  await page.setViewportSize({ width: page.viewportSize()!.width, height: Math.round((around + 130) / 0.88) });
  await expect.poll(() => win(page).evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(20);
  await tabStop(page, false);
});

for (const size of ["sm", "lg"] as const) {
  test(`dialog body, ${size}: where header and footer leave it no room, the window scrolls as a whole`, async ({ page }) => {
    await draw(page, { size, lines: 30 });
    await page.setViewportSize({ width: 320, height: 200 });
    await expect.poll(() => win(page).evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(100);
    await tabStop(page, false);
    expect(await body(page).evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0);
    await win(page).getByRole("button", { name: "Save" }).focus();
    await expect(win(page).getByRole("button", { name: "Save" })).toBeInViewport({ ratio: 1 });
    await win(page).hover();
    await page.mouse.wheel(0, -5000);
    await expect(header(page)).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => [scrollY, document.documentElement.scrollWidth - innerWidth])).toEqual([0, 0]);
    await page.setViewportSize({ width: 390, height: 844 });
    await tabStop(page, true);
    await stands(page);
  });
}

for (const where of ["all", "body"] as const) {
  for (const kind of ["form", "div"] as const) {
    for (const size of ["md", "lg"] as const) {
      test(`dialog body, ${size}, a ${kind} around ${where}: the same places as without it`, async ({ page }) => {
        await draw(page, { size, lines: 60 });
        await tabStop(page, true);
        const bare = [await box(header(page)), await box(body(page)), await box(footer(page))];
        await draw(page, { size, lines: 60, [kind]: where });
        await tabStop(page, true);
        await stands(page);
        expect([await box(header(page)), await box(body(page)), await box(footer(page))]).toEqual(bare);
        if (kind !== "form" || where !== "all") return;
        await win(page).getByRole("button", { name: "Save" }).click();
        await expect(page.locator("[data-asked]")).toHaveText("1");
      });
    }
  }
}

for (const size of ["md", "lg"] as const) {
  test(`dialog body, ${size}: with no footer, and with no header`, async ({ page }) => {
    await draw(page, { size, lines: 60, footer: false });
    await tabStop(page, true);
    await stands(page, [header(page), body(page)]);
    await draw(page, { size, lines: 60, header: false });
    await tabStop(page, true);
    await stands(page, [body(page), footer(page)]);
  });
}

test("dialog body: a popover, a menu, a tooltip and a Combobox in it stand beside their button and are not cut", async ({ page }) => {
  const faults = await draw(page, { lines: 40, panels: true });
  await body(page).evaluate((el) => (el.scrollTop = el.scrollHeight));
  for (const [name, panel] of [
    ["Popover", page.getByRole("dialog", { name: "In the popover" })],
    ["Menu", page.getByRole("menu")],
    ["Hint", page.getByRole("tooltip")],
    ["Combobox", page.getByRole("listbox")],
  ] as const) {
    const opener = name === "Combobox" ? page.getByRole("combobox", { name }) : page.getByRole("button", { name, exact: true });
    if (name === "Hint") await opener.hover();
    else await opener.click();
    if (name === "Combobox") await page.keyboard.press("ArrowDown");
    await expect(panel).toBeVisible();
    await panel.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {}))));
    const [a, b] = [(await opener.boundingBox())!, (await panel.boundingBox())!];
    // Above or below the button, a few pixels from it.
    expect(Math.min(Math.abs(b.y - (a.y + a.height)), Math.abs(a.y - (b.y + b.height))), name).toBeLessThan(16);
    // All of it is what a press finds there.
    const own = await panel.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const inside = (x: number, y: number) => el.contains(document.elementFromPoint(x, y)) || el.getAttribute("role") === "tooltip";
      return [inside(r.left + 4, r.top + 4), inside(r.right - 4, r.bottom - 4), r.top >= 0 && r.bottom <= innerHeight];
    });
    expect(own, name).toEqual([true, true, true]);
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(win(page)).toBeVisible();
  }
  expect(faults).toEqual([]);
});

for (const size of ["md", "lg"] as const) {
  test(`dialog body, ${size}: a table keeps its height in it, and a heading that stays is at the very top`, async ({ page }) => {
    await draw(page, { size, lines: 40, table: true });
    const table = page.getByRole("table");
    const rows = await table.evaluate((el) => [el.getBoundingClientRect().height, el.parentElement!.getBoundingClientRect().height]);
    expect(rows[1]).toBeGreaterThanOrEqual(rows[0]!);
    const heading = page.getByRole("heading", { name: "Berths" });
    await body(page).evaluate((el) => (el.scrollTop = 150));
    await expect(heading).toBeInViewport({ ratio: 0.95 });
    expect(Math.abs((await heading.boundingBox())!.y - (await box(body(page))).y)).toBeLessThan(1);
  });
}

test("dialog body: right to left, in forced colours, at 320 wide the page does not scroll sideways", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.setViewportSize({ width: 320, height: 640 });
  await draw(page, { lines: 40, rtl: true, fields: true });
  await tabStop(page, true);
  await stands(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  expect(await body(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  await page.getByRole("textbox", { name: "First" }).focus();
  await page.keyboard.press("Shift+Tab");
  await expect(body(page)).toBeFocused();
  expect(await body(page).evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("solid");
});

test("dialog body: larger text makes a body scroll that did not", async ({ page, large }) => {
  await draw(page, { lines: 8 });
  await tabStop(page, false);
  // Under the open dialog where the engine can change the setting; else the same dialog, for a person who has it on.
  if (!(await large.change(page))) await draw((page = await large.page()), { lines: 8 });
  await twiceAsLarge(page);
  await tabStop(page, true);
  await stands(page);
});

test("dialog body: it becomes a stop when what is in it grows with no change of the page, and takes what arrives", async ({ page }) => {
  await draw(page, { lines: 3 });
  await tabStop(page, false);
  // What the page has to tell of the opening and of the new lines has been told.
  await page.waitForTimeout(300);
  // As a picture that arrives: nothing is added or changed, one thing is higher.
  await page.addStyleTag({ content: "[data-8gn1-dialog-body] p { min-height: 300px }" });
  await tabStop(page, true);
  await stands(page);
});

test.describe("with a finger", () => {
  test.use({ hasTouch: true });
  test("dialog body: it scrolls under a finger, and the page behind never moves", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "only Chromium lets a test move a finger");
    await draw(page, { lines: 40 });
    await tabStop(page, true);
    const finger = await page.context().newCDPSession(page);
    // A finger that goes down, moves in steps and is taken off.
    const push = async (distance: number) => {
      const at = await box(body(page));
      const x = Math.round(at.x + at.width / 2);
      const from = Math.round(at.y + at.height / 2);
      const send = (type: "touchStart" | "touchMove" | "touchEnd", y?: number) => finger.send("Input.dispatchTouchEvent", { type, touchPoints: y === undefined ? [] : [{ x, y }] });
      await send("touchStart", from);
      for (let step = 1; step <= 8; step++) await send("touchMove", from + (distance * step) / 8);
      await send("touchEnd");
    };
    await push(-200);
    await expect.poll(() => scrolled(body(page))).toBeGreaterThan(50);
    // Past its end, again and again, and past its top.
    for (const distance of [-2000, -2000, 4000, 2000]) await push(distance);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });
});

test("dialog body: two dialogs, one after the other and one in a popover in the other", async ({ page }) => {
  const faults = await draw(page, { lines: 40, second: true });
  await tabStop(page, true);
  await button(page, "More").click();
  await button(page, "Inner").click();
  const inner = page.getByRole("dialog", { name: "Inner window" });
  await expect(inner).toBeVisible();
  await inner.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  // Its own body, with its own room, and the outer one as it was.
  await expect(inner.locator("[data-8gn1-dialog-body]")).toHaveAttribute("tabindex", "0");
  expect(await inner.evaluate((el) => [el.scrollHeight - el.clientHeight, el.querySelector("[data-8gn1-dialog-body]")!.clientHeight > 100])).toEqual([0, true]);
  await expect(page.locator("[data-8gn1-popover-content]")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(inner).toHaveCount(0);
  await expect(page.locator("[data-8gn1-popover-content]")).toBeVisible();
  expect(faults).toEqual([]);
});

test("dialog body: it sees one thing in it grow wide, also one that arrived while it was open", async ({ page }) => {
  await draw(page, { lines: 1 });
  await lines(page, 3);
  await expect(page.getByText("Line 3 of the body")).toBeVisible();
  await tabStop(page, false);
  // What the page has to tell of the opening and of the new lines has been told.
  await page.waitForTimeout(300);
  // Nothing in the window changes, and the body keeps its own size: only the thing itself is wider.
  await page.addStyleTag({ content: "[data-8gn1-dialog-body] p:nth-of-type(3) { width: 3000px }" });
  await tabStop(page, true);
});

for (const size of ["md", "lg"] as const) {
  test(`dialog body, ${size}: with a table beside it, it never goes to and fro between its two ways to scroll`, async ({ page }) => {
    await draw(page, { size, lines: 40, beside: true });
    for (let height = 340; height >= 220; height -= 10) {
      await page.setViewportSize({ width: 390, height });
      const changes = await body(page).evaluate(async (el) => {
        let count = 0;
        const watch = new MutationObserver((all) => (count += all.length));
        watch.observe(el, { attributes: true, attributeFilter: ["class"] });
        await new Promise((done) => setTimeout(done, 100));
        watch.disconnect();
        return count;
      });
      expect(changes, `${height} high`).toBeLessThan(5);
      // And the table is there, whichever of the two scrolls.
      if (await body(page).evaluate((el) => el.classList.contains("shrink-0"))) expect((await page.getByRole("table").evaluate((el) => el.parentElement!.clientHeight))).toBeGreaterThan(80);
    }
  });

  test(`dialog body, ${size}: where the window begins to scroll instead of it, the field that has the focus stays in sight, and back`, async ({ page }) => {
    await draw(page, { size, lines: 40, fields: true });
    const tall = page.viewportSize()!;
    const last = page.getByRole("textbox", { name: "Last" });
    await last.focus();
    await page.setViewportSize({ width: tall.width, height: 200 });
    await expect.poll(() => win(page).evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(100);
    await expect(last).toBeInViewport({ ratio: 1 });
    await page.setViewportSize(tall);
    await tabStop(page, true);
    await expect(last).toBeInViewport({ ratio: 1 });
  });

  test(`dialog body, ${size}: where the window begins to scroll instead of it, a reader keeps the line, and back`, async ({ page }) => {
    await draw(page, { size, lines: 60 });
    await tabStop(page, true);
    const tall = page.viewportSize()!;
    const line = page.getByText("Line 25 of the body");
    await line.evaluate((el) => {
      const out = el.closest("[data-8gn1-dialog-body]")!;
      out.scrollTop += el.getBoundingClientRect().top - out.getBoundingClientRect().top;
    });
    const at = await scrolled(body(page));
    await page.setViewportSize({ width: tall.width, height: 200 });
    await tabStop(page, false);
    await expect(line).toBeInViewport({ ratio: 0.9 });
    await page.setViewportSize(tall);
    await tabStop(page, true);
    await expect.poll(async () => Math.abs((await scrolled(body(page))) - at)).toBeLessThan(2);
  });

  test(`dialog body, ${size}: where the window begins to scroll instead of it, a reader keeps the line, and back, with less motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await draw(page, { size, lines: 60 });
    await tabStop(page, true);
    const tall = page.viewportSize()!;
    const line = page.getByText("Line 25 of the body");
    await line.evaluate((el) => {
      const out = el.closest("[data-8gn1-dialog-body]")!;
      out.scrollTop += el.getBoundingClientRect().top - out.getBoundingClientRect().top;
    });
    const at = await scrolled(body(page));
    await page.setViewportSize({ width: tall.width, height: 200 });
    await tabStop(page, false);
    await expect(line).toBeInViewport({ ratio: 0.9 });
    await page.setViewportSize(tall);
    await tabStop(page, true);
    await expect.poll(async () => Math.abs((await scrolled(body(page))) - at)).toBeLessThan(2);
  });

  test(`dialog body, ${size}: a popover that is the last thing in it does not move the window when it opens`, async ({ page }) => {
    await draw(page, { size, lines: 3, last: true });
    const before = await box(win(page));
    await button(page, "More").click();
    await expect(page.locator("[data-8gn1-popover-content]")).toBeVisible();
    expect(await box(win(page))).toEqual(before);
  });
}

test("dialog body: in a step that a class of the client's hides, it is not seen", async ({ page }) => {
  await draw(page, { lines: 3, step: true });
  await expect(body(page)).toBeHidden();
});

test("dialog body: what is wider than it is reached with the keys also in a low window", async ({ page }) => {
  await draw(page, { lines: 20, wide: true });
  await page.setViewportSize({ width: 390, height: 200 });
  await expect.poll(() => win(page).evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(100);
  await tabStop(page, true);
});

// "Reduce motion" gives every element a transition of 0.01 ms, on all it has. A class that changes a size is then not in
// force until the next frame, and the window that measures at once saw its table squeezed, and turned back (#734).
for (const [width, height] of [[844, 390], [320, 568]] as const) {
  for (const inside of [false, true]) {
    for (const [rows, sentences] of [[2, 3], [2, 5], [8, 3], [8, 5]] as const) {
      test(`dialog body, less motion, ${width} by ${height}, ${rows} rows ${inside ? "in the body" : "beside it"}, ${sentences} sentences: laid out as with motion`, async ({ page }) => {
        test.skip(test.info().project.name !== "desktop", "The test sets its own window.");
        await page.setViewportSize({ width, height });
        const look = async () => {
          await draw(page, { size: "md", lines: 40, harbour: { rows, sentences, inside } });
          return win(page).evaluate((el) => {
            const table = el.querySelector("table")!.parentElement!;
            const inner = el.querySelector("[data-8gn1-dialog-body]")!;
            return { table: table.clientHeight, body: inner.clientHeight, all: el.scrollHeight, starts: el.scrollTop, focus: document.activeElement!.textContent };
          });
        };
        const moving = await look();
        await page.emulateMedia({ reducedMotion: "reduce" });
        const still = await look();
        expect(still).toEqual(moving);
        // Where the window scrolls as a whole, the table is not squeezed: its head and a row at least are seen. Where the
        // body keeps its six lines, the table gives way to it, with motion too.
        if (still.all > (await win(page).evaluate((el) => el.clientHeight))) expect(still.table).toBeGreaterThan(50);
      });
    }
  }
}

for (const motion of ["reduce", "no-preference"] as const) {
  test(`dialog body, motion ${motion}: what a Collapse beside it held is gone once it has closed`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: motion });
    await draw(page, { message: true });
    await page.getByRole("button", { name: "Understood" }).click();
    await expect(page.getByText("Understood")).toHaveCount(0);
  });
}

for (const size of ["md", "lg"] as const) {
  test(`dialog body, ${size}, less motion: with a table beside it, it never goes to and fro between its two ways to scroll`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await draw(page, { size, lines: 40, beside: true });
    for (let height = 340; height >= 220; height -= 10) {
      await page.setViewportSize({ width: 390, height });
      const changes = await body(page).evaluate(async (el) => {
        let count = 0;
        const watch = new MutationObserver((all) => (count += all.length));
        watch.observe(el, { attributes: true, attributeFilter: ["class"] });
        await new Promise((done) => setTimeout(done, 100));
        watch.disconnect();
        return count;
      });
      expect(changes, `${height} high`).toBeLessThan(5);
      if (await body(page).evaluate((el) => el.classList.contains("shrink-0"))) expect(await page.getByRole("table").evaluate((el) => el.parentElement!.clientHeight)).toBeGreaterThan(80);
    }
  });
}
