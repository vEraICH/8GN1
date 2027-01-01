import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import type { Case, Owner } from "./editor-tools.page";

// Plain web and mail addresses (#777), with real keys: the box draws an address as a link while it is typed, and only a
// browser shows whether the cursor stays where it was when the letters under it get a link around them.
const drawn = `/@fs${join(import.meta.dirname, "editor-tools.page.tsx")}`;

test.beforeEach(({}, info) => test.skip(info.project.name === "phone", "Keys and a mouse."));

const rich = (page: Page) => page.locator(".ProseMirror");
const holds = (page: Page) => page.evaluate(() => (window as unknown as { owner: Owner }).owner.holds());
const given = (page: Page) => page.evaluate(() => (window as unknown as { owner: Owner }).owner.given);
const links = (page: Page) => rich(page).evaluate((box) => [...box.querySelectorAll("a")].map((a) => `${a.textContent} > ${a.getAttribute("href")}`));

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

const OWNERS: [string, Partial<Case>][] = [["takes it at once", {}], ["takes it 40 ms late", { late: 40 }], ["trims it", { changes: "trims" }]];
for (const [name, owner] of OWNERS) {
  test(`addresses: typed with real keys, with an app that ${name}, they become links under the cursor and the text opens again`, async ({ page }) => {
    await draw(page, { value: "", ...owner });
    await page.keyboard.type("see https://example.com/a_b, www.example.com and me@example.com now");
    const written = "see https://example.com/a_b, www.example.com and me@example.com now";
    await expect.poll(() => holds(page)).toBe(written);
    const drawnAs = ["https://example.com/a_b > https://example.com/a_b", "www.example.com > http://www.example.com", "me@example.com > mailto:me@example.com"];
    expect(await links(page)).toEqual(drawnAs);
    const told = await given(page);
    expect(told.filter((value, i) => value === told[i - 1])).toEqual([]);

    // Back into the first address, then Enter there, and Undo.
    await page.keyboard.press("Home");
    for (let i = 0; i < 16; i++) await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(100);
    await page.keyboard.type("X");
    await expect.poll(() => holds(page)).toBe(written.replace("https://exam", "https://examX"));
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Enter");
    await expect.poll(() => holds(page)).toContain("https://exam\n\nple.com/a_b,");
    await page.keyboard.press("ControlOrMeta+z");
    await expect.poll(() => holds(page)).toBe(written);

    await draw(page, { value: written });
    expect(await holds(page)).toBe(written);
    expect(await given(page)).toEqual([]);
    expect(await links(page)).toEqual(drawnAs);
  });
}

test("addresses: a word that an input method holds while it becomes an address is not written twice", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium can be told to compose.");
  await draw(page, { value: "" });
  const client = await page.context().newCDPSession(page);
  await page.keyboard.type("go ");
  const word = "www.example.com";
  for (let end = 1; end <= word.length; end++) await client.send("Input.imeSetComposition", { text: word.slice(0, end), selectionStart: end, selectionEnd: end });
  await client.send("Input.insertText", { text: word });
  await page.keyboard.type(" now");
  await expect.poll(() => holds(page)).toBe(`go ${word} now`);
  expect(await links(page)).toEqual([`${word} > http://${word}`]);
});

test("addresses: pasted as plain text, and as a page's link, they are the words", async ({ page }) => {
  await draw(page, { value: "" });
  const paste = (data: Record<string, string>) =>
    rich(page).evaluate((box, types) => {
      // Firefox gives an event that a script makes an empty clipboard.
      const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
      const clipboardData = { getData: (kind: string) => types[kind] ?? "", types: Object.keys(types), files: [] };
      Object.defineProperty(event, "clipboardData", { value: clipboardData });
      box.dispatchEvent(event);
    }, data);
  await paste({ "text/plain": "see https://example.com/a_b and me@example.com " });
  await paste({ "text/html": '<a href="https://example.com/c">www.example.com</a>' });
  const written = "see https://example.com/a_b and me@example.com www.example.com";
  await expect.poll(() => holds(page)).toBe(written);
  expect((await links(page)).length).toBe(3);
});
