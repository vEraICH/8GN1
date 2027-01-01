import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import type { Case, Owner } from "./editor-link.page";

// "/" at the start of a line opens the blocks of "Insert" where the text is. In Rich the engine holds the text, the cursor
// and the history, so only a real browser can say what a key did.
const drawn = `/@fs${join(import.meta.dirname, "editor-link.page.tsx")}`;

const rich = (page: Page) => page.locator(".ProseMirror");
const box = (page: Page) => page.locator("textarea");
const tool = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const list = (page: Page) => page.getByRole("listbox", { name: "Insert a block" });
const options = (page: Page) => list(page).getByRole("option");
const chosen = (page: Page) => list(page).getByRole("option", { selected: true });
const holds = (page: Page) => page.evaluate(() => (window as unknown as { owner: Owner }).owner.holds());
const heard = (page: Page) => page.evaluate(() => (window as unknown as { owner: Owner }).owner.heard);
const UNDO = "ControlOrMeta+z";
const REDO = "ControlOrMeta+Shift+z";
const ALL = ["Heading", "Quote", "Code block", "Table", "Task list"];

async function draw(page: Page, it: Case = { value: "" }) {
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./editor-link.page")).draw(one), [drawn, it] as const);
  if (it.dialog) await tool(page, "Open").click();
  await expect(tool(page, "Bold")).toBeEnabled();
}
/** An empty text with the cursor in it, and what was typed. */
async function type(page: Page, words: string, it?: Case) {
  await draw(page, it);
  await rich(page).click();
  await page.keyboard.type(words);
}
/** Puts the cursor in the text that holds these words, so many letters after they begin. */
async function cursor(page: Page, words: string, after = words.length) {
  await rich(page).evaluate(
    async (text, [words, after]) => {
      (text as HTMLElement).focus();
      const walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
      let node = walk.nextNode() as Text;
      while (!node.data.includes(words)) node = walk.nextNode() as Text;
      getSelection()!.collapse(node, node.data.indexOf(words) + after);
      await new Promise((done) => setTimeout(done, 50)); // the engine hears of it after this turn
    },
    [words, after] as const,
  );
}

test.describe("editor slash", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name === "phone", "Keys and a mouse. The tests of the places set their own widths."));

  // What each block is in the text, with one letter written into it.
  for (const [letters, name, written] of [
    ["", "Heading", "## x"],
    ["quo", "Quote", "> x"],
    ["code", "Code block", "```\nx\n```"],
    ["tab", "Table", "| x  |    |\n| :- | :- |\n|    |    |"],
    ["task", "Task list", "- [ ] x"],
  ] as const) {
    test(`editor slash: ${name} is put where "/${letters}" was typed, as one step of Undo`, async ({ page }) => {
      await type(page, `/${letters}`);
      await expect(options(page)).toHaveText(letters === "" ? ALL : [name]);
      await page.keyboard.press("Enter");
      await expect(list(page)).toHaveCount(0);
      await page.keyboard.press(UNDO);
      await expect.poll(() => holds(page)).toBe(`/${letters}`);
      await expect(list(page)).toHaveCount(0);
      await page.keyboard.press(REDO);
      await page.keyboard.type("x");
      await expect.poll(() => holds(page)).toBe(written);
    });
  }

  test("editor slash: the letters filter, the arrows go round, and the text points at the chosen one", async ({ page }) => {
    await type(page, "/");
    await expect(options(page)).toHaveText(ALL);
    await expect(chosen(page)).toHaveText("Heading");
    await page.keyboard.press("ArrowUp");
    await expect(chosen(page)).toHaveText("Task list");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(chosen(page)).toHaveText("Quote");
    await expect(rich(page)).toHaveAttribute("aria-activedescendant", (await chosen(page).getAttribute("id"))!);
    await expect(rich(page)).toHaveAttribute("aria-controls", (await list(page).getAttribute("id"))!);
    await page.keyboard.type("ta");
    await expect(options(page)).toHaveText(["Table", "Task list"]);
    await expect(chosen(page)).toHaveText("Table");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Tab");
    await page.keyboard.type("x");
    await expect.poll(() => holds(page)).toBe("- [ ] x");
    await expect(rich(page)).not.toHaveAttribute("aria-activedescendant", /./);
    await expect(rich(page)).not.toHaveAttribute("aria-controls", /./);
  });

  test("editor slash: letters that name no block close the list, and Enter is the text's again", async ({ page }) => {
    await type(page, "/zz");
    await expect(list(page)).toHaveCount(0);
    await page.keyboard.press("Enter");
    await page.keyboard.type("x");
    await expect.poll(() => holds(page)).toBe("/zz\n\nx");
  });

  test("editor slash: Escape closes the list and leaves the slash, and only the next Escape reaches the app", async ({ page }) => {
    await type(page, "/ta");
    await page.keyboard.press("Escape");
    await expect(list(page)).toHaveCount(0);
    await expect.poll(() => holds(page)).toBe("/ta");
    expect(await heard(page)).not.toContain("Escape");
    await page.keyboard.press("Escape");
    expect(await heard(page)).toContain("Escape");
  });

  test("editor slash: in a dialog, Escape closes the list and the dialog stays", async ({ page }) => {
    await type(page, "/", { value: "", dialog: true });
    await expect(list(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(list(page)).toHaveCount(0);
    // A dialog that closes is still drawn for a moment, so its state is asked.
    await expect(page.getByRole("dialog", { name: "Edit" })).toHaveAttribute("data-state", "open");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Edit" })).toHaveCount(0);
  });

  test("editor slash: Ctrl or Cmd with Enter stays the app's, and does not choose", async ({ page }) => {
    await type(page, "/quo");
    await page.keyboard.press("ControlOrMeta+Enter");
    expect((await heard(page)).filter((key) => key === "Mod+Enter")).toHaveLength(1);
    await expect(rich(page).locator("blockquote")).toHaveCount(0);
  });

  test("editor slash: the Enter that chooses is not handed to the app", async ({ page }) => {
    await type(page, "/quo");
    await page.keyboard.press("Enter");
    await expect(rich(page).locator("blockquote")).toHaveCount(1);
    expect(await heard(page)).not.toContain("Enter");
  });

  test("editor slash: the Enter that chose writes no new lines while it is held", async ({ page }) => {
    await type(page, "/quo");
    for (let i = 0; i < 4; i++) await page.keyboard.down("Enter"); // the second and later ones are repeats
    await page.keyboard.up("Enter");
    await page.keyboard.type("x");
    await expect.poll(() => holds(page)).toBe("> x");
    // A new press is a new line again.
    await page.keyboard.press("Enter");
    await page.keyboard.type("y");
    await expect.poll(() => holds(page)).toBe("> x\n>\n> y");
  });

  test("editor slash: in the Markdown mode too, the held Enter writes no new lines", async ({ page }) => {
    await draw(page);
    await tool(page, "Markdown (MD)").click();
    await box(page).click();
    await page.keyboard.type("/quo");
    await expect(box(page)).toHaveAttribute("aria-activedescendant", (await chosen(page).getAttribute("id"))!);
    for (let i = 0; i < 4; i++) await page.keyboard.down("Enter");
    await page.keyboard.up("Enter");
    await expect(box(page)).toHaveValue("> quote");
    // A new press writes over the chosen word, as before.
    await page.keyboard.press("Enter");
    await expect(box(page)).toHaveValue("> \n");
  });

  test("editor slash: Shift with Enter breaks the line, and does not choose", async ({ page }) => {
    await type(page, "/quo");
    await page.keyboard.press("Shift+Enter");
    await page.keyboard.type("x");
    await expect.poll(() => holds(page)).toBe("/quo\\\nx");
  });

  test("editor slash: what is typed a while after a choice is a step of Undo of its own", async ({ page }) => {
    await type(page, "/quo");
    await page.keyboard.press("Enter");
    await page.keyboard.type("one");
    await page.waitForTimeout(600); // the engine begins a new step after half a second
    await page.keyboard.type(" two");
    await page.keyboard.press(UNDO);
    await expect.poll(() => holds(page)).toBe("> one");
  });

  test("editor slash: an Enter of the input method, marked 229, does not choose", async ({ page }) => {
    await type(page, "/quo");
    await rich(page).evaluate((text) => text.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true })));
    // The engine takes this made-up key for a plain Enter. What counts: no block was chosen, and the letters stand.
    await expect.poll(() => holds(page)).toMatch(/^\/quo/);
    await expect(rich(page).locator("blockquote")).toHaveCount(0);
  });

  test("editor slash: a word in Japanese stays whole, before a slash and after one", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "Only Chromium lets a test play the input method.");
    await type(page, "");
    const keyboard = await page.context().newCDPSession(page);
    const compose = async (steps: string[], word: string) => {
      for (const text of steps) await keyboard.send("Input.imeSetComposition", { text, selectionStart: text.length, selectionEnd: text.length });
      await keyboard.send("Input.insertText", { text: word });
    };
    await compose(["n", "に", "にほ", "にほん"], "日本");
    await expect.poll(() => holds(page)).toBe("日本");
    await page.keyboard.press("Enter");
    await page.keyboard.type("/");
    await expect(list(page)).toBeVisible();
    await compose(["n", "に", "にほん"], "日本");
    await expect(list(page)).toHaveCount(0);
    await expect.poll(() => holds(page)).toBe("日本\n\n/日本");
  });

  // Where a block cannot go, or "/" means something else. `stands`: the part of the text the "/" must have gone into.
  for (const [place, value, keys, stands, as] of [
    ["a list", "- one", ["Enter", "/"], "li:nth-child(2)", "/"],
    ["a quote", "> one", ["Enter", "/"], "blockquote p:nth-child(2)", "/"],
    ["a code block", "```\none\n```", ["Enter", "/"], "pre code", "one\n/"],
    ["a table", "| one | two |\n| :-- | :-- |\n| a   | b   |", [" ", "/"], "th:first-child", "one /"],
    ["the middle of a line", "one", [" ", "/"], "p", "one /"],
  ] as const) {
    test(`editor slash: in ${place} a slash is only a slash`, async ({ page }) => {
      await draw(page, { value });
      await cursor(page, "one");
      for (const key of keys) {
        if (key === "Enter") await page.keyboard.press(key);
        else await page.keyboard.type(key);
      }
      await expect(rich(page).locator(stands)).toHaveText(as, { useInnerText: false });
      await expect(list(page)).toHaveCount(0);
    });
  }

  test("editor slash: in a heading a slash is only a slash", async ({ page }) => {
    await draw(page, { value: "## /tb" });
    await cursor(page, "/tb", 2);
    await page.keyboard.type("a"); // "/ta" now stands before the cursor, which would name "Table"
    await expect(rich(page).locator("h2")).toHaveText("/tab");
    await expect(list(page)).toHaveCount(0);
  });

  test("editor slash: at the start of a second paragraph the list opens", async ({ page }) => {
    await draw(page, { value: "one" });
    await cursor(page, "one");
    await page.keyboard.press("Enter");
    await page.keyboard.type("/");
    await expect(rich(page).locator("p:nth-child(2)")).toHaveText("/");
    await expect(options(page)).toHaveText(ALL);
  });

  test("editor slash: a slash in code at the start of a line is only a slash", async ({ page }) => {
    await draw(page, { value: "`/tb` rest" });
    await cursor(page, "/tb", 2);
    await page.keyboard.type("a"); // "/ta" now stands before the cursor, which would name "Table"
    await expect(rich(page).locator("code")).toHaveText("/tab");
    await expect(list(page)).toHaveCount(0);
  });

  test("editor slash: a slash that was pasted, or came from outside, opens nothing", async ({ page }) => {
    await type(page, "");
    await rich(page).evaluate((text) => {
      const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
      Object.defineProperty(event, "clipboardData", { value: { getData: (kind: string) => (kind === "text/plain" ? "/" : ""), types: ["text/plain"], files: [] } });
      text.dispatchEvent(event);
    });
    await expect.poll(() => holds(page)).toBe("/");
    await expect(list(page)).toHaveCount(0);
    await page.evaluate(() => (window as unknown as { owner: Owner }).owner.put("/quo"));
    await expect(rich(page)).toHaveText("/quo");
    await expect(list(page)).toHaveCount(0);
  });

  test("editor slash: the list closes when another text comes from outside", async ({ page }) => {
    await type(page, "/");
    await expect(list(page)).toBeVisible();
    await page.evaluate(() => (window as unknown as { owner: Owner }).owner.put("/quo"));
    await expect(rich(page)).toHaveText("/quo");
    await expect(list(page)).toHaveCount(0);
  });

  test("editor slash: a shorter text that comes in the same moment as the slash takes its place, and the page stands", async ({ page }) => {
    await draw(page, { value: "a first line with some words\n\nlast" });
    await cursor(page, "last", 0);
    // As an owner does who answers a typed "/" with another text: React draws the list and the new text in one go.
    await page.evaluate(async () => {
      document.execCommand("insertText", false, "/");
      await Promise.resolve(); // the engine hears of the letter
      (window as unknown as { owner: Owner }).owner.put("a");
    });
    await expect(rich(page)).toHaveText("a");
    await expect(list(page)).toHaveCount(0);
  });

  test("editor slash: on a line after a line break, only that line becomes the block", async ({ page }) => {
    await type(page, "first");
    await page.keyboard.press("Shift+Enter");
    await page.keyboard.type("/quo");
    await expect(options(page)).toHaveText(["Quote"]);
    await page.keyboard.press("Enter");
    await page.keyboard.type("x");
    await expect.poll(() => holds(page)).toBe("first\n\n> x");
  });

  test("editor slash: on the middle line of three, only that line becomes the block", async ({ page }) => {
    await type(page, "one");
    await page.keyboard.press("Shift+Enter");
    await page.keyboard.type("two");
    await page.keyboard.press("Shift+Enter");
    await page.keyboard.type("three");
    await cursor(page, "two", 0);
    await page.keyboard.type("/head");
    await page.keyboard.press("Enter");
    await expect.poll(() => holds(page)).toBe("one\n\n## two\n\nthree");
    await page.keyboard.press(UNDO);
    await expect.poll(() => holds(page)).toBe("one\\\n/headtwo\\\nthree");
  });

  // A single break in the Markdown is seen as a line in Rich, as in `Markdown` (#432), so a block can begin there.
  test("editor slash: a line that a single break of the Markdown begins is a line, as it is seen", async ({ page }) => {
    await draw(page, { value: "one\ntwo" });
    await cursor(page, "two", 0);
    await page.keyboard.type("/head");
    await expect(list(page)).toHaveCount(1);
    await page.keyboard.press("Enter");
    await expect.poll(() => holds(page)).toBe("one\n\n## two");
  });

  test("editor slash: on an empty line made above a line, the block is that empty line", async ({ page }) => {
    await draw(page, { value: "one\ntwo" });
    await cursor(page, "one");
    await page.keyboard.press("Enter");
    await page.keyboard.type("/head");
    await expect(list(page)).toHaveCount(1);
    await page.keyboard.press("Enter");
    await page.keyboard.type("new");
    await expect.poll(() => holds(page)).toBe("one\n\n## new\n\ntwo");
  });

  for (const [letters, written] of [
    ["head", "## hello"],
    ["task", "- [ ] hello"],
    ["code", "```\nhello\n```"],
  ] as const) {
    test(`editor slash: typed before words, "/${letters}" turns the line and keeps them`, async ({ page }) => {
      await type(page, "hello");
      await page.keyboard.press("Home");
      await page.keyboard.type(`/${letters}`);
      await page.keyboard.press("Enter");
      await expect.poll(() => holds(page)).toBe(written);
    });
  }

  test("editor slash: a table typed before words keeps them", async ({ page }) => {
    await type(page, "hello");
    await page.keyboard.press("Home");
    await page.keyboard.type("/tab");
    await page.keyboard.press("Enter");
    await expect(rich(page).locator("table")).toHaveCount(1);
    await expect.poll(() => holds(page)).toContain("hello");
    await expect.poll(() => holds(page)).not.toContain("/tab");
  });

  test("editor slash: a press on an entry chooses it, and the text keeps the focus", async ({ page }) => {
    await type(page, "/");
    await list(page).getByRole("option", { name: "Quote" }).click();
    await expect(list(page)).toHaveCount(0);
    await page.keyboard.type("x");
    await expect.poll(() => holds(page)).toBe("> x");
  });

  for (const [how, leave] of [
    ["Backspace takes the slash away", (page: Page) => page.keyboard.press("Backspace")],
    ["the cursor goes before the slash", (page: Page) => page.keyboard.press("Home")],
    ["the focus leaves the text", (page: Page) => page.getByText("Elsewhere on the page.").click()],
    ["the menu Insert opens", (page: Page) => tool(page, "Insert").click()],
    ["the mode changes", (page: Page) => tool(page, "Markdown (MD)").click()],
    ["a tool of the row is pressed", (page: Page) => tool(page, "Bold").click()],
    ["the link panel opens", (page: Page) => page.keyboard.press("ControlOrMeta+k")],
  ] as const) {
    test(`editor slash: the list closes when ${how}`, async ({ page }) => {
      await type(page, "/");
      await expect(list(page)).toBeVisible();
      await leave(page);
      await expect(list(page)).toHaveCount(0);
    });
  }

  /** The list, the "/" it belongs to, and the editor's box. */
  const places = (page: Page) =>
    rich(page).evaluate((text) => {
      const walk = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
      let node = walk.nextNode() as Text;
      while (!node.data.includes("/")) node = walk.nextNode() as Text;
      const range = document.createRange();
      range.setStart(node, node.data.indexOf("/"));
      range.setEnd(node, node.data.indexOf("/") + 1);
      return {
        slash: range.getBoundingClientRect(),
        list: document.querySelector("[role=listbox]")!.getBoundingClientRect(),
        editor: text.closest("[data-editor-text]")!.getBoundingClientRect(),
        room: innerHeight,
      };
    });

  test("editor slash: the list stands under the line of the slash, from the slash on", async ({ page }) => {
    await type(page, "first");
    await page.keyboard.press("Enter");
    await page.keyboard.type("/");
    const at = await places(page);
    expect(at.list.top).toBeGreaterThanOrEqual(at.slash.bottom);
    expect(at.list.top - at.slash.bottom).toBeLessThan(12);
    expect(Math.abs(at.list.left - at.slash.left)).toBeLessThan(2);
  });

  test("editor slash: with no room below, the list stands above the line", async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    await draw(page, { value: "one\n\ntwo\n\nthree\n\nfour\n\nfive\n\nsix" });
    await cursor(page, "six");
    await page.keyboard.press("Enter");
    await page.keyboard.type("/");
    await expect(list(page)).toBeVisible();
    const at = await places(page);
    expect(at.list.bottom).toBeLessThanOrEqual(at.slash.top);
    expect(at.list.top).toBeGreaterThanOrEqual(0);
  });

  /** Which entries can be seen and pressed: nothing lies over them, and nothing cuts them. */
  const seen = (page: Page) =>
    options(page).evaluateAll((all) =>
      all.map((one) => {
        const at = one.getBoundingClientRect();
        return one.contains(document.elementFromPoint(at.left + at.width / 2, at.top + at.height / 2));
      }),
    );

  test("editor slash: in a dialog every entry is seen under the last line, and a press on the last one leaves the dialog open", async ({ page }) => {
    await draw(page, { value: "one\n\ntwo\n\nthree\n\nfour", dialog: true });
    await cursor(page, "four");
    await page.keyboard.press("Enter");
    await page.keyboard.type("/");
    await expect.poll(() => seen(page)).toEqual(ALL.map(() => true));
    await options(page).last().click();
    await expect(page.getByRole("dialog", { name: "Edit" })).toBeVisible();
    await page.keyboard.type("x");
    await expect.poll(() => holds(page)).toBe("one\n\ntwo\n\nthree\n\nfour\n\n- [ ] x");
  });

  test("editor slash: in a very low window the list scrolls beside the line, and the chosen entry is seen", async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 150 });
    await type(page, "/");
    await page.keyboard.press("ArrowUp");
    await expect(chosen(page)).toHaveText("Task list");
    await expect.poll(async () => (await seen(page)).at(-1)).toBe(true);
    const at = await places(page);
    expect(at.list.top >= at.slash.bottom || at.list.bottom <= at.slash.top).toBe(true);
    expect(at.list.top).toBeGreaterThanOrEqual(0);
    expect(at.list.bottom).toBeLessThanOrEqual(at.room);
  });

  test("editor slash: in a narrow box the list stays inside it", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await type(page, "/", { value: "", width: 250 });
    const at = await places(page);
    expect(at.list.left).toBeGreaterThanOrEqual(at.editor.left);
    expect(at.list.right).toBeLessThanOrEqual(at.editor.right);
  });

  test("editor slash: from right to left, the list begins at the slash and goes left", async ({ page }) => {
    await type(page, "/", { value: "", dir: "rtl" });
    const at = await places(page);
    expect(Math.abs(at.list.right - at.slash.right)).toBeLessThan(2);
  });
});

test.describe("editor slash", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name === "phone", "Keys and a mouse."));

  for (const [how, press] of [
    ["the row's Insert", async (page: Page) => (await tool(page, "Insert").click(), await page.getByRole("menuitem", { name: "Code block" }).click())],
    ["the slash", async (page: Page) => (await page.keyboard.press("Home"), await page.keyboard.type("/code"), await page.keyboard.press("Enter"))],
  ] as const) {
    test(`editor slash: "Code block" from ${how} keeps the line breaks of a paragraph, as one step of Undo`, async ({ page }) => {
      await draw(page, { value: "one\ntwo\\\nthree" });
      await cursor(page, "one", 0);
      await press(page);
      // The slash turns its own line only, which ends at the first line break that is seen (#432).
      await expect.poll(() => holds(page)).toBe(how === "the slash" ? "```\none\n```\n\ntwo\\\nthree" : "```\none\ntwo\nthree\n```");
      await page.keyboard.press(UNDO);
      await expect.poll(() => holds(page)).toContain("three");
      await expect(rich(page).locator("pre")).toHaveCount(0);
      // Undo brings the paragraph back, or the two that the slash had made of it.
      await expect.poll(() => holds(page)).toContain("one\ntwo");
      if (how !== "the slash") await expect.poll(() => holds(page)).toBe("one\ntwo\\\nthree");
    });
  }

  test('editor slash: "Code block" where none may stand, in an item of a list, leaves its line break', async ({ page }) => {
    await draw(page, { value: "- one\\\n  two" });
    await cursor(page, "one", 1);
    await tool(page, "Insert").click();
    await page.getByRole("menuitem", { name: "Code block" }).click();
    await page.keyboard.type("x");
    await expect.poll(() => holds(page)).toBe("- oxne\\\n  two");
  });

  for (const [keys, typed] of [
    [["ArrowLeft"], "/quo"],
    [["ArrowLeft", "ArrowLeft", "ArrowRight"], "/quo"],
    [["ArrowLeft", "ArrowLeft", "u", "Backspace"], "/quo"],
  ] as const) {
    test(`editor slash: after ${keys.join(", ")} inside "${typed}", Enter leaves no letter behind`, async ({ page }) => {
      await type(page, typed);
      for (const key of keys) await page.keyboard.press(key);
      await page.keyboard.press("Enter");
      await page.keyboard.type("x");
      await expect.poll(() => holds(page)).toBe("> x");
    });
  }

  test("editor slash: moved back inside what was typed before words, the words stay", async ({ page }) => {
    await type(page, "hello");
    await page.keyboard.press("Home");
    await page.keyboard.type("/head");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Enter");
    await expect.poll(() => holds(page)).toBe("## hello");
  });

  test("editor slash: a letter of the words taken with Delete after moving back is the only one that goes", async ({ page }) => {
    await type(page, "hello");
    await page.keyboard.press("Home");
    await page.keyboard.type("/quo");
    for (const key of ["ArrowLeft", "Delete", "Delete", "Enter"]) await page.keyboard.press(key);
    await expect.poll(() => holds(page)).toBe("> ello");
  });

  test("editor slash: in the Markdown mode, after the cursor has moved back, Enter leaves no letter behind", async ({ page }) => {
    await draw(page);
    await tool(page, "Markdown (MD)").click();
    await box(page).click();
    await page.keyboard.type("/quo");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Enter");
    await expect(box(page)).toHaveValue("> quote");
  });
});

test.describe("editor slash", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name === "phone", "Keys and a mouse."));

  test("editor slash: in the Markdown mode, the cursor moved past the words and Enter, the words stay", async ({ page }) => {
    await draw(page, { value: "hello world" });
    await tool(page, "Markdown (MD)").click();
    await box(page).click();
    await page.keyboard.press("Home");
    await page.keyboard.type("/quo");
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await expect(box(page)).toHaveValue(/hello world/);
    await expect(box(page)).not.toHaveValue(/\/quo/);
  });

  test("editor slash: in the Markdown mode, a letter taken with Delete after moving back takes nothing of the words", async ({ page }) => {
    await draw(page, { value: "hello" });
    await tool(page, "Markdown (MD)").click();
    await box(page).click();
    await page.keyboard.press("Home");
    await page.keyboard.type("/quo");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Delete");
    await page.keyboard.press("Enter");
    await expect(box(page)).toHaveValue("> quote\n\nhello");
  });
});
