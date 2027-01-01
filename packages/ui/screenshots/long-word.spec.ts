import { join } from "node:path";
import { expect, type Page } from "@playwright/test";
import { test, twiceAsLarge } from "./large-text";
import type { Case } from "./long-word.page";

// A word too long for its line stays inside its part, and every other word keeps its letters together. Only a browser
// knows where a word stands.
const drawn = `/@fs${join(import.meta.dirname, "long-word.page.tsx")}`;
test.skip(({ viewport }) => viewport!.width < 640, "The file sets its own windows.");

const WORD = "W".repeat(100);
const PARTS = "[data-8gn1-dialog-title], [data-8gn1-dialog-description], [data-8gn1-dialog-body]";
const ADDRESS = `https://example.org/${"harbour/".repeat(20)}plan.pdf`;
const ORDINARY = "The harbour master approves every extraordinary arrangement before the afternoon tide turns again";
const THAI = "การจัดเตรียมท่าเรือสำหรับเรือบรรทุกสินค้าขนาดใหญ่ต้องได้รับอนุญาตจากเจ้าท่าก่อนเวลาน้ำขึ้นในช่วงบ่ายของวันนี้".repeat(2);

async function draw(page: Page, it: Case, width = 390) {
  await page.setViewportSize({ width, height: 844 });
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./long-word.page")).draw(one), [drawn, it] as const);
  // An EmptyState arrives in a movement, which starts a frame after it is drawn: it is measured where it comes to stand.
  await page.evaluate(async () => {
    for (let frame = 0; frame < 2; frame++) await new Promise(requestAnimationFrame);
    await Promise.all(document.getAnimations().map((a) => a.finished));
  });
  const window = page.locator("dialog[open]");
  if (it.what === "dialog" || it.what === "confirm" || it.what === "client" || it.inside === "dialog") {
    await expect(window).toBeVisible();
    await window.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  }
}

/** For each element that matches: how far a letter of it stands outside `box` around it, in pixels, and how far the box
 *  and itself scroll sideways. And the words shorter than 40 letters that are cut over two lines. */
const measure = (page: Page, parts: string, box: string) =>
  page.locator(parts).evaluateAll(
    (all, around) =>
      all.map((el) => {
        const frame = el.closest(around)!;
        const b = frame.getBoundingClientRect();
        const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let out = 0;
        const cut: string[] = [];
        while (texts.nextNode()) {
          const text = texts.currentNode as Text;
          for (const word of text.data.matchAll(/\S+/g)) {
            const range = document.createRange();
            range.setStart(text, word.index);
            range.setEnd(text, word.index + word[0].length);
            const lines = [...range.getClientRects()].filter((r) => r.width > 0);
            for (const r of lines) out = Math.max(out, r.right - b.right, b.left - r.left);
            if (word[0].length < 40 && new Set(lines.map((r) => Math.round(r.top))).size > 1) cut.push(word[0]);
          }
        }
        return { out: Math.round(out), sideways: Math.max(frame.scrollWidth - frame.clientWidth, el.scrollWidth - el.clientWidth), cut };
      }),
    box,
  );

const held = { out: 0, sideways: 0, cut: [] };
async function inside(page: Page, parts = PARTS, box = "dialog", count = 3) {
  expect(await measure(page, parts, box)).toEqual(Array(count).fill(held));
}

/** Where each letter stands, in the title and the description. */
const lines = (page: Page) =>
  page.locator(PARTS).evaluateAll((all) =>
    all.map((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return [...range.getClientRects()].map((r) => `${Math.round(r.left)} ${Math.round(r.top)} ${Math.round(r.width)}`);
    }),
  );

/** The same, as a browser draws it that breaks no long word. */
async function unbroken(page: Page) {
  await page.locator(PARTS).evaluateAll((all) => all.forEach((el) => ((el as HTMLElement).style.overflowWrap = "normal")));
  return lines(page);
}

for (const width of [390, 1280])
  for (const size of ["sm", "md", "lg"] as const)
    test(`long word: a ${size} dialog at ${width} wide`, async ({ page }) => {
      await draw(page, { what: "dialog", size }, width);
      await inside(page);
    });

test("long word: in the largest dialog the title stays clear of the cross", async ({ page }) => {
  for (const rtl of [false, true]) {
    await draw(page, { what: "dialog", size: "lg", rtl }, 1280);
    await inside(page);
    const cross = (await page.locator("[data-8gn1-dialog-corner]").boundingBox())!;
    const under = await page.locator("[data-8gn1-dialog-title], [data-8gn1-dialog-description]").evaluateAll(
      (all, c) =>
        all.flatMap((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return [...range.getClientRects()].filter((r) => r.right > c.x && r.left < c.x + c.width && r.bottom > c.y && r.top < c.y + c.height);
        }).length,
      cross,
    );
    expect(under).toBe(0);
  }
});

for (const size of ["sm", "md", "lg"] as const)
  test(`long word: a ${size} dialog from right to left`, async ({ page }) => {
    await draw(page, { what: "dialog", size, rtl: true });
    await inside(page);
  });

for (const rtl of [false, true])
  test(`long word: with large text${rtl ? ", from right to left" : ""}`, async ({ large }) => {
    const page = await large.page();
    await draw(page, { what: "dialog", rtl });
    await twiceAsLarge(page);
    await inside(page);
  });

test("long word: a ConfirmDialog", async ({ page }) => {
  await draw(page, { what: "confirm" });
  await inside(page, "[data-8gn1-dialog-title], [data-8gn1-dialog-description]", "dialog", 2);
});

test("long word: an address with slashes", async ({ page }) => {
  await draw(page, { what: "dialog", words: ADDRESS });
  await inside(page);
});

for (const [what, words] of [
  ["an ordinary long title", ORDINARY],
  ["a long Thai sentence", THAI],
] as const)
  test(`long word: ${what} breaks where it did before`, async ({ page }) => {
    await draw(page, { what: "dialog", words });
    await inside(page);
    const now = await lines(page);
    expect(now[0]!.length).toBeGreaterThan(1);
    expect(await unbroken(page)).toEqual(now);
  });

test("long word: a table, code and a field in the body keep their widths", async ({ page }) => {
  await draw(page, { what: "client" });
  const widths = () =>
    page
      .locator("dialog :is(td, pre, input, p.truncate)")
      .evaluateAll((all) => all.map((el) => `${el.tagName} ${Math.round(el.getBoundingClientRect().width)} ${el.scrollWidth} ${Math.round(el.getBoundingClientRect().height)}`));
  const now = await widths();
  // The table in a box of its own scrolls, and so does the code. The line that is cut short stays one line.
  const scrolls = await page.locator("dialog :is(div.overflow-x-auto:not([data-plain]), pre, p.truncate)").evaluateAll((all) => all.map((el) => el.scrollWidth > el.clientWidth + 1));
  expect(scrolls).toEqual([true, true, true]);
  expect(await page.locator("dialog [data-plain]").evaluateAll((all) => all.map((el) => el.scrollWidth > el.clientWidth + 1))).toEqual([false, true]);
  await page.locator("[data-8gn1-dialog-body]").evaluate((el) => ((el as HTMLElement).style.overflowWrap = "normal"));
  expect(await widths()).toEqual(now);
});

for (const [titleClass, wrap, spills] of [
  ["truncate", "break-word", false],
  ["wrap-normal", "normal", true],
  ["wrap-anywhere", "anywhere", false],
] as const)
  test(`long word: a client's ${titleClass} on the title wins`, async ({ page }) => {
    await draw(page, { what: "dialog", titleClass });
    const title = page.locator("[data-8gn1-dialog-title]");
    await expect(title).toHaveCSS("overflow-wrap", wrap);
    const [width, content, height] = await title.evaluate((el) => [el.clientWidth, el.scrollWidth, el.getBoundingClientRect().height]);
    if (titleClass === "truncate") expect(height).toBeLessThan(40);
    expect(content! > width! + 1).toBe(spills || titleClass === "truncate");
  });

test("long word: a card and a compact empty state", async ({ page }) => {
  await draw(page, { what: "parts" });
  await inside(page, "[data-box=card] :is(h3, p), [data-box=compact]", "[data-box]", 3);
});

test("long word: beside much text in a row, a card and a compact empty state cut no ordinary word", async ({ page }) => {
  await draw(page, { what: "parts" });
  await inside(page, "[data-box=row] :is(h3, p), [data-box=row-compact]", "[data-box]", 3);
});

for (const what of ["popover", "hover"] as const)
  test(`long word: a ${what === "hover" ? "HoverCard" : "Popover"} holds it`, async ({ page }) => {
    await draw(page, { what });
    await expect.poll(() => measure(page, `[data-box=${what}] h3`, "[data-box]")).toEqual([held]);
  });

const NOTES = "[data-box=banner] :is(.role-strong, .role-default), [data-box=empty] p";
const AROUND = "[data-box]";
/** The two texts of the Banner and the two of the EmptyState stay inside, and so does all else of them. */
async function notes(page: Page) {
  await inside(page, NOTES, AROUND, 4);
  const out = await page.locator("[data-box]").evaluateAll((all) =>
    all.flatMap((box) => {
      const frame = box.getBoundingClientRect();
      return [...box.querySelectorAll("*")].map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0 && (r.right > frame.right + 0.5 || r.left < frame.left - 0.5));
    }).length,
  );
  expect(out).toBe(0);
}
/** The picture and the button of the EmptyState stand in its middle, and the Banner's words clear of its cross. */
async function placed(page: Page) {
  const empty = (await page.locator("[data-box=empty]").boundingBox())!;
  for (const part of ["[data-box=empty] [data-mark]", "[data-box=empty] button"]) {
    const box = (await page.locator(part).boundingBox())!;
    expect(Math.abs(box.x + box.width / 2 - (empty.x + empty.width / 2)), part).toBeLessThan(1);
  }
  const under = await page.locator("[data-box=banner] button[aria-label=Close]").evaluate((cross) => {
    const c = cross.getBoundingClientRect();
    return [...cross.parentElement!.querySelectorAll(".role-strong, .role-default")].filter((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return [...range.getClientRects()].some((r) => r.right > c.left && r.left < c.right && r.bottom > c.top && r.top < c.bottom);
    }).length;
  });
  expect(under).toBe(0);
}

for (const rtl of [false, true])
  test(`long word: a Banner and an EmptyState${rtl ? " from right to left" : ""}`, async ({ page }) => {
    for (const words of [WORD, ADDRESS]) {
      await draw(page, { what: "notes", words, rtl }, 1280);
      await notes(page);
      await placed(page);
    }
  });

test("long word: a Banner and an EmptyState with large text", async ({ large }) => {
  const page = await large.page();
  await draw(page, { what: "notes" });
  await twiceAsLarge(page);
  await notes(page);
  await placed(page);
});

for (const around of ["card", "dialog"] as const)
  test(`long word: a Banner and an EmptyState in a ${around}`, async ({ page }) => {
    await draw(page, { what: "notes", inside: around }, 1280);
    await notes(page);
    await placed(page);
  });

// A table makes a column as wide as its longest word, as it does for all text in a cell. Its frame scrolls, and the
// page does not.
test("long word: an EmptyState in a table scrolls in the table's frame", async ({ page }) => {
  await draw(page, { what: "notes", inside: "table" });
  await inside(page, "[data-box=empty] p", AROUND, 2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

/** Each letter's place in the two parts, and the parts' own sizes. */
const noteLines = (page: Page) =>
  page.locator(`${NOTES}, ${AROUND}, [data-box] button, [data-mark]`).evaluateAll((all) =>
    all.map((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      // From the corner of the box around the two parts: WebKit moves the whole page a little under a new style sheet.
      const from = el.closest("[data-around]")!.getBoundingClientRect();
      return [el.getBoundingClientRect(), ...range.getClientRects()].map((r) => [r.x - from.x, r.y - from.y, r.width, r.height].map((n) => n.toFixed(1)).join(" "));
    }),
  );
/** The same parts as a browser draws them without the repair. */
async function asBefore(page: Page) {
  await page.addStyleTag({ content: "[data-box], [data-box] * { overflow-wrap: normal !important; max-width: none !important } [data-box=empty], [data-box=banner] > div { grid-template-columns: none !important }" });
  return noteLines(page);
}

for (const [what, words] of [
  ["short words", "Saved"],
  ["ordinary long sentences", ORDINARY],
  ["long Thai sentences", THAI],
] as const)
  test(`long word: a Banner and an EmptyState with ${what} keep their places`, async ({ page }) => {
    await draw(page, { what: "notes", words }, 1280);
    await notes(page);
    const now = await noteLines(page);
    expect(await asBefore(page)).toEqual(now);
  });

test("long word: beside much text in a row, no ordinary word of a Banner, an EmptyState or a description is cut", async ({ page }) => {
  await draw(page, { what: "notes-row" });
  await inside(page, `${NOTES}, [data-box=card] p`, AROUND, 5);
});

test("long word: a card with only a description cuts no ordinary word beside much text", async ({ page }) => {
  await draw(page, { what: "lone" });
  await inside(page, "[data-box=card] p", AROUND, 1);
});
