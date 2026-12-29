import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import type { Case, Owner } from "./editor-tools.page";

// What the Markdown editor's tools write, in a real browser: only a real one has Undo, a selection of its own and a
// clipboard. The editor's first promise is that no text is lost.
const drawn = `/@fs${join(import.meta.dirname, "editor-tools.page.tsx")}`;

test.beforeEach(({}, info) => test.skip(info.project.name === "phone", "Keys and a mouse."));

const box = (page: Page) => page.locator("textarea");
const rich = (page: Page) => page.locator(".ProseMirror");
const tool = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const holds = (page: Page) => page.evaluate(() => (window as unknown as { owner: Owner }).owner.holds());
const chosen = (page: Page) => box(page).evaluate((text: HTMLTextAreaElement) => [text.value, text.value.slice(text.selectionStart, text.selectionEnd)]);
const choose = (page: Page, from: number, to: number) =>
  box(page).evaluate(
    (text: HTMLTextAreaElement, [from, to]) => {
      text.focus();
      text.setSelectionRange(from!, to!);
    },
    [from, to],
  );

async function draw(page: Page, it: Case) {
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./editor-tools.page")).draw(one), [drawn, it] as const);
  await expect(it.popover ? tool(page, "Open") : tool(page, "Bold")).toBeEnabled();
}
async function markdown(page: Page, it: Case) {
  await draw(page, it);
  await tool(page, "Markdown (MD)").click();
  await expect(box(page)).toBeVisible();
}
async function use(page: Page, name: string) {
  if (await tool(page, name).count()) await tool(page, name).click();
  else {
    await tool(page, "Insert").click();
    await page.getByRole("menuitem", { name }).click();
  }
}
const UNDO = "ControlOrMeta+z";
const REDO = "ControlOrMeta+Shift+z";
const TABLE = "| Column | Column |\n| ------ | ------ |\n| Cell   | Cell   |";

const WRITTEN: [string, string][] = [
  ["Bold", "one **chosen** two"],
  ["Italic", "one _chosen_ two"],
  ["Code", "one `chosen` two"],
  ["Link", "one [chosen](https://) two"],
  ["Bulleted list", "- one chosen two"],
  ["Numbered list", "1. one chosen two"],
  ["Heading", "## one chosen two"],
  ["Quote", "> one chosen two"],
  ["Code block", "one \n\n```\nchosen\n```\n\n two"],
  ["Table", `one chosen\n\n${TABLE}\n\n two`],
  ["Task list", "- [ ] one chosen two"],
];
for (const [name, written] of WRITTEN) {
  test(`editor tools: ${name} in Markdown mode is one step of Undo, and the choice comes back`, async ({ page }) => {
    await markdown(page, { value: "one chosen two" });
    await choose(page, 4, 10);
    await use(page, name);
    await expect(box(page)).toHaveValue(written);
    const [, after] = await chosen(page);
    await page.keyboard.press(UNDO);
    await expect.poll(() => chosen(page)).toEqual(["one chosen two", "chosen"]);
    expect(await holds(page)).toBe("one chosen two"); // `onChange` heard of it
    await page.keyboard.press(REDO);
    await expect.poll(() => chosen(page)).toEqual([written, after]);
    expect(await holds(page)).toBe(written);
  });
}

for (const [name, written] of [
  ["Bold", "**one\ntwo**\n"],
  ["Bulleted list", "- one\n- two\n"],
  ["Code block", "```\none\ntwo\n```\n\n"],
] as const) {
  // Chromium's Redo loses a line when the last line break of the text was written over.
  test(`editor tools: ${name} over a whole text that ends with a line break comes back with Redo`, async ({ page }) => {
    await markdown(page, { value: "one\ntwo\n" });
    await box(page).click();
    await page.keyboard.press("ControlOrMeta+a");
    await use(page, name);
    await expect(box(page)).toHaveValue(written);
    await page.keyboard.press(UNDO);
    await expect.poll(() => chosen(page)).toEqual(["one\ntwo\n", "one\ntwo\n"]);
    await page.keyboard.press(REDO);
    await expect(box(page)).toHaveValue(written);
    expect(await holds(page)).toBe(written);
  });
}

test("editor tools: a tool is put around the chosen word in a text with the line breaks of Windows", async ({ page }) => {
  await markdown(page, { value: "a\r\nb\r\none word" });
  await choose(page, 8, 12);
  await use(page, "Bold");
  await expect(box(page)).toHaveValue("a\nb\none **word**");
});

// Written at the cursor, where the typing just ended: a browser must not take the two for one step.
for (const [name, written] of [
  ["Table", `abc\n\n${TABLE}`],
  ["Bold", "abc**bold text**"],
  ["Link", "abc[link text](https://)"],
] as const) {
  test(`editor tools: Undo after ${name} takes back the tool, and not what was typed before it`, async ({ page }) => {
    await markdown(page, { value: "" });
    await box(page).click();
    await page.keyboard.type("abc");
    await use(page, name);
    await expect(box(page)).toHaveValue(written);
    await page.keyboard.press(UNDO);
    await expect(box(page)).toHaveValue("abc");
  });
}

test("editor tools: after a text from outside, Undo takes a tool back to that text", async ({ page }) => {
  await markdown(page, { value: "first" });
  await page.evaluate(() => (window as unknown as { owner: Owner }).owner.put("from outside"));
  await choose(page, 0, 4);
  await use(page, "Bold");
  await expect(box(page)).toHaveValue("**from** outside");
  await page.keyboard.press(UNDO);
  await expect(box(page)).toHaveValue("from outside");
  expect(await holds(page)).toBe("from outside");
});

test("editor tools: a tool writes past `maxLength`, as before, and Undo takes it back", async ({ page }) => {
  await markdown(page, { value: "word", maxLength: 4 });
  await choose(page, 0, 4);
  await use(page, "Bold");
  await expect(box(page)).toHaveValue("**word**");
  await expect(box(page)).toHaveAttribute("maxlength", "4");
  await page.keyboard.press(UNDO);
  await expect(box(page)).toHaveValue("word");
});

test("editor tools: a block chosen from the menu of / is one step of Undo, and the menu stays shut", async ({ page }) => {
  await markdown(page, { value: "" });
  await box(page).click();
  await page.keyboard.type("/tab");
  await page.keyboard.press("Enter");
  await expect(box(page)).toHaveValue(TABLE);
  await page.keyboard.press(UNDO);
  await expect(box(page)).toHaveValue("/tab");
  await expect(page.getByRole("listbox")).toHaveCount(0);
});

test("editor tools: Undo gives back the words that a paste was put over", async ({ page }) => {
  await markdown(page, { value: "new\nold words" });
  await choose(page, 0, 3);
  await page.keyboard.press("ControlOrMeta+c");
  await choose(page, 4, 13);
  await page.keyboard.press("ControlOrMeta+v");
  await expect(box(page)).toHaveValue("new\nnew");
  await page.keyboard.press(UNDO);
  await expect.poll(() => chosen(page)).toEqual(["new\nold words", "old words"]);
});

for (const mode of ["Rich", "Markdown"] as const) {
  test(`editor tools: a word that an input method still holds stays when a tool is pressed in the ${mode} text`, async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "Only Chromium lets a test play the input method.");
    await draw(page, { value: "one" });
    if (mode === "Markdown") await tool(page, "Markdown (MD)").click();
    await (mode === "Rich" ? rich(page) : box(page)).click();
    await page.keyboard.press("End");
    await page.keyboard.type(" ");
    const keyboard = await page.context().newCDPSession(page);
    await keyboard.send("Input.imeSetComposition", { text: "held", selectionStart: 4, selectionEnd: 4 });
    await expect.poll(() => holds(page)).toBe("one held");
    await use(page, "Bold");
    await keyboard.send("Input.insertText", { text: "new" });
    await expect.poll(() => holds(page)).toBe("one held**new**");
  });
}

test("editor tools: a paste that the editor writes itself lands where it was put, with the line breaks of Windows", async ({ page }) => {
  await markdown(page, { value: "a\r\nb\r\none word" });
  await choose(page, 8, 12);
  await box(page).evaluate((text) => {
    const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "clipboardData", { value: { getData: (type: string) => (type === "text/html" ? "<b>new</b>" : "") } });
    text.dispatchEvent(event);
  });
  await expect(box(page)).toHaveValue("a\nb\none new");
});

/** A paste of what a test says is on the clipboard. Firefox gives an event a script has made no clipboard of its own. */
const paste = (page: Page, held: Record<string, string>) =>
  box(page).evaluate((text, held) => {
    const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "clipboardData", { value: { getData: (type: string) => held[type] ?? "" } });
    text.dispatchEvent(event);
  }, held);

test("editor tools: a paste of HTML alone goes in as its text, and Undo takes it back", async ({ page }) => {
  await markdown(page, { value: "old words" });
  await choose(page, 0, 3);
  await paste(page, { "text/html": "<p>new <b>bold</b></p>" });
  await expect(box(page)).toHaveValue("new bold words");
  await page.keyboard.press(UNDO);
  await expect.poll(() => chosen(page)).toEqual(["old words", "old"]);
});

test("editor tools: a paste with no text in it, such as of a picture, writes over nothing", async ({ page }) => {
  await markdown(page, { value: "old words" });
  await choose(page, 0, 3);
  await paste(page, {});
  await expect.poll(() => chosen(page)).toEqual(["old words", "old"]);
});

test("editor tools: in Rich a table goes after the chosen words, and Undo takes it back", async ({ page }) => {
  await draw(page, { value: "one chosen two" });
  await rich(page).locator("p").evaluate((p) => {
    (p.closest(".ProseMirror") as HTMLElement).focus();
    getSelection()!.setBaseAndExtent(p.firstChild!, 4, p.firstChild!, 10);
  });
  await expect.poll(() => page.evaluate(() => String(getSelection()))).toBe("chosen");
  await use(page, "Table");
  await expect(rich(page).locator("table")).toHaveCount(1);
  await expect(rich(page).locator("p").first()).toHaveText("one chosen");
  await page.keyboard.press(UNDO);
  await expect(rich(page).locator("table")).toHaveCount(0);
  await expect.poll(() => holds(page)).toBe("one chosen two");
});

test("editor tools: in Rich a table asked for in a cell goes under the table, which stays whole", async ({ page }) => {
  const own = "| a | b |\n| - | - |\n| c | d |";
  await draw(page, { value: own });
  await rich(page).locator("td").first().click();
  await use(page, "Table");
  await expect(rich(page).locator("table")).toHaveCount(2);
  await expect(rich(page).locator("table").first().locator("th, td")).toHaveText(["a", "b", "c", "d"]);
  expect((await holds(page)).startsWith(`${own}\n\n|`)).toBe(true);
  // The cursor is in the new table: what is typed goes there.
  await page.keyboard.type("new");
  await expect(rich(page).locator("table").nth(1).locator("th").first()).toHaveText("new");
});

for (const mode of ["Rich", "Markdown"] as const) {
  test(`editor tools: in a popover, Escape from the ${mode} text closes it`, async ({ page }) => {
    await draw(page, { value: "word", popover: true });
    await tool(page, "Open").click();
    if (mode === "Markdown") await tool(page, "Markdown (MD)").click();
    await (mode === "Rich" ? rich(page).locator("p") : box(page)).click();
    await page.keyboard.press("Escape");
    await expect(tool(page, "Bold")).toHaveCount(0);
    await expect(tool(page, "Open")).toBeFocused();
  });
}

test("editor tools: with an owner that answers late, no letter typed into the rich text is lost", async ({ page }) => {
  await draw(page, { value: "", late: 120 });
  await rich(page).click();
  await page.keyboard.type("abcdef", { delay: 30 });
  await expect.poll(() => holds(page)).toBe("abcdef");
  await expect(rich(page)).toHaveText("abcdef");
  await page.keyboard.type("g"); // and the cursor is still at the end
  await expect(rich(page)).toHaveText("abcdefg");
});

for (const mode of ["Rich", "Markdown"] as const) {
  test(`editor tools: a press on the row's empty room leaves the focus in the ${mode} text`, async ({ page }) => {
    await draw(page, { value: "word" });
    if (mode === "Markdown") await tool(page, "Markdown (MD)").click();
    const text = mode === "Rich" ? rich(page) : box(page);
    await text.click();
    const row = (await page.getByRole("toolbar", { name: "Formatting" }).boundingBox())!;
    const line = (await page.getByRole("separator").first().boundingBox())!;
    const right = (await tool(page, mode === "Rich" ? "Markdown (MD)" : "Preview").boundingBox())!;
    const places = { "the free room": [right.x - 30, row.y + row.height / 2], "a line": [line.x, line.y + line.height / 2], "the edge": [row.x + row.width / 2, row.y + 1] };
    for (const [place, [x, y]] of Object.entries(places)) {
      await page.mouse.click(x!, y!);
      await expect(text, place).toBeFocused();
    }
  });
}

test("editor tools: in Rich, a mark left over from an old text is not a choice in the new one", async ({ page }) => {
  await draw(page, { value: "one two\n\nthree four" });
  await rich(page).click();
  await rich(page).evaluate((root) => {
    const [first, second] = [...root.querySelectorAll("p")].map((p) => p.firstChild!);
    getSelection()!.setBaseAndExtent(first!, 4, second!, 5);
  });
  await page.keyboard.press("Shift+Tab"); // the focus leaves the text, and the mark stays
  await page.evaluate(() => (window as unknown as { owner: Owner }).owner.put("from outside\n\nand more"));
  await expect(rich(page)).toContainText("from outside");
  await tool(page, "Bold").click();
  await page.keyboard.type("X");
  await expect.poll(() => holds(page)).toBe("from outside\n\nand more**X**");
});
