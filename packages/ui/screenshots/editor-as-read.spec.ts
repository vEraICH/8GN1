import { join } from "node:path";
import { expect, type Locator, type Page, test as base } from "@playwright/test";
import type { Case, Owner } from "./editor-as-read.page";
import { test, twiceAsLarge } from "./large-text";
import { toldApart } from "./told-apart";

// Reading and editing show the same (#432, #440): what only a browser can say, because only a browser lays out lines,
// boxes and list numbers.
const drawn = `/@fs${join(import.meta.dirname, "editor-as-read.page.tsx")}`;

const rich = (page: Page) => page.locator(".ProseMirror");
const reader = (page: Page) => page.locator('[data-part="reader"] [data-8gn1-markdown]');
const holds = (page: Page) => page.evaluate(() => (window as unknown as { owner: Owner }).owner.holds());
const given = (page: Page) => page.evaluate(() => (window as unknown as { owner: Owner }).owner.given);
const boxes = (page: Page) => rich(page).getByRole("checkbox", { name: "done" });
const UNDO = "ControlOrMeta+z";
const TICK = "ControlOrMeta+Shift+Enter";

async function draw(page: Page, it: Case, rtl = false) {
  await page.goto("/");
  await page.evaluate(
    async ([from, one, right]) => {
      if (right) document.documentElement.dir = "rtl";
      ((await import(from)) as typeof import("./editor-as-read.page")).draw(one);
    },
    [drawn, it, rtl] as const,
  );
  if (it.only !== "reader") await expect(rich(page)).toBeVisible();
  else await expect(reader(page)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** A press on the words puts the cursor there. The engine hears of it from the browser a moment later, sooner than any person's next key but not
 *  sooner than a test's, so the test waits that moment. */
async function cursorIn(page: Page, words: string) {
  // On the words themselves: the middle of a paragraph of two lines is between them.
  const where = await at(rich(page), words);
  await rich(page).click({ position: { x: where.x + 5, y: where.y + 5 } });
  await page.waitForTimeout(100);
}

/** Where a word starts, from the left top of the box it is in. */
const at = (box: Locator, word: string) =>
  box.evaluate((root, word) => {
    const all = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = all.nextNode() as Text | null; node; node = all.nextNode() as Text | null) {
      const from = node.data.indexOf(word);
      if (from < 0) continue;
      const range = document.createRange();
      range.setStart(node, from);
      range.setEnd(node, from + word.length);
      const r = range.getBoundingClientRect();
      const own = root.getBoundingClientRect();
      return { x: r.left - own.left, right: own.right - r.right, y: r.top - own.top };
    }
    throw new Error(`no "${word}"`);
  }, word);
/** Whether the second word starts on a line under the first, at the left edge of its block. */
async function under(box: Locator, first: string, second: string) {
  const [a, b] = [await at(box, first), await at(box, second)];
  return b.y > a.y + 10 && Math.abs(b.x - a.x) < 2;
}

const BREAKS = "Alpha is done\nBravo is next.\n\n- Charlie item\n  Delta goes on\n\n> Echo quote\n> Foxtrot line\n\n**Golf\nHotel** and a backslash\\\nIndia after it";
const PAIRS = [["Alpha", "Bravo"], ["Charlie", "Delta"], ["Echo", "Foxtrot"], ["Golf", "Hotel"]] as const;

base("as read: a single line break is a line in Rich as in Markdown, and nothing is written for it", async ({ page }) => {
  await draw(page, { value: BREAKS });
  for (const box of [rich(page), reader(page)]) {
    for (const [first, second] of PAIRS) expect(await under(box, first, second), `${first}, ${second}`).toBe(true);
    expect((await at(box, "India")).y).toBeGreaterThan((await at(box, "backslash")).y + 10);
  }
  await rich(page).click();
  await page.keyboard.press("ArrowDown");
  expect(await given(page)).toEqual([]);
});

base("as read: two spaces before a break open in Markdown mode, and the text stays letter for letter", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(async (from) => ((await import(from)) as typeof import("./editor-as-read.page")).draw({ value: "Alpha  \nBravo" }), drawn);
  await expect(page.locator("textarea")).toHaveValue("Alpha  \nBravo");
  expect(await given(page)).toEqual([]);
});

base("as read: the cursor goes to both sides of a break, and what is written keeps it", async ({ page }) => {
  await draw(page, { value: "Alpha one\nBravo two", only: "editor" });
  const where = await at(rich(page), "one");
  const box = (await rich(page).boundingBox())!;
  await page.mouse.click(box.x + box.width - 5, box.y + where.y + 5);
  await page.keyboard.type("A");
  expect(await holds(page)).toBe("Alpha oneA\nBravo two");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Home");
  await page.keyboard.type("B");
  expect(await holds(page)).toBe("Alpha oneA\nBBravo two");
  // Backspace at the start of the second line takes the break away, and Undo brings it back.
  await page.keyboard.press("ArrowLeft");
  await page.waitForTimeout(600); // longer than the history takes two changes side by side for one
  await page.keyboard.press("Backspace");
  expect(await holds(page)).toBe("Alpha oneABBravo two");
  await page.keyboard.press(UNDO);
  expect(await holds(page)).toBe("Alpha oneA\nBBravo two");
});

base("as read: a break made with Shift and Enter is one line in both", async ({ page }) => {
  await draw(page, { value: "Alpha" });
  await cursorIn(page, "Alpha");
  await page.keyboard.press("End");
  await page.keyboard.press("Shift+Enter");
  await page.keyboard.type("Bravo");
  await expect.poll(() => holds(page)).toBe("Alpha\\\nBravo");
  for (const box of [rich(page), reader(page)]) {
    const [a, b] = [await at(box, "Alpha"), await at(box, "Bravo")];
    const line = await box.locator("p").evaluate((p) => parseFloat(getComputedStyle(p).lineHeight));
    expect(b.y - a.y).toBeGreaterThan(line - 3);
    expect(b.y - a.y).toBeLessThan(line + 3); // one line down, not two
  }
});

base("as read: a break at the end of a paragraph writes nothing, and a text of breaks alone is left as it is", async ({ page }) => {
  await draw(page, { value: "Alpha\n\nBravo" });
  await cursorIn(page, "Alpha");
  await page.keyboard.press("End");
  await page.keyboard.press("Shift+Enter");
  // The line is there to write on. Markdown has no break at the end of a paragraph, so the text is as it was.
  expect(await holds(page)).toBe("Alpha\n\nBravo");
  await page.goto("/");
  await page.evaluate(async (from) => ((await import(from)) as typeof import("./editor-as-read.page")).draw({ value: "\\\n\\\n" }), drawn);
  await expect(page.locator("textarea")).toHaveValue("\\\n\\\n");
  expect(await given(page)).toEqual([]);
});

base("as read: an empty line between two breaks is one line in both, and is read as it was made", async ({ page }) => {
  await draw(page, { value: "Alpha\nBravo" });
  await cursorIn(page, "Alpha");
  await page.keyboard.press("End");
  await page.keyboard.press("Shift+Enter");
  await expect.poll(() => holds(page)).toBe("Alpha\\\n\\\nBravo");
  for (const box of [rich(page), reader(page)]) {
    const [a, b] = [await at(box, "Alpha"), await at(box, "Bravo")];
    const line = await box.locator("p").evaluate((p) => parseFloat(getComputedStyle(p).lineHeight));
    expect(Math.abs(b.y - a.y - 2 * line)).toBeLessThan(3);
  }
});

base("as read: a line made bold with the break behind it is bold in both, with no star to be read", async ({ page }) => {
  await draw(page, { value: "Alpha\nBravo" });
  await cursorIn(page, "Alpha");
  await page.keyboard.press("Home");
  await page.keyboard.press("Shift+ArrowDown");
  await page.waitForTimeout(100); // as `cursorIn` says: the engine hears of a choice a moment later
  await page.keyboard.press("ControlOrMeta+b");
  await expect.poll(() => holds(page)).toBe("**Alpha**\nBravo");
});

base("as read: Enter at the start of a line that a single break begins leaves no empty line above it", async ({ page }) => {
  await draw(page, { value: "Alpha\nBravo" });
  await cursorIn(page, "Bravo");
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  await expect.poll(() => holds(page)).toBe("Alpha\n\nBravo");
  const [a, b] = [await at(rich(page), "Alpha"), await at(rich(page), "Bravo")];
  const [c, d] = [await at(reader(page), "Alpha"), await at(reader(page), "Bravo")];
  if (page.viewportSize()!.width >= 640) expect(Math.abs(b.y - a.y - (d.y - c.y))).toBeLessThan(2);
  await page.keyboard.press(UNDO);
  await expect.poll(() => holds(page)).toBe("Alpha\nBravo");
});

base('as read: "/" opens the blocks on a line that a single break began, as it looks to be one', async ({ page }) => {
  await draw(page, { value: "Alpha\nBravo", only: "editor" });
  await cursorIn(page, "Bravo");
  await page.keyboard.press("End");
  await page.keyboard.press("Home");
  await page.keyboard.type("/quote");
  await page.keyboard.press("Enter");
  await expect.poll(() => holds(page)).toBe("Alpha\n\n> Bravo");
});

const TASKS = "- [x] Alpha done\n- [ ] Bravo open\n  - [ ] Charlie under\n\nDelta between:\n\n- Echo plain";

/** The box as it is seen, and the place of the first word of its task beside it. */
const seen = async (root: Locator, nth: number, word: string) => {
  const own = (await root.boundingBox())!;
  const box = (await root.locator('input[type="checkbox"]').nth(nth).boundingBox())!;
  const text = await at(root, word);
  return { dx: box.x - own.x - text.x, dy: box.y - own.y - text.y, width: box.width, x: box.x - own.x, right: own.x + own.width - (box.x + box.width) };
};

for (const compact of [false, true]) {
  base(`as read: the box of a task stands and looks in Rich as in Markdown${compact ? ", compact" : ""}`, async ({ page }) => {
    await draw(page, { value: TASKS, compact });
    await expect(boxes(page)).toHaveCount(3);
    expect(await boxes(page).evaluateAll((all) => all.map((one) => one.getAttribute("aria-checked")))).toEqual(["true", "false", "false"]);
    for (const [nth, word] of ["Alpha", "Bravo", "Charlie"].entries()) {
      const [a, b] = [await seen(rich(page), nth, word), await seen(reader(page), nth, word)];
      expect(b.width, word).toBe(a.width);
      expect(Math.abs(a.dx - b.dx), `${word}: across`).toBeLessThan(1);
      // The line of the reader on a phone is another step; at a desk the two are the same.
      if (page.viewportSize()!.width >= 640) expect(Math.abs(a.dy - b.dy), `${word}: up and down`).toBeLessThanOrEqual(1.5);
    }
  });
}

base("as read: a press on the box ticks the task, and Undo takes back the tick alone", async ({ page }) => {
  await draw(page, { value: TASKS, only: "editor" });
  await cursorIn(page, "Echo plain");
  await page.keyboard.press("End");
  await page.keyboard.type(" words");
  await boxes(page).nth(1).click();
  await expect.poll(() => holds(page)).toContain("- [x] Bravo open");
  await expect(boxes(page).nth(1)).toHaveAttribute("aria-checked", "true");
  // The focus and the cursor stayed in the text.
  await page.keyboard.type("!");
  await expect.poll(() => holds(page)).toContain("Echo plain words!");
  await page.keyboard.press(UNDO);
  expect(await holds(page)).toContain("Echo plain words\n".trim());
  expect(await holds(page)).toContain("- [x] Bravo open");
  await page.keyboard.press(UNDO);
  expect(await holds(page)).toContain("- [ ] Bravo open");
  expect(await holds(page)).toContain("Echo plain words");
});

base("as read: a box pressed without the cursor in the editor does not take the focus", async ({ page }) => {
  await draw(page, { value: TASKS, only: "editor" });
  await boxes(page).first().click();
  await expect.poll(() => holds(page)).toContain("- [ ] Alpha done");
  expect(await page.evaluate(() => !!document.activeElement?.closest(".ProseMirror"))).toBe(false);
});

base("as read: Ctrl or Cmd with Shift and Enter ticks the task of the cursor, the innermost, once while held", async ({ page }) => {
  await draw(page, { value: TASKS, only: "editor" });
  await cursorIn(page, "Charlie under");
  await page.keyboard.press(TICK);
  await expect.poll(() => holds(page)).toContain("- [x] Charlie under");
  expect(await holds(page)).toContain("- [ ] Bravo open");
  await page.keyboard.down("ControlOrMeta");
  await page.keyboard.down("Shift");
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter"); // the key repeats
  await page.keyboard.up("Enter");
  await page.keyboard.up("Shift");
  await page.keyboard.up("ControlOrMeta");
  await expect.poll(() => holds(page)).toContain("- [ ] Charlie under");
});

base("as read: a box that has the focus is ticked with Space, and no box is a stop of Tab", async ({ page }) => {
  await draw(page, { value: TASKS, only: "editor" });
  await cursorIn(page, "Delta between");
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.getAttribute("role"))).not.toBe("checkbox");
  await boxes(page).first().focus();
  await page.keyboard.press("Space");
  await expect.poll(() => holds(page)).toContain("- [ ] Alpha done");
});

base("as read: a disabled editor's boxes say so and do nothing, also when it is disabled later", async ({ page }) => {
  await draw(page, { value: TASKS, only: "editor" });
  await cursorIn(page, "Alpha done");
  await page.evaluate(() => (window as unknown as { owner: Owner }).owner.disable(true));
  await expect(boxes(page).first()).toHaveAttribute("aria-disabled", "true");
  await boxes(page).first().click({ force: true });
  await page.keyboard.press(TICK);
  expect(await given(page)).toEqual([]);
  await page.evaluate(() => (window as unknown as { owner: Owner }).owner.disable(false));
  await boxes(page).first().click();
  await expect.poll(() => holds(page)).toContain("- [ ] Alpha done");
});

base("as read: a text that the app puts in while a person writes has its own boxes, and they work", async ({ page }) => {
  await draw(page, { value: TASKS, only: "editor" });
  await cursorIn(page, "Delta between");
  await page.keyboard.type("x");
  await page.evaluate(() => (window as unknown as { owner: Owner }).owner.put("- [ ] Other\n- [x] Second"));
  await expect(boxes(page)).toHaveCount(2);
  await boxes(page).first().click();
  await expect.poll(() => holds(page)).toBe("- [x] Other\n- [x] Second");
});

base("as read: by finger each box is 44 pixels wide, takes nothing from the text, and a press hits the one it is on", async ({ browser }, info) => {
  base.skip(info.project.name !== "phone", "A finger.");
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await draw(page, { value: "- [ ] Alpha one\n- [ ] Bravo two\n- [ ] Charlie three\n\nDelta under the list", only: "editor" });
  const hit = (x: number, y: number) => page.evaluate(([x, y]) => document.elementFromPoint(x!, y!)?.closest('[role="checkbox"]')?.closest("li")?.textContent?.split(" ")[0] ?? null, [x, y] as const);
  const own = (await rich(page).boundingBox())!;
  for (const [nth, word] of ["Alpha", "Bravo", "Charlie"].entries()) {
    const area = (await boxes(page).nth(nth).boundingBox())!;
    const drawnBox = (await boxes(page).nth(nth).locator("input").boundingBox())!;
    const text = await at(rich(page), word);
    expect(area.width, word).toBeGreaterThanOrEqual(43.9);
    expect(Math.abs(area.x + area.width - (own.x + text.x)), `${word}: ends where the text starts`).toBeLessThan(1);
    const middle = drawnBox.y + drawnBox.height / 2;
    for (const y of [middle - 9, middle, middle + 11]) expect(await hit(drawnBox.x + 7, y), `${word} at ${y - middle}`).toBe(word);
    expect(await hit(area.x + 2, middle), `${word}: at the far end of its area`).toBe(word);
    expect(await hit(own.x + text.x + 3, middle), `${word}: on its text`).toBeNull();
  }
  // Under the list the area of the last box does not lie over the text that follows.
  const next = await at(rich(page), "Delta");
  for (const dy of [1, 10, 18]) expect(await hit(own.x + next.x + 3, own.y + next.y + dy)).toBeNull();
  const middle = (await boxes(page).nth(1).locator("input").boundingBox())!;
  await page.touchscreen.tap(middle.x - 15, middle.y + 7);
  await expect.poll(() => holds(page)).toBe("- [ ] Alpha one\n- [x] Bravo two\n- [ ] Charlie three\n\nDelta under the list");
  expect(await page.evaluate(() => !!document.activeElement?.closest(".ProseMirror"))).toBe(false); // no keyboard on the screen
  await context.close();
});

base("as read: in forced colours a done task is told from an open one, and two open ones are not", async ({ page, browserName }) => {
  base.skip(browserName === "webkit", "Safari has no forced colours.");
  await page.emulateMedia({ forcedColors: "active" });
  await draw(page, { value: "- [ ] Alpha\n- [ ] Bravo\n- [ ] Charlie", only: "editor" });
  // A tick in the browser's own box is a shape, which `toldApart` does not look at: the pictures of one box, open, done and open again, are
  // compared. One box, because the same drawing in two places is not smoothed the same way in every engine.
  const shot = () => boxes(page).nth(1).locator("input").screenshot();
  const open = await shot();
  await boxes(page).nth(1).click();
  await expect(boxes(page).nth(1)).toHaveAttribute("aria-checked", "true");
  await page.mouse.move(0, 0);
  expect((await shot()).equals(open)).toBe(false);
  await boxes(page).nth(1).click();
  await expect(boxes(page).nth(1)).toHaveAttribute("aria-checked", "false");
  await page.mouse.move(0, 0);
  expect((await shot()).equals(open)).toBe(true);
  expect(await toldApart(boxes(page).nth(1), boxes(page).nth(2))).toBe(false);
});

const SIDES = "- Alpha bullet\n  - Bravo under\n\n1. Charlie number\n\n> Delta quote\n>\n> - Echo in it\n\nbetween\n\n- [ ] Foxtrot task";

/** On each side of the box of the text, the room beside each word, and the edge of the quote. */
const sides = async (root: Locator, rtl: boolean) => ({
  // The word at the reader's edge: in an English phrase that stands from right to left, the last one.
  words: await Promise.all((rtl ? ["bullet", "under", "number", "quote", "it", "task"] : ["Alpha", "Bravo", "Charlie", "Delta", "Echo", "Foxtrot"]).map((word) => at(root, word))),
  quote: await root.locator("blockquote").evaluate((el) => [parseFloat(getComputedStyle(el).borderLeftWidth), parseFloat(getComputedStyle(el).borderRightWidth)]),
});

for (const rtl of [false, true]) {
  base(`as read: bullets, numbers, boxes and the quote's line stand on the reader's side${rtl ? ", from right to left" : ""}`, async ({ page }) => {
    await draw(page, { value: SIDES }, rtl);
    for (const root of [rich(page), reader(page)]) {
      const { words, quote } = await sides(root, rtl);
      const room = words.map((word) => (rtl ? word.right : word.x));
      expect(quote).toEqual(rtl ? [0, 2] : [2, 0]);
      // Alpha, its list's room; Bravo, one deeper; Charlie and Foxtrot, as Alpha.
      expect(room[0]).toBeGreaterThanOrEqual(23);
      expect(room[1]!).toBeGreaterThan(room[0]! + 20);
      expect(Math.abs(room[2]! - room[0]!)).toBeLessThan(2);
      expect(Math.abs(room[5]! - room[0]!)).toBeLessThan(2);
      const box = await seen(root, 0, rtl ? "task" : "Foxtrot");
      expect(rtl ? box.right : box.x).toBeGreaterThanOrEqual(0); // inside the column
      expect(rtl ? box.right : box.x).toBeLessThan(room[5]! - 13); // before its words, on that side
    }
  });
}

/** For each numbered list: the room before its items, and the width of its widest number. */
const numbers = (root: Locator) =>
  root.locator("ol").evaluateAll((lists) =>
    lists.map((ol) => {
      const item = ol.querySelector("li")!;
      const last = Number(ol.getAttribute("start") ?? 1) + ol.children.length - 1;
      // The number of a list cannot be asked for its width. The browser draws it in figures of one width, so the same is written once and measured.
      const pen = document.body.appendChild(document.createElement("span"));
      const style = getComputedStyle(item);
      pen.style.cssText = `position: absolute; white-space: pre; font-family: ${style.fontFamily}; font-size: ${style.fontSize}; font-weight: ${style.fontWeight}; font-variant-numeric: tabular-nums; letter-spacing: ${style.letterSpacing}`;
      pen.textContent = `${last}. `;
      const number = pen.getBoundingClientRect().width;
      pen.remove();
      return { room: parseFloat(getComputedStyle(ol).paddingInlineStart), number, items: ol.children.length };
    }),
  );
const LONG = "100. Alpha\n101. Bravo\n\ntext\n\n1000. Charlie\n\ntext\n\n98. Delta\n99. Echo\n100. Foxtrot\n\ntext\n\n9. Golf\n10. Hotel";

for (const compact of [false, true]) {
  base(`as read: a long number stays inside the text, and a short list does not move${compact ? ", compact" : ""}`, async ({ page }) => {
    await draw(page, { value: LONG, compact });
    for (const root of [rich(page), reader(page)]) {
      const lists = await numbers(root);
      const short = await root.locator("ol").last().evaluate((ol) => ol.getAttribute("style"));
      expect(short ?? "").not.toContain("padding");
      for (const list of lists.slice(0, 3)) expect(list.room, `${list.number}`).toBeGreaterThanOrEqual(list.number);
    }
  });
}

test("as read: with text twice as large, boxes and long numbers stay inside the text", async ({ large }) => {
  const page = await large.page();
  await draw(page, { value: `${TASKS}\n\n1000. Zulu`, only: "editor" });
  await twiceAsLarge(page);
  const [list] = await numbers(rich(page));
  expect(list!.room).toBeGreaterThanOrEqual(list!.number);
  for (const [nth, word] of ["Alpha", "Bravo", "Charlie"].entries()) {
    const box = await seen(rich(page), nth, word);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.dx).toBeLessThan(-box.width);
  }
});

base("as read: a list in a list in a quote, a long word in a done task, and a task list beside a plain one", async ({ page }) => {
  const word = "Donaudampfschifffahrtsgesellschaftskapitaensmuetzenhalterungsschraubenschluessel";
  await draw(page, { value: `> - [x] ${word}\n>   - [ ] deeper\n>   - plain` });
  for (const root of [rich(page), reader(page)]) {
    expect(await root.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await expect(root.locator('input[type="checkbox"]')).toHaveCount(2);
  }
  expect((await seen(rich(page), 0, "Donau")).x).toBeGreaterThanOrEqual(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
