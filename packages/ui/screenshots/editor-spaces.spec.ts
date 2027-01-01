import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import type { Case, Owner } from "./editor-tools.page";

// Spaces at the end of a line (#766) and Shift and Enter in a paragraph that ends with a break (#763), with real keys: only
// a browser types a space into its own text, and moves its own cursor.
const drawn = `/@fs${join(import.meta.dirname, "editor-tools.page.tsx")}`;

test.beforeEach(({}, info) => test.skip(info.project.name === "phone", "Keys and a mouse."));

const rich = (page: Page) => page.locator(".ProseMirror");
const holds = (page: Page) => page.evaluate(() => (window as unknown as { owner: Owner }).owner.holds());
const given = (page: Page) => page.evaluate(() => (window as unknown as { owner: Owner }).owner.given);
const UNDO = "ControlOrMeta+z";

/** The editor, and the cursor at the end of its text. */
async function draw(page: Page, it: Case) {
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./editor-tools.page")).draw(one), [drawn, it] as const);
  await expect(rich(page)).toBeVisible();
  await rich(page).click();
  await page.waitForTimeout(100);
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(100);
}
/** The text opens in Rich again, and is not changed by it. */
async function opensAgain(page: Page, value: string) {
  await draw(page, { value });
  expect(await holds(page)).toBe(value);
  expect(await given(page)).toEqual([]);
}

const OWNERS: [string, Partial<Case>][] = [["takes it at once", {}], ["takes it 40 ms late", { late: 40 }], ["trims it", { changes: "trims" }]];
for (const [name, owner] of OWNERS) {
  test(`spaces: typed at line ends, with an app that ${name}, they stay under the cursor and the text opens again`, async ({ page }) => {
    await draw(page, { value: "", ...owner });
    // A space and the next word, then spaces before Enter, before Shift and Enter, and at the very end; all without a pause.
    await page.keyboard.type("one two  ");
    await page.keyboard.press("Enter");
    await page.keyboard.type("three ");
    await page.keyboard.press("Shift+Enter");
    await page.keyboard.type("four ");
    await page.keyboard.press("Enter");
    await page.keyboard.type("- five ");
    await page.keyboard.press("Enter");
    await page.keyboard.type("six ");
    const written = "one two\n\nthree \\\nfour\n\n- five\n- six";
    await expect.poll(() => holds(page)).toBe(written);
    const all = await given(page);
    expect(all.filter((text, i) => text === all[i - 1])).toEqual([]);
    await page.waitForTimeout(100);
    await page.keyboard.type("seven");
    await expect.poll(() => holds(page)).toBe(`${written} seven`);
    await opensAgain(page, `${written} seven`);
  });
}

test("spaces: the words a phone's keyboard offers, each with its space, and two taps that make a full stop", async ({ page }) => {
  await draw(page, { value: "" });
  for (const word of ["See ", "you "]) await page.keyboard.insertText(word);
  await page.keyboard.press("Enter");
  await page.keyboard.insertText("Soon ");
  // The second tap: the keyboard takes the space away and writes a full stop and a space.
  await page.keyboard.press("Backspace");
  await page.keyboard.insertText(". ");
  await expect.poll(() => holds(page)).toBe("See you\n\nSoon.");
  await opensAgain(page, "See you\n\nSoon.");
});

test("spaces: a paste with spaces at line ends keeps its breaks and opens again", async ({ page }) => {
  await draw(page, { value: "" });
  await rich(page).evaluate((box) => {
    const data = new DataTransfer();
    data.setData("text/plain", "one \ntwo  \nthree \n\nfour ");
    const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "clipboardData", { value: data });
    box.dispatchEvent(event);
  });
  await expect.poll(() => holds(page)).toBe("one\ntwo\\\nthree\n\nfour");
  await opensAgain(page, "one\ntwo\\\nthree\n\nfour");
});

test("spaces: one Undo after a space, and a look at Markdown mode and back", async ({ page }) => {
  await draw(page, { value: "one" });
  await page.keyboard.type(" ");
  await page.getByRole("button", { name: "Markdown (MD)", exact: true }).click();
  await expect(page.locator("textarea")).toHaveValue("one");
  await page.getByRole("button", { name: "Markdown (MD)", exact: true }).click();
  await expect(rich(page)).toBeVisible();
  await draw(page, { value: "one" });
  await page.keyboard.type(" ");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(700); // longer than what the history takes as one step
  await page.keyboard.type("two");
  await page.keyboard.press(UNDO);
  await page.keyboard.press(UNDO);
  expect(await holds(page)).toBe("one");
});

test("spaces: a word that an input method holds is not touched", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium lets a test compose.");
  await draw(page, { value: "one" });
  const cdp = await page.context().newCDPSession(page);
  await page.keyboard.type(" ");
  await cdp.send("Input.imeSetComposition", { text: "に ", selectionStart: 2, selectionEnd: 2 });
  await expect(rich(page)).toHaveText("one に ");
  await cdp.send("Input.imeSetComposition", { text: "に ほ", selectionStart: 3, selectionEnd: 3 });
  await expect(rich(page)).toHaveText("one に ほ");
  await cdp.send("Input.insertText", { text: "日本 " });
  await expect(rich(page)).toHaveText("one 日本 ");
  await expect.poll(() => holds(page)).toBe("one 日本");
});

test("spaces: Shift and Enter in a paragraph that ends with a break takes no letter, and one Undo takes it back", async ({ page }) => {
  for (const back of [1, 2, 3]) {
    await draw(page, { value: "" });
    await page.keyboard.type("abcd");
    await page.keyboard.press("Shift+Enter");
    await expect.poll(() => holds(page)).toBe("abcd");
    // Behind the break, then back over it and over letters.
    for (let i = 0; i < back; i++) await page.keyboard.press("ArrowLeft");
    await page.waitForTimeout(700);
    await page.keyboard.press("Shift+Enter");
    await expect(rich(page)).toContainText("d");
    expect((await rich(page).innerText()).replace(/\s/g, ""), `${back} back`).toBe("abcd");
    await opensAgain(page, await holds(page));
    await draw(page, { value: "" });
    await page.keyboard.type("abcd");
    await page.keyboard.press("Shift+Enter");
    for (let i = 0; i < back; i++) await page.keyboard.press("ArrowLeft");
    await page.waitForTimeout(700);
    await page.keyboard.press("Shift+Enter");
    await page.keyboard.press(UNDO);
    await page.keyboard.type("X");
    const letters = "abcd".slice(0, 5 - back) + "X" + "abcd".slice(5 - back);
    await expect.poll(() => holds(page), `${back} back`).toBe(letters);
  }
});

test("spaces: Enter behind a word, before a space and a bold word later in the line, and the saved text opens again", async ({ page }) => {
  await draw(page, { value: "I like this **very** much", changes: "trims" });
  await page.keyboard.press("Home");
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(100);
  await page.keyboard.press("Enter");
  const written = "I\n\n&#x20;like this **very** much";
  await expect.poll(() => holds(page)).toBe(written);
  await expect(rich(page).locator("p").nth(1)).toHaveText(" like this very much", { useInnerText: true });
  await opensAgain(page, written);
});

for (const [name, owner] of OWNERS) {
  test(`spaces: bold words typed one after another stay bold, with an app that ${name}`, async ({ page }) => {
    await draw(page, { value: "a", ...owner });
    const pause = () => page.waitForTimeout(120);
    await page.keyboard.press("Enter");
    await page.keyboard.press("ControlOrMeta+b");
    // A space first, and a pause at each space, in which the app gives back a text without it.
    for (const keys of [" ", "one", " ", "two", " "]) {
      await page.keyboard.type(keys);
      await pause();
    }
    await page.keyboard.press("ControlOrMeta+b");
    await page.keyboard.type("three");
    await expect.poll(() => holds(page)).toBe("a\n\n&#x20;**one two** three");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Price ");
    await pause();
    await page.keyboard.press("ControlOrMeta+b");
    await page.keyboard.type("50");
    await page.keyboard.press("Home");
    for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowRight");
    await page.keyboard.type("- ");
    await pause();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await pause();
    await page.keyboard.press("Enter");
    const written = "a\n\n&#x20;**one two** three\n\nPrice\n\n\\- **50**";
    await expect.poll(() => holds(page)).toBe(written);
    await opensAgain(page, written);
  });
}
