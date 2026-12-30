import { expect, type Locator, type Page, test } from "@playwright/test";

// What only a browser can say of the Markdown editor's row of tools: that a press never takes the selection away from
// the text, that the row fits a phone, that a touch on a button hits that button, and that nothing moves while the rich
// editor's engine arrives. The plug-in's other tests have no layout and no selection of the browser's own.

const at = (sample: string) => `/?plugin=markdown&component=markdown-editor&sample=${sample}&theme=light`;
const tool = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const box = (page: Page) => page.locator("textarea");
const rich = (page: Page) => page.locator(".ProseMirror");

async function open(page: Page, sample = "withLabel") {
  await page.goto(at(sample));
  await expect(page.locator("[data-sample-ready]")).toBeVisible();
  await expect(tool(page, "Markdown (MD)")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
const selected = (page: Page) =>
  page.evaluate(() => {
    const at = document.activeElement;
    const words = at instanceof HTMLTextAreaElement ? at.value.slice(at.selectionStart, at.selectionEnd) : String(getSelection());
    return { inText: !!at?.closest("[data-editor-text]"), words: words.trim() };
  });
/** The middle of one word of the rich text, so that two clicks choose it. */
const placeOf = (page: Page, word: string) =>
  rich(page).evaluate((root, word) => {
    const all = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = all.nextNode() as Text | null; node; node = all.nextNode() as Text | null) {
      const from = node.data.indexOf(word);
      if (from < 0) continue;
      const range = document.createRange();
      range.setStart(node, from);
      range.setEnd(node, from + word.length);
      const r = range.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }
    throw new Error(`no "${word}"`);
  }, word);

for (const finger of [false, true]) {
  const by = finger ? "a finger" : "the mouse";

  test(`editor: a tool pressed by ${by} keeps the focus and the selection in the text`, async ({ browser }, info) => {
    test.skip((info.project.name === "phone") !== finger, "The mouse at a desk, a finger on a phone.");
    const context = await browser.newContext(finger ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const press = (what: Locator) => (finger ? what.tap() : what.click());
    await open(page);
    await expect(tool(page, "Bold")).toBeEnabled();
    const word = await placeOf(page, "current");
    await page.mouse.dblclick(word.x, word.y);
    await expect.poll(async () => (await selected(page)).words).toBe("current");
    await page.evaluate(() => {
      (window as unknown as { left: number }).left = 0;
      document.querySelector("[data-editor-text]")!.addEventListener("focusout", () => (window as unknown as { left: number }).left++);
    });
    await press(tool(page, "Bold"));
    await expect(rich(page).locator("strong", { hasText: "current" })).toHaveCount(1);
    expect(await selected(page)).toEqual({ inText: true, words: "current" });
    expect(await page.evaluate(() => (window as unknown as { left: number }).left)).toBe(0);

    await press(tool(page, "Markdown (MD)"));
    await box(page).evaluate((text: HTMLTextAreaElement) => {
      text.focus();
      const from = text.value.indexOf("quay");
      text.setSelectionRange(from, from + 4);
    });
    await press(tool(page, "Italic"));
    expect(await selected(page)).toEqual({ inText: true, words: "quay" });
    await expect(box(page)).toHaveValue(/_quay_/);

    await press(tool(page, "Insert"));
    await press(page.getByRole("menuitem", { name: "Quote" }));
    await expect(box(page)).toHaveValue(/^> /);
    expect((await selected(page)).inText).toBe(true);
    await context.close();
  });
}

test("editor: a tool pressed by key writes around the selection of the rich text and goes back to it", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "A phone has no keys.");
  await open(page);
  await expect(tool(page, "Bold")).toBeEnabled();
  const word = await placeOf(page, "current");
  await page.mouse.dblclick(word.x, word.y);
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Home");
  await expect(tool(page, "Bold")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(rich(page).locator("strong", { hasText: "current" })).toHaveCount(1);
  expect(await selected(page)).toEqual({ inText: true, words: "current" });
});

// The browser tells of a choice a moment after it is made. A busy page can have the tool pressed before that, and the
// tool must still write around the words that are marked. Here the two happen at once, so that it is always so.
for (const [by, leaves] of [
  ["that has the focus", true],
  ["pressed with the focus still in the text", false],
] as const) {
  test(`editor: a tool ${by} takes the words that are marked, before the engine has heard of them`, async ({ page, browserName }, info) => {
    test.skip(info.project.name === "phone", "The same code on a phone.");
    test.skip(leaves && browserName === "webkit", "WebKit drops the mark when a script moves the focus: nothing is marked then.");
    await open(page);
    await expect(tool(page, "Bold")).toBeEnabled();
    await rich(page).focus();
    await rich(page).evaluate((root, leaves) => {
      const all = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let node = all.nextNode() as Text;
      while (!node.data.includes("current")) node = all.nextNode() as Text;
      const from = node.data.indexOf("current");
      getSelection()!.setBaseAndExtent(node, from, node, from + 7);
      const bold = document.querySelector<HTMLElement>('[aria-label="Bold"]')!;
      if (leaves) bold.focus();
      bold.click();
    }, leaves);
    await expect(rich(page).locator("strong", { hasText: "current" })).toHaveCount(1);
    expect(await selected(page)).toEqual({ inText: true, words: "current" });
  });
}

test("editor: a held Enter on a tool presses it once, and types nothing into the text it goes back to", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "A phone has no keys.");
  await open(page);
  await expect(tool(page, "Bold")).toBeEnabled();
  const held = async () => {
    await tool(page, "Bold").focus();
    for (let i = 0; i < 6; i++) await page.keyboard.down("Enter");
    await page.keyboard.up("Enter");
  };
  const paragraphs = await rich(page).locator("p").count();
  const word = await placeOf(page, "current");
  await page.mouse.dblclick(word.x, word.y);
  await held();
  await expect(rich(page).locator("strong", { hasText: "current" })).toHaveCount(1);
  await expect(rich(page).locator("p")).toHaveCount(paragraphs);
  await tool(page, "Markdown (MD)").click();
  const lines = (await box(page).inputValue()).split("\n").length;
  await held();
  expect((await box(page).inputValue()).split("\n")).toHaveLength(lines);
});

test("editor: the frame wears the ring while the text has the focus, and not while a tool has it", async ({ page }) => {
  await open(page);
  const ring = () => page.locator("[data-8gn1-markdown-editor] > div").evaluate((frame) => getComputedStyle(frame).outlineStyle);
  expect(await ring()).toBe("none");
  await rich(page).focus();
  expect(await ring()).toBe("solid");
  await tool(page, "Markdown (MD)").focus();
  expect(await ring()).toBe("none");
});

test("editor: on a phone the whole row stands in one line at 360 and 390, and a touch hits the button it is on", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "A phone's own measure.");
  await open(page);
  // A page that says which density it wants. A phone then gets comfortable, the roomier of the two.
  await page.evaluate(() => document.documentElement.setAttribute("data-density", "comfortable"));
  await tool(page, "Markdown (MD)").click();
  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    const found = await page.getByRole("toolbar", { name: "Formatting" }).evaluate((row) => {
      const buttons = [...row.querySelectorAll("button")].filter((b) => b.offsetWidth > 0); // "More" is away
      return {
        tools: buttons.length,
        lines: new Set(buttons.map((b) => Math.round(b.getBoundingClientRect().top))).size,
        wrong: buttons.flatMap((b) => {
          const r = b.getBoundingClientRect();
          // 1.5 px inside each edge, not 1: where two boxes meet, WebKit and Chromium give the last pixel of the first one to
          // the second, also two plain boxes. At 1 px the answer turns on 0.05 px (#572).
          return [r.left + 1.5, r.left + r.width / 2, r.right - 1.5].filter((x) => document.elementFromPoint(x, r.top + r.height / 2)?.closest("button") !== b).map(() => b.textContent || b.ariaLabel);
        }),
        sideways: document.documentElement.scrollWidth > innerWidth,
      };
    });
    expect(found, `${width}`).toEqual({ tools: 9, lines: 1, wrong: [], sideways: false });
    // And with room to spare. Another machine draws the words a little wider, and so may a person's phone: with half a
    // pixel to spare the row stood in one line on a Mac and in two on Linux.
    const narrower = await page.getByRole("toolbar", { name: "Formatting" }).evaluate(async (row: HTMLElement) => {
      row.style.width = `${row.getBoundingClientRect().width - 8}px`;
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))); // the row measures itself
      const tools = [...row.querySelectorAll("button")].filter((b) => b.offsetWidth > 0).length;
      row.style.width = "";
      return tools;
    });
    expect(narrower, `${width}, in a row 8 px narrower`).toBe(9);
  }
  // In a narrower place groups go behind "More" (#475): still one line, and these four never move.
  for (const width of [320, 280]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(tool(page, "More")).toBeVisible();
    for (const name of ["Bold", "Insert", "Preview", "Markdown (MD)"]) await expect(tool(page, name)).toBeInViewport({ ratio: 1 });
    const lines = await page.getByRole("toolbar", { name: "Formatting" }).evaluate((row) => new Set([...row.querySelectorAll("button")].filter((b) => b.offsetWidth > 0).map((b) => Math.round(b.getBoundingClientRect().top))).size);
    expect(lines, `${width}`).toBe(1);
  }
});

test("editor: nothing moves while the rich editor's engine arrives", async ({ page }) => {
  let go = () => {};
  const held = new Promise<void>((done) => (go = done));
  await page.route(/milkdown/, async (route) => {
    await held;
    await route.continue();
  });
  // Not `load`: Firefox counts the held engine in it, and the page would never be there.
  await page.goto(at("withLabel"), { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("status")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const shape = () =>
    page.locator("[data-8gn1-markdown-editor]").evaluate((editor) => ({
      high: editor.getBoundingClientRect().height,
      row: [...editor.querySelectorAll('[role="toolbar"] button')].map((b) => `${b.textContent || b.ariaLabel} ${Math.round(b.getBoundingClientRect().x)}`),
    }));
  const before = await shape();
  await expect(tool(page, "Bold")).toBeDisabled();
  go();
  await expect(tool(page, "Bold")).toBeEnabled();
  expect(await shape()).toEqual(before);
});

test("editor: a text Rich would change keeps MD on, and its tooltip says why", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "A finger opens no tooltip.");
  await open(page, "opensInMarkdown");
  await expect(tool(page, "Markdown (MD)")).toHaveAttribute("aria-disabled", "true");
  await tool(page, "Markdown (MD)").hover();
  await expect(page.getByRole("tooltip")).toHaveText("Markdown: Rich would change this text");
  await tool(page, "Markdown (MD)").click({ force: true });
  await expect(box(page)).toBeVisible();
});
