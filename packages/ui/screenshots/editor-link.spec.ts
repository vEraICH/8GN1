import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import type { Case, Owner } from "./editor-link.page";

// The link panel of the rich editor, and the button "More" that takes the tools a narrow row has no room for. Where the
// focus and the choice are is something only a real browser can say.
const drawn = `/@fs${join(import.meta.dirname, "editor-link.page.tsx")}`;

const rich = (page: Page) => page.locator(".ProseMirror");
const tool = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const panel = (page: Page) => page.getByRole("dialog", { name: "Link" });
const field = (page: Page) => panel(page).getByRole("textbox", { name: "Address" });
const holds = (page: Page) => page.evaluate(() => (window as unknown as { owner: Owner }).owner.holds());
const given = (page: Page) => page.evaluate(() => (window as unknown as { owner: Owner }).owner.given);
/** The words that are chosen on the screen, and whether the rich text has the focus. */
const at = (page: Page) => page.evaluate(() => ({ chosen: getSelection()!.toString(), inText: !!document.activeElement?.closest(".ProseMirror") }));

async function draw(page: Page, it: Case) {
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./editor-link.page")).draw(one), [drawn, it] as const);
  if (it.dialog || it.popover) await tool(page, "Open").click();
  await expect(tool(page, "Bold")).toBeEnabled();
}

/** Chooses the words, as a drag over them does. */
async function choose(page: Page, words: string, to = words) {
  await rich(page).evaluate(
    (box, [first, last]) => {
      (box as HTMLElement).focus();
      const texts: Text[] = [];
      const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) texts.push(walk.currentNode as Text);
      const from = texts.find((text) => text.data.includes(first!))!;
      const end = texts.find((text) => text.data.includes(last!))!;
      getSelection()!.setBaseAndExtent(from, from.data.indexOf(first!), end, end.data.indexOf(last!) + last!.length);
    },
    [words, to],
  );
}
/** Puts the cursor in the middle of a word. */
async function cursorIn(page: Page, word: string) {
  await rich(page).evaluate((box, word) => {
    (box as HTMLElement).focus();
    const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const text = walk.currentNode as Text;
      if (text.data.includes(word)) return getSelection()!.collapse(text, text.data.indexOf(word) + 2);
    }
  }, word);
}
async function apply(page: Page, address: string) {
  await field(page).fill(address);
  await panel(page).getByRole("button", { name: "Apply" }).click();
}

test.describe("editor link", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name === "phone", "Keys and a mouse."));

  test("the chosen words become a link, and the text has the focus and the choice again", async ({ page }) => {
    await draw(page, { value: "one chosen two" });
    await choose(page, "chosen");
    await tool(page, "Link").click();
    await expect(field(page)).toBeFocused();
    await expect(field(page)).toHaveValue("");
    await expect(panel(page).getByRole("button", { name: "Remove" })).toHaveCount(0);
    await apply(page, "example.com");
    await expect.poll(() => holds(page)).toBe("one [chosen](https://example.com) two");
    await expect(panel(page)).toHaveCount(0);
    await expect.poll(() => at(page)).toEqual({ chosen: "chosen", inText: true });
  });

  test("Enter in the field applies, and one Undo takes the link back", async ({ page }) => {
    await draw(page, { value: "one chosen two", form: true });
    await choose(page, "chosen");
    await page.keyboard.press("ControlOrMeta+k");
    await field(page).fill("a.person@example.com");
    await page.keyboard.press("Enter");
    await expect.poll(() => holds(page)).toBe("one [chosen](mailto:a.person@example.com) two");
    await expect.poll(() => at(page)).toEqual({ chosen: "chosen", inText: true });
    expect(await page.evaluate(() => (window as unknown as { owner: Owner }).owner.sent)).toBe(0); // the form was not sent
    await page.keyboard.press("ControlOrMeta+z");
    await expect.poll(() => holds(page)).toBe("one chosen two");
  });

  test("on a link the panel shows the address, and Remove takes the whole link off a part that is chosen", async ({ page }) => {
    await draw(page, { value: "see [the old guide](docs/guide/x.md) here" });
    await choose(page, "old");
    await tool(page, "Link").click();
    await expect(field(page)).toHaveValue("docs/guide/x.md");
    await panel(page).getByRole("button", { name: "Remove" }).click();
    await expect.poll(() => holds(page)).toBe("see the old guide here");
    await expect.poll(() => at(page)).toEqual({ chosen: "old", inText: true });
  });

  test("Apply with the address as it was changes nothing", async ({ page }) => {
    await draw(page, { value: "see [the guide](docs/guide/x.md) here" });
    await cursorIn(page, "guide");
    await tool(page, "Link").click();
    await panel(page).getByRole("button", { name: "Apply" }).click();
    await expect(panel(page)).toHaveCount(0);
    expect(await given(page)).toEqual([]);
  });

  test("a changed address is the whole link's, with only a part chosen", async ({ page }) => {
    await draw(page, { value: 'see [the old guide](docs/x.md "Old") here' });
    await choose(page, "old");
    await tool(page, "Link").click();
    await apply(page, "https://example.com");
    await expect.poll(() => holds(page)).toBe('see [the old guide](https://example.com "Old") here');
  });

  test("with nothing chosen and no link, the address goes in as its own words, and typing goes on after the link", async ({ page }) => {
    await draw(page, { value: "see  here" });
    await rich(page).click();
    await page.keyboard.press("Home");
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
    await tool(page, "Link").click();
    await apply(page, "example.com");
    await expect.poll(() => holds(page)).toBe("see [example.com](https://example.com) here");
    await page.keyboard.type("!");
    await expect.poll(() => holds(page)).toBe("see [example.com](https://example.com)! here");
  });

  test("a choice over two links and words becomes one link, and what stood outside stays", async ({ page }) => {
    await draw(page, { value: "[first one](https://a.example) and [last one](https://b.example)" });
    await choose(page, "one", "last");
    await tool(page, "Link").click();
    await expect(field(page)).toHaveValue("");
    await expect(panel(page).getByRole("button", { name: "Remove" })).toBeVisible();
    await apply(page, "https://c.example");
    await expect.poll(() => holds(page)).toBe("[first](https://a.example) [one and last](https://c.example) [one](https://b.example)");
  });

  test("Remove takes off every link the choice touches, whole", async ({ page }) => {
    await draw(page, { value: "[first one](https://a.example) and [last one](https://b.example) end" });
    await choose(page, "one", "last");
    await tool(page, "Link").click();
    await panel(page).getByRole("button", { name: "Remove" }).click();
    await expect.poll(() => holds(page)).toBe("first one and last one end");
  });

  for (const address of ["javascript:alert(1)", " JaVaScRiPt:alert(1)", "java script:alert(1)", "data:text/html,<b>x</b>", "//example.com"]) {
    test(`an address that is refused is said, kept in the field and never stored: ${JSON.stringify(address)}`, async ({ page }) => {
      await draw(page, { value: "one chosen two" });
      await choose(page, "chosen");
      await tool(page, "Link").click();
      await apply(page, address);
      await expect(panel(page).getByRole("alert")).toHaveText("This address cannot be used.");
      await expect(field(page)).toHaveAttribute("aria-invalid", "true");
      await expect(field(page)).toHaveAccessibleDescription("This address cannot be used.");
      await expect(field(page)).toHaveValue(address);
      expect(await given(page)).toEqual([]);
      await expect(rich(page).locator("a")).toHaveCount(0);
    });
  }

  test("Escape closes the panel and nothing else, and the text has the focus and the choice", async ({ page }) => {
    await draw(page, { value: "one chosen two" });
    await choose(page, "chosen");
    await tool(page, "Link").click();
    await expect(field(page)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(panel(page)).toHaveCount(0);
    await expect.poll(() => at(page)).toEqual({ chosen: "chosen", inText: true });
    expect(await given(page)).toEqual([]);
  });

  test("in a dialog one Escape closes the panel, and the next one the dialog", async ({ page }) => {
    await draw(page, { value: "one chosen two", dialog: true });
    await choose(page, "chosen");
    await page.keyboard.press("ControlOrMeta+k");
    await expect(field(page)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(panel(page)).toHaveCount(0);
    await expect(page.getByRole("dialog", { name: "Edit" })).toBeVisible();
    await expect.poll(() => at(page)).toEqual({ chosen: "chosen", inText: true });
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Edit" })).toBeHidden();
  });

  test("in a popover the panel closes by itself, by Apply and by Escape, and the popover stays", async ({ page }) => {
    await draw(page, { value: "one chosen two", popover: true });
    await choose(page, "chosen");
    await tool(page, "Link").click();
    await page.keyboard.press("Escape");
    await expect(panel(page)).toHaveCount(0);
    await expect(page.getByRole("dialog", { name: "Edit" })).toBeVisible();
    await expect.poll(() => at(page)).toEqual({ chosen: "chosen", inText: true });
    await tool(page, "Link").click();
    await apply(page, "example.com");
    await expect(page.getByRole("dialog", { name: "Edit" })).toBeVisible();
    await expect.poll(() => at(page)).toEqual({ chosen: "chosen", inText: true });
  });

  test("Tab goes from the field over Apply and out to the text, and the panel closes", async ({ page }) => {
    await draw(page, { value: "one chosen two" });
    await choose(page, "chosen");
    await page.keyboard.press("ControlOrMeta+k");
    await expect(field(page)).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(panel(page).getByRole("button", { name: "Apply" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(panel(page)).toHaveCount(0);
    await expect.poll(() => at(page)).toEqual({ chosen: "chosen", inText: true });
  });

  test("a second press on Link closes the panel, and the text has the focus and the choice", async ({ page }) => {
    await draw(page, { value: "one chosen two" });
    await choose(page, "chosen");
    await tool(page, "Link").click();
    await expect(field(page)).toBeFocused();
    await tool(page, "Link").click();
    await expect(panel(page)).toHaveCount(0);
    await expect.poll(() => at(page)).toEqual({ chosen: "chosen", inText: true });
  });

  test("a press elsewhere closes the panel and leaves the focus there", async ({ page }) => {
    await draw(page, { value: "one chosen two" });
    await choose(page, "chosen");
    await tool(page, "Link").click();
    await page.getByText("Elsewhere on the page.").click();
    await expect(panel(page)).toHaveCount(0);
    expect((await at(page)).inText).toBe(false);
  });

  test("a text from outside closes the panel", async ({ page }) => {
    await draw(page, { value: "one chosen two" });
    await choose(page, "chosen");
    await tool(page, "Link").click();
    await page.evaluate(() => (window as unknown as { owner: Owner }).owner.put("another record"));
    await expect(panel(page)).toHaveCount(0);
    expect(await given(page)).toEqual([]);
  });

  for (const where of ["the field", "Apply", "Remove"]) {
    test(`Enter that is held down in ${where} writes nothing over the chosen words`, async ({ page }) => {
      await draw(page, { value: "one [chosen](https://a.example) two" });
      await choose(page, "chosen");
      await tool(page, "Link").click();
      if (where === "the field") await field(page).fill("b.example");
      else await panel(page).getByRole("button", { name: where }).focus();
      for (let i = 0; i < 4; i++) {
        await page.keyboard.down("Enter"); // the second and later ones are a key that repeats
        await page.waitForTimeout(30);
      }
      await page.keyboard.up("Enter");
      const words = where === "the field" ? "[chosen](https://b.example)" : where === "Apply" ? "[chosen](https://a.example)" : "chosen";
      await expect.poll(() => at(page)).toEqual({ chosen: "chosen", inText: true });
      expect(await holds(page)).toBe(`one ${words} two`);
    });
  }

  test("the Enter that ends a word in Japanese does not apply, also as Safari marks it", async ({ page }) => {
    await draw(page, { value: "one chosen two" });
    await choose(page, "chosen");
    await tool(page, "Link").click();
    await field(page).fill("example.com");
    await field(page).evaluate((el) => el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true } as KeyboardEventInit)));
    await expect(field(page)).toBeFocused();
    expect(await given(page)).toEqual([]);
  });

  test("chosen cells of a table get the link, each of them and no other", async ({ page }) => {
    await draw(page, { value: "| a   | b   |\n| --- | --- |\n| one | two |\n| six | ten |" });
    const cell = async (words: string) => (await rich(page).locator("td", { hasText: words }).boundingBox())!;
    const [first, last] = [await cell("one"), await cell("six")];
    await page.mouse.move(first.x + 8, first.y + 12);
    await page.mouse.down();
    await page.mouse.move(last.x + 14, last.y + 12, { steps: 6 });
    await page.mouse.up();
    await expect(rich(page).locator(".selectedCell")).toHaveCount(2);
    await tool(page, "Link").click();
    await apply(page, "a.example");
    await expect(rich(page).locator("a")).toHaveText(["one", "six"]);
    await tool(page, "Link").click();
    await panel(page).getByRole("button", { name: "Remove" }).click();
    await expect(rich(page).locator("a")).toHaveCount(0);
  });

  test("in a code block there is no link to make, and no panel", async ({ page }) => {
    await draw(page, { value: "```\ncode here\n```" });
    await choose(page, "here");
    await tool(page, "Link").click();
    await page.keyboard.press("ControlOrMeta+k");
    await expect(panel(page)).toHaveCount(0);
  });
});

// In Rich a box under about 305 pixels has no room for the two lists, and one under about 270 none for "Code" and
// "Link" either; in Markdown mode, under about 370 and 335. The letters of a machine differ by a few pixels, so the
// widths here are well inside a step.
const narrow = (page: Page, width: number) => page.evaluate((w) => (window as unknown as { owner: Owner }).owner.narrow(w), width);
const row = (page: Page) => page.getByRole("toolbar", { name: "Formatting" });
const names = (page: Page) =>
  row(page).getByRole("button").evaluateAll((all) => all.map((one) => one.getAttribute("aria-label") ?? one.textContent));
const height = (page: Page) => row(page).evaluate((el) => (el as HTMLElement).offsetHeight);
const item = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });
const ALL = ["Bold", "Italic", "Code", "Link", "Bulleted list", "Numbered list", "Insert", "Markdown (MD)"];
const WITHOUT_LISTS = ["Bold", "Italic", "Code", "Link", "Insert", "More", "Markdown (MD)"];
const SHORTEST = ["Bold", "Italic", "Insert", "More", "Markdown (MD)"];

/** The words the page has chosen, and the words that only look chosen. */
const under = (page: Page) =>
  page.evaluate(() => ({
    chosen: getSelection()!.toString(),
    marked: [...(CSS.highlights.get("chosen-under-a-menu-8gn1") ?? [])].map((range) => String(range as unknown as Range)).join(),
  }));

test.describe("editor More", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name === "phone", "The widths are those of a mouse's buttons."));

  test("whole groups go behind More, the lists first, stay one line and come back", async ({ page }) => {
    await draw(page, { value: "word", width: 600 });
    await expect.poll(() => names(page)).toEqual(ALL);
    const one = await height(page);
    await narrow(page, 292);
    await expect.poll(() => names(page)).toEqual(WITHOUT_LISTS);
    expect(await height(page)).toBe(one);
    await narrow(page, 251);
    await expect.poll(() => names(page)).toEqual(SHORTEST);
    expect(await height(page)).toBe(one);
    await narrow(page, 600);
    await expect.poll(() => names(page)).toEqual(ALL);
  });

  test("it is right the first time it is drawn, and in Markdown mode, where Preview never moves", async ({ page }) => {
    await draw(page, { value: "word", width: 251 });
    await expect.poll(() => names(page)).toEqual(SHORTEST);
    await narrow(page, 350); // In the middle of the widths where only the lists have gone, in each engine.
    await tool(page, "Markdown (MD)").click();
    await expect.poll(() => names(page)).toEqual(["Bold", "Italic", "Code", "Link", "Insert", "More", "Preview", "Markdown (MD)"]);
  });

  test("with every group moved and still no room, Preview and MD can be reached, and the page hears of no error", async ({ page }) => {
    await page.addInitScript(() => {
      const heard: string[] = [];
      Object.assign(window, { heard });
      window.addEventListener("error", (event) => heard.push(event.message));
    });
    await draw(page, { value: "word", width: 600 });
    await tool(page, "Markdown (MD)").click();
    await narrow(page, 233);
    await expect.poll(() => names(page)).toEqual(["Bold", "Italic", "Insert", "More", "Preview", "Markdown (MD)"]);
    const box = (await page.getByTestId("around").boundingBox())!;
    for (const name of ["Preview", "Markdown (MD)"]) {
      const button = (await tool(page, name).boundingBox())!;
      expect(button.x + button.width, name).toBeLessThanOrEqual(box.x + box.width);
    }
    await tool(page, "Preview").click();
    await expect(page.getByRole("group", { name: "Preview" })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { heard: string[] }).heard)).toEqual([]);
  });

  test("a box that gets wider and narrower little by little is no error for the page", async ({ page }) => {
    await page.addInitScript(() => {
      const heard: string[] = [];
      Object.assign(window, { heard });
      window.addEventListener("error", (event) => heard.push(event.message));
    });
    await draw(page, { value: "word", width: 200 });
    for (const width of [230, 250, 270, 300, 340, 300, 270, 250, 200]) {
      await narrow(page, width);
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    }
    expect(await page.evaluate(() => (window as unknown as { heard: string[] }).heard)).toEqual([]);
  });

  test("Link in More does nothing in a code block, and the text has the focus again", async ({ page }) => {
    await draw(page, { value: "```\ncode here\n```", width: 215 });
    await choose(page, "here");
    await tool(page, "More").click();
    await item(page, "Link").click();
    await expect(panel(page)).toHaveCount(0);
    await expect.poll(() => at(page)).toEqual({ chosen: "here", inText: true });
  });

  test("a row that runs from the right moves the same groups", async ({ page }) => {
    await draw(page, { value: "word", width: 251, dir: "rtl" });
    await expect.poll(() => names(page)).toEqual(SHORTEST);
    await narrow(page, 600);
    await expect.poll(() => names(page)).toEqual(ALL);
  });

  test("a list chosen in More makes the lines a list, and the text has the focus", async ({ page }) => {
    await draw(page, { value: "one chosen two", width: 292 });
    await choose(page, "chosen");
    await tool(page, "More").click();
    await expect(page.getByRole("menuitem")).toHaveText(["Bulleted list", "Numbered list"]);
    await item(page, "Bulleted list").click();
    await expect.poll(() => holds(page)).toBe("- one chosen two");
    await expect.poll(() => at(page)).toEqual({ chosen: "chosen", inText: true });
  });

  test("Link chosen in More opens its panel there, keeps the choice, and Escape goes back to the text", async ({ page }) => {
    await draw(page, { value: "one chosen two", width: 215 });
    await choose(page, "chosen");
    await tool(page, "More").click();
    await expect(page.getByRole("menuitem")).toHaveText(["Code", "Link", "Bulleted list", "Numbered list"]);
    await item(page, "Link").click();
    await expect(field(page)).toBeFocused();
    const more = (await tool(page, "More").boundingBox())!;
    const box = (await panel(page).boundingBox())!;
    expect(Math.abs(box.x - more.x)).toBeLessThan(2);
    await page.keyboard.press("Escape");
    await expect(panel(page)).toHaveCount(0);
    await expect.poll(() => at(page)).toEqual({ chosen: "chosen", inText: true });
    // and applied from there
    await tool(page, "More").click();
    await item(page, "Link").click();
    await apply(page, "example.com");
    await expect.poll(() => holds(page)).toBe("one [chosen](https://example.com) two");
    await expect.poll(() => at(page)).toEqual({ chosen: "chosen", inText: true });
  });

  test("Ctrl or Cmd with K opens the panel at More while Link is in there", async ({ page }) => {
    await draw(page, { value: "one chosen two", width: 215 });
    await choose(page, "chosen");
    await page.keyboard.press("ControlOrMeta+k");
    await expect(field(page)).toBeFocused();
    const more = (await tool(page, "More").boundingBox())!;
    expect(Math.abs((await panel(page).boundingBox())!.x - more.x)).toBeLessThan(2);
  });

  test("a box that gets narrower under the open panel keeps it, with what was typed, and it goes to More", async ({ page }) => {
    await draw(page, { value: "one chosen two", width: 600 });
    await choose(page, "chosen");
    await tool(page, "Link").click();
    await field(page).fill("example.com");
    await narrow(page, 215);
    await expect.poll(() => names(page)).toEqual(SHORTEST);
    await expect(field(page)).toHaveValue("example.com");
    await expect(field(page)).toBeFocused();
    const more = (await tool(page, "More").boundingBox())!;
    await expect.poll(async () => Math.abs((await panel(page).boundingBox())!.x - more.x)).toBeLessThan(2);
    await page.keyboard.press("Enter");
    await expect.poll(() => holds(page)).toBe("one [chosen](https://example.com) two");
    await expect.poll(() => at(page)).toEqual({ chosen: "chosen", inText: true });
  });

  test("Link chosen in More in Markdown mode writes the link and chooses its address", async ({ page }) => {
    await draw(page, { value: "one", width: 215 });
    await tool(page, "Markdown (MD)").click();
    await page.locator("textarea").evaluate((text: HTMLTextAreaElement) => {
      text.focus();
      text.setSelectionRange(0, 3);
    });
    await tool(page, "More").click();
    await item(page, "Link").click();
    await expect(page.locator("textarea")).toBeFocused();
    await expect(page.locator("textarea")).toHaveValue("[one](https://)");
    expect(await page.locator("textarea").evaluate((t: HTMLTextAreaElement) => t.value.slice(t.selectionStart, t.selectionEnd))).toBe("https://");
  });

  test("in a dialog one Escape closes the menu of More, and the text has the focus again", async ({ page }) => {
    await draw(page, { value: "one chosen two", width: 292, dialog: true });
    await choose(page, "chosen");
    await tool(page, "More").click();
    await expect(page.getByRole("menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(page.getByRole("dialog", { name: "Edit" })).toBeVisible();
    await expect.poll(() => at(page)).toEqual({ chosen: "chosen", inText: true });
  });

  // Under a menu the words that are chosen are not the browser's own choice, for which iOS draws a bar over the menu
  // (#746). They are marked instead, and the text takes them as its choice again.
  for (const [menu, width] of [["More", 215], ["Insert", 600]] as const) {
    test(`while ${menu} is open the chosen words are marked and are no choice of the page, and Escape gives the choice back`, async ({ page }) => {
      await draw(page, { value: "one chosen two", width });
      await choose(page, "chosen");
      await tool(page, menu).click();
      await expect(page.getByRole("menu")).toBeVisible();
      await expect.poll(() => under(page)).toEqual({ chosen: "", marked: "chosen" });
      await page.keyboard.press("Escape");
      await expect(page.getByRole("menu")).toHaveCount(0);
      await expect.poll(() => at(page)).toEqual({ chosen: "chosen", inText: true });
      await expect.poll(() => under(page)).toEqual({ chosen: "chosen", marked: "" });
      expect(await holds(page)).toBe("one chosen two");
    });
  }

  for (const [name, written] of [
    ["Code", "one `chosen` two"],
    ["Bulleted list", "- one chosen two"],
    ["Numbered list", "1. one chosen two"],
  ] as const) {
    test(`${name} chosen in More works on the chosen words, one Undo takes it back, and no mark is left`, async ({ page }) => {
      await draw(page, { value: "one chosen two", width: 215 });
      await choose(page, "chosen");
      await tool(page, "More").click();
      await item(page, name).click();
      await expect.poll(() => holds(page)).toBe(written);
      await expect.poll(() => under(page)).toEqual({ chosen: "chosen", marked: "" });
      await page.keyboard.press("ControlOrMeta+z");
      await expect.poll(() => holds(page)).toBe("one chosen two");
    });
  }

  test("an item of More chosen with the keys works on the chosen words", async ({ page }) => {
    await draw(page, { value: "one chosen two", width: 215 });
    await choose(page, "chosen");
    await tool(page, "More").focus();
    await page.keyboard.press("Enter");
    await expect(item(page, "Code")).toBeFocused();
    await expect.poll(() => under(page)).toEqual({ chosen: "", marked: "chosen" });
    await page.keyboard.press("Enter");
    await expect.poll(() => holds(page)).toBe("one `chosen` two");
  });

  test("More opened and closed from its button by the keys keeps the focus there, and the words still look chosen", async ({ page }) => {
    await draw(page, { value: "one chosen two", width: 215 });
    await choose(page, "chosen");
    await tool(page, "More").focus();
    await page.keyboard.press("Enter");
    await expect(item(page, "Code")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(tool(page, "More")).toBeFocused();
    await expect.poll(() => under(page)).toEqual({ chosen: "", marked: "chosen" });
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect.poll(() => holds(page)).toBe("one `chosen` two");
    await expect.poll(async () => (await under(page)).marked).toBe("");
  });

  test("More pressed while Insert is open: the words are still marked, and Escape leaves them so", async ({ page }) => {
    await draw(page, { value: "one chosen two", width: 215 });
    await choose(page, "chosen");
    await tool(page, "Insert").click();
    await expect.poll(() => under(page)).toEqual({ chosen: "", marked: "chosen" });
    await tool(page, "More").click();
    await expect(item(page, "Code")).toBeVisible();
    await expect.poll(() => under(page)).toEqual({ chosen: "", marked: "chosen" });
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    expect(await under(page)).toEqual({ chosen: "", marked: "chosen" });
  });

  /** The app gives a text that only the Markdown mode keeps, so the rich text goes. */
  const gone = async (page: Page) => {
    await page.evaluate(() => (window as unknown as { owner: Owner }).owner.put("* a star"));
    await expect(rich(page)).toHaveCount(0);
  };

  test("an editor that goes while More is open takes its mark along", async ({ page }) => {
    await draw(page, { value: "one chosen two", width: 215 });
    await choose(page, "chosen");
    await tool(page, "More").click();
    await expect.poll(async () => (await under(page)).marked).toBe("chosen");
    await gone(page);
    expect(await page.evaluate(() => CSS.highlights.has("chosen-under-a-menu-8gn1"))).toBe(false);
  });

  test("an editor that goes leaves the mark of another editor", async ({ page }) => {
    await draw(page, { value: "one chosen two", width: 215 });
    await choose(page, "chosen");
    await tool(page, "More").click();
    await page.keyboard.press("Escape");
    await expect.poll(() => under(page)).toEqual({ chosen: "chosen", marked: "" });
    await page.evaluate(() => CSS.highlights.set("chosen-under-a-menu-8gn1", new Highlight()));
    await gone(page);
    expect(await page.evaluate(() => CSS.highlights.has("chosen-under-a-menu-8gn1"))).toBe(true);
  });

  test("chosen cells of a table stay marked by the engine alone while Insert is open", async ({ page }) => {
    await draw(page, { value: "| a   | b   |\n| --- | --- |\n| one | two |\n| six | ten |" });
    const cell = async (words: string) => (await rich(page).locator("td", { hasText: words }).boundingBox())!;
    const [first, last] = [await cell("one"), await cell("six")];
    await page.mouse.move(first.x + 8, first.y + 12);
    await page.mouse.down();
    await page.mouse.move(last.x + 14, last.y + 12, { steps: 6 });
    await page.waitForTimeout(150); // a slow hand: WebKit loses cells that are chosen with a fast one (#677)
    await page.mouse.up();
    await expect(rich(page).locator(".selectedCell")).toHaveCount(2);
    await tool(page, "Insert").click();
    await expect(page.getByRole("menu")).toBeVisible();
    expect((await under(page)).marked).toBe("");
    await expect(rich(page).locator(".selectedCell")).toHaveCount(2);
  });

  test("with only a cursor, More and Escape leave it where it was", async ({ page }) => {
    await draw(page, { value: "one chosen two", width: 215 });
    await cursorIn(page, "chosen");
    await tool(page, "More").click();
    await expect(page.getByRole("menu")).toBeVisible();
    expect((await under(page)).marked).toBe("");
    await page.keyboard.press("Escape");
    await expect.poll(() => at(page)).toEqual({ chosen: "", inText: true });
    await page.keyboard.type("X");
    await expect.poll(() => holds(page)).toBe("one chXosen two");
  });

  test("a press elsewhere closes More and leaves no mark", async ({ page }) => {
    await draw(page, { value: "one chosen two", width: 215 });
    await choose(page, "chosen");
    await tool(page, "More").click();
    await expect.poll(() => under(page)).toEqual({ chosen: "", marked: "chosen" });
    await page.getByText("Elsewhere on the page.").click();
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect.poll(async () => (await under(page)).marked).toBe("");
    expect((await at(page)).inText).toBe(false); // the focus stays where the press went, as before
  });

  test("a second press on More closes it, and the choice is back", async ({ page }) => {
    await draw(page, { value: "one chosen two", width: 215 });
    await choose(page, "chosen");
    await tool(page, "More").click();
    await expect.poll(() => under(page)).toEqual({ chosen: "", marked: "chosen" });
    await tool(page, "More").click();
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect.poll(() => at(page)).toEqual({ chosen: "chosen", inText: true });
    await expect.poll(async () => (await under(page)).marked).toBe("");
  });

  test("a tool of the row pressed while More is open works on the chosen words", async ({ page }) => {
    await draw(page, { value: "one chosen two", width: 292 });
    await choose(page, "chosen");
    await tool(page, "More").click();
    await expect.poll(() => under(page)).toEqual({ chosen: "", marked: "chosen" });
    await tool(page, "Bold").click();
    await expect.poll(() => holds(page)).toBe("one **chosen** two");
    await expect.poll(() => under(page)).toEqual({ chosen: "chosen", marked: "" });
  });

  test("a press into the text while More is open puts the cursor there, and typing goes on", async ({ page }) => {
    await draw(page, { value: "one chosen two", width: 215 });
    await choose(page, "chosen");
    await tool(page, "More").click();
    await expect.poll(() => under(page)).toEqual({ chosen: "", marked: "chosen" });
    const box = (await rich(page).locator("p").boundingBox())!;
    await page.mouse.click(box.x + 2, box.y + box.height / 2);
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect.poll(() => under(page)).toEqual({ chosen: "", marked: "" });
    await page.waitForTimeout(100); // the engine hears of the cursor a moment later
    await page.keyboard.type("X");
    await expect.poll(() => holds(page)).toBe("Xone chosen two");
  });

  test("Link from More draws no mark under its panel, as Link from the row draws none", async ({ page }) => {
    await draw(page, { value: "one chosen two", width: 215 });
    await choose(page, "chosen");
    await tool(page, "More").click();
    await item(page, "Link").click();
    await expect(field(page)).toBeFocused();
    expect((await under(page)).marked).toBe("");
    await apply(page, "example.com");
    await expect.poll(() => holds(page)).toBe("one [chosen](https://example.com) two");
    await expect.poll(() => at(page)).toEqual({ chosen: "chosen", inText: true });
  });

  test("the arrow keys pass the tools that are away, and a tool that moves away gives More the focus", async ({ page }) => {
    await draw(page, { value: "word", width: 600 });
    await tool(page, "Bulleted list").focus();
    await narrow(page, 292);
    await expect(tool(page, "More")).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(tool(page, "Insert")).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(tool(page, "Link")).toBeFocused();
    await page.keyboard.press("End");
    await expect(tool(page, "Markdown (MD)")).toBeFocused();
    await tool(page, "More").focus();
    await narrow(page, 600);
    await expect.poll(() => names(page)).toEqual(ALL);
    await expect(tool(page, "Bulleted list")).toBeFocused();
    expect(await row(page).evaluate((el) => [...el.querySelectorAll<HTMLElement>("[data-editor-tool]")].filter((t) => t.tabIndex === 0).length)).toBe(1);
  });
});

// An iPhone keeps the Shift of its keyboard from the text to the address field unless the text lets the focus go first
// (#670). Only a phone shows the letter; here: who has the focus between the finger coming up and the click.
/** Which system the page takes itself to be on: GitHub's machine is no Apple one. Call it before `draw`. */
const on = (page: Page, platform: string) =>
  page.addInitScript((name) => Object.defineProperty(Navigator.prototype, "platform", { configurable: true, get: () => name }), platform);

/** A pointer on "Link", in its middle or `below` it. */
async function link(page: Page, event: "pointerdown" | "pointerup" | "pointercancel", pointerType = "touch", below = 0) {
  const box = (await tool(page, "Link").boundingBox())!;
  await tool(page, "Link").dispatchEvent(event, { pointerType, clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 + below });
}

for (const [pointerType, platform, inText] of [
  ["touch", "iPhone", false],
  ["pen", "MacIntel", false], // an iPad calls itself that
  ["mouse", "MacIntel", true],
  ["touch", "Linux armv8l", true],
] as const)
  test(`editor link: as a ${pointerType} on ${platform} comes up on "Link", the text ${inText ? "keeps" : "lets go of"} the focus`, async ({ page }, info) => {
    test.skip(info.project.name === "phone", "The events are made here.");
    await on(page, platform);
    await draw(page, { value: "one chosen two" });
    await choose(page, "chosen");
    await link(page, "pointerdown", pointerType);
    expect((await at(page)).inText).toBe(true); // it may still slide off, or be the start of a scroll
    await link(page, "pointerup", pointerType);
    expect(await page.evaluate(() => !!document.activeElement?.closest(".ProseMirror"))).toBe(inText);
    expect((await under(page)).marked).toBe(inText ? "" : "chosen");
    await tool(page, "Link").dispatchEvent("click");
    await expect(field(page)).toBeFocused();
    expect((await under(page)).marked).toBe("");
    await apply(page, "example.com");
    await expect.poll(() => holds(page)).toBe("one [chosen](https://example.com) two");
    await expect.poll(() => at(page)).toEqual({ chosen: "chosen", inText: true });
  });

for (const how of ["slides off", "begins to scroll", "is held", "is in a code block"] as const)
  test(`editor link: a finger that ${how} opens no panel, and the text has the focus and the choice`, async ({ page }, info) => {
    test.skip(info.project.name === "phone", "The events are made here.");
    await on(page, "iPhone");
    await draw(page, { value: how === "is in a code block" ? "```\none chosen two\n```" : "one chosen two" });
    await choose(page, "chosen");
    await link(page, "pointerdown");
    if (how === "begins to scroll") await link(page, "pointercancel");
    else await link(page, "pointerup", "touch", how === "slides off" ? 200 : 0);
    if (how === "is in a code block") await tool(page, "Link").dispatchEvent("click");
    // A phone opens its keyboard only for a focus that comes with the touch: the text never lets go, but for a long press,
    // which cannot be told from a tap until no click comes.
    expect((await at(page)).inText).toBe(how !== "is held");
    await expect.poll(() => under(page)).toEqual({ chosen: "chosen", marked: "" });
    expect(await at(page)).toEqual({ chosen: "chosen", inText: true });
    await expect(panel(page)).toHaveCount(0);
    await page.keyboard.type("X");
    await expect.poll(() => holds(page)).toContain("one X two");
  });

test("editor link: after a long press, the focus stays where the person went since", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "The events are made here.");
  await on(page, "iPhone");
  await draw(page, { value: "one chosen two" });
  await choose(page, "chosen");
  await link(page, "pointerdown");
  await link(page, "pointerup");
  await tool(page, "Bold").focus();
  await expect.poll(async () => (await under(page)).marked).toBe("");
  await expect(tool(page, "Bold")).toBeFocused();
});

test("editor link: a finger opens the panel, applies, and the choice is in the text again", async ({ browser }, info) => {
  test.skip(info.project.name !== "phone", "A finger on a phone.");
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await on(page, "iPhone");
  await draw(page, { value: "one chosen two" });
  await choose(page, "chosen");
  await tool(page, "Link").tap();
  await expect(field(page)).toBeFocused();
  const box = (await panel(page).boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  await field(page).fill("example.com");
  await panel(page).getByRole("button", { name: "Apply" }).tap();
  await expect.poll(() => holds(page)).toBe("one [chosen](https://example.com) two");
  await expect.poll(() => at(page)).toEqual({ chosen: "chosen", inText: true });
  await context.close();
});
