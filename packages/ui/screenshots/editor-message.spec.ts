import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import type { Says } from "./editor-message.page";
import { toldApart } from "./told-apart";

// The message of a Field is heard with a MarkdownEditor in it, and an invalid editor looks as an invalid Textarea (#719).
// Rich writes into a box of its engine's, which only a real browser draws as a person gets it.
const drawn = `/@fs${join(import.meta.dirname, "editor-message.page.tsx")}`;
const MODES = ["Rich", "Markdown"] as const;
type Mode = (typeof MODES)[number];

const tool = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).first();
const words = (page: Page, name = "Words") => page.getByRole("textbox", { name, exact: true });
const say = (page: Page, next: Says) => page.evaluate((said) => (window as unknown as { say: (next: Says) => void }).say(said), next);

async function draw(page: Page, mode: Mode, says: Says = {}, dark = false) {
  await page.goto("/");
  if (dark) await page.evaluate(() => (document.documentElement.dataset.theme = "dark"));
  await page.evaluate(async ([from, first]) => ((await import(from)) as typeof import("./editor-message.page")).draw(first), [drawn, says] as const);
  await expect(page.locator(".ProseMirror")).toHaveCount(2);
  if (mode === "Markdown") {
    await tool(page, "Markdown (MD)").click();
    await expect(page.locator("textarea#words")).toBeVisible();
  }
  await page.evaluate(() => document.fonts.ready);
}

/** What the box says of itself. */
const said = (box: Locator) =>
  box.evaluate((el) => ({ describedby: el.getAttribute("aria-describedby"), invalid: el.getAttribute("aria-invalid") }));

for (const mode of MODES) {
  test(`the message of a Field is heard with a MarkdownEditor, after what the app says, in ${mode}`, async ({ page }) => {
    await draw(page, mode, { hint: "Say what changes." });
    await expect(words(page)).toHaveAccessibleDescription("Say what changes.");
    expect(await said(words(page))).toEqual({ describedby: "words-message", invalid: null });
    await say(page, { own: "own" });
    await expect(words(page)).toHaveAccessibleDescription("Kept for a year. Say what changes.");
    // The app names the message itself too: it is named once.
    await say(page, { own: "words-message own" });
    await expect(words(page)).toHaveAttribute("aria-describedby", "words-message own");
    await say(page, { own: undefined, hint: undefined });
    await expect(words(page)).not.toHaveAttribute("aria-describedby");
    await say(page, { error: "Write something.", invalid: true });
    await expect(words(page)).toHaveAccessibleDescription("Write something.");
    expect(await said(words(page))).toEqual({ describedby: "words-message", invalid: "true" });
  });

  test(`a message comes, changes and goes while a person writes, and the focus and the caret stay, in ${mode}`, async ({ page }) => {
    await draw(page, mode);
    await words(page).click();
    await words(page).evaluate((el) => ((window as unknown as { box: Element }).box = el));
    await page.keyboard.type("ac");
    await page.keyboard.press("ArrowLeft");
    await say(page, { error: "Too short.", invalid: true });
    await expect(words(page)).toHaveAccessibleDescription("Too short.");
    await page.keyboard.type("b");
    await say(page, { error: "Still too short.", name: "Ord" });
    await expect(words(page, "Ord")).toHaveAccessibleDescription("Still too short.");
    await page.keyboard.type("b");
    await say(page, { error: undefined, invalid: false, name: "Words" });
    await expect(words(page)).not.toHaveAttribute("aria-describedby");
    await expect(words(page)).toHaveAttribute("aria-invalid", "false");
    await page.keyboard.type("b");
    await expect(words(page)).toBeFocused();
    expect(await words(page).evaluate((el) => (window as unknown as { box: Element }).box === el), "the same box").toBe(true);
    const text = await words(page).evaluate((el) => (el instanceof HTMLTextAreaElement ? el.value : el.textContent));
    expect(text).toBe("abbbc");
  });

  test(`a message that goes when the box is tapped leaves the cursor where the tap put it, in ${mode}`, async ({ browser, browserName, baseURL }, { project }) => {
    test.skip(browserName === "firefox", "Playwright's Firefox has no taps.");
    // On a phone all of a press comes at once, before the engine has heard where the cursor is.
    const context = await browser.newContext({ baseURL, viewport: project.use.viewport, hasTouch: true });
    const page = await context.newPage();
    await draw(page, mode, { value: "one two three four", error: "Too short.", invalid: true });
    await page.evaluate(() => document.addEventListener("click", () => (window as unknown as { say: (next: Says) => void }).say({ error: undefined, invalid: false })));
    const box = (await words(page).boundingBox())!;
    await page.touchscreen.tap(box.x + 80, box.y + 16);
    await expect(words(page)).not.toHaveAttribute("aria-describedby");
    await page.keyboard.type("|");
    const text = await words(page).evaluate((el) => (el instanceof HTMLTextAreaElement ? el.value : el.textContent));
    expect(text).toMatch(/^one .*\|.*four$/);
    await context.close();
  });

  test(`the message stays through a text from outside and through disabled, in ${mode}`, async ({ page }) => {
    await draw(page, mode, { error: "Write something.", invalid: true });
    const has = { describedby: "words-message", invalid: "true" };
    await say(page, { value: "from outside" });
    await expect(words(page)).toContainText("from outside");
    expect(await said(words(page))).toEqual(has);
    await say(page, { disabled: true });
    // Playwright takes a box that is `contenteditable="false"` for one that can be written in.
    const off = mode === "Rich" ? expect(words(page)).toHaveAttribute("contenteditable", "false") : expect(words(page)).toBeDisabled();
    await off;
    expect(await said(words(page))).toEqual(has);
    // A message that changes while it is disabled is taken too.
    await say(page, { error: undefined });
    await expect(words(page)).not.toHaveAttribute("aria-describedby");
    await say(page, { error: "Write something.", disabled: false });
    await expect(words(page)).toBeEnabled();
    if (mode === "Rich") await expect(words(page)).toHaveAttribute("contenteditable", "true");
    expect(await said(words(page))).toEqual(has);
  });

  test(`with the list of "/" open, the box keeps the message and points at the list, in ${mode}`, async ({ page }) => {
    await draw(page, mode, { error: "Write something.", invalid: true });
    await words(page).click();
    await page.keyboard.type("/");
    const list = page.getByRole("listbox", { name: "Insert a block" });
    await expect(list).toBeVisible();
    const points = async () => {
      await expect(words(page)).toHaveAttribute("aria-controls", (await list.getAttribute("id"))!);
      await expect(words(page)).toHaveAttribute("aria-activedescendant", (await list.locator("[aria-selected=true]").getAttribute("id"))!);
      expect((await said(words(page))).invalid).toBe("true");
      expect((await said(words(page))).describedby).toContain("words-message");
    };
    await points();
    // The message changes under the open list: neither what was there nor the list is lost.
    await say(page, { own: "own", error: "Still nothing." });
    await expect(words(page)).toHaveAccessibleDescription("Kept for a year. Still nothing.");
    await points();
    await page.keyboard.press("ArrowDown");
    await points();
    await page.keyboard.press("Escape");
    await expect(list).toBeHidden();
    await expect(words(page)).not.toHaveAttribute("aria-controls");
    expect(await said(words(page))).toEqual({ describedby: "own words-message", invalid: "true" });
  });

  test(`the label of the Field names the editor, and a press on it brings the focus into it, in ${mode}`, async ({ page }) => {
    await draw(page, mode, { hint: "Say what changes." });
    await tool(page, "Away").focus();
    await page.locator("label", { hasText: "Words" }).click();
    await expect(words(page)).toBeFocused();
    await expect(words(page)).toHaveAttribute("id", "words");
    await expect(page.locator("#words")).toHaveCount(1);
  });

  test(`an editor outside a Field says nothing of a message, in ${mode}`, async ({ page }) => {
    await draw(page, mode, { error: "Write something.", invalid: true });
    if (mode === "Markdown") await page.getByRole("button", { name: "Markdown (MD)" }).last().click();
    await expect(words(page, "Alone")).toBeVisible();
    expect(await said(words(page, "Alone"))).toEqual({ describedby: null, invalid: null });
  });

  test(`Chromium's accessibility tree says the name and each message once, in ${mode}`, async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "Only Chromium tells its tree.");
    await draw(page, mode, { error: "Write something.", invalid: true, own: "own" });
    const session = await page.context().newCDPSession(page);
    const { nodes } = (await session.send("Accessibility.getFullAXTree")) as { nodes: { ignored: boolean; role?: { value: string }; name?: { value: string }; description?: { value: string }; properties?: { name: string; value: { value: unknown } }[] }[] };
    const boxes = nodes.filter((node) => !node.ignored && node.role?.value === "textbox" && node.name?.value === "Words");
    expect(boxes).toHaveLength(1);
    expect(boxes[0]!.description?.value).toBe("Kept for a year. Write something.");
    expect(boxes[0]!.properties?.find((one) => one.name === "invalid")?.value.value).toBe("true");
  });
}

test("changing the mode loses none of what the box says", async ({ page }) => {
  await draw(page, "Rich", { error: "Write something.", invalid: true, own: "own" });
  const has = { describedby: "own words-message", invalid: "true" };
  for (const box of ["textarea#words", ".ProseMirror#words", "textarea#words"]) {
    await tool(page, "Markdown (MD)").click();
    await expect(page.locator(box)).toBeVisible();
    expect(await said(page.locator(box)), box).toEqual(has);
  }
});

/** The edge and the ring of what is drawn. */
const look = (box: Locator) =>
  box.evaluate((el) => {
    const s = getComputedStyle(el);
    return { edge: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`, ring: s.outlineStyle === "none" ? "none" : `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor}, ${s.outlineOffset} away` };
  });
const frame = (page: Page) => page.locator("[data-8gn1-markdown-editor] > div:first-child").first();

for (const mode of MODES) {
  for (const scheme of ["light", "dark"]) {
    test(`an invalid editor has the edge and the ring of an invalid Textarea, in ${mode}, ${scheme} scheme`, async ({ page }) => {
      await draw(page, mode, { error: "Write something.", invalid: true }, scheme === "dark");
      const textarea = page.getByRole("textbox", { name: "Wrong" });
      const rest = await look(textarea);
      expect((await look(frame(page))).edge).toBe(rest.edge);
      await textarea.focus();
      const focused = await look(textarea);
      expect(focused.ring).not.toBe("none");
      await words(page).focus();
      await expect.poll(() => look(frame(page))).toEqual(focused);
      // Made valid under the focus, it has the usual edge and ring again.
      await say(page, { invalid: false });
      await expect.poll(async () => (await look(frame(page))).edge).not.toBe(focused.edge);
      expect((await look(frame(page))).ring).not.toBe(focused.ring);
      // The word "true", as a form library writes it, counts too.
      await say(page, { invalid: "true" });
      await expect.poll(() => look(frame(page))).toEqual(focused);
    });
  }

  test(`where the system forces its colours, an invalid editor is told from a valid one, in ${mode}`, async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "Safari has no forced colours.");
    await page.emulateMedia({ forcedColors: "active" });
    await draw(page, mode, { error: "Write something.", invalid: true });
    const other = page.locator("[data-8gn1-markdown-editor] > div:first-child").last();
    if (mode === "Markdown") await page.getByRole("button", { name: "Markdown (MD)" }).last().click();
    expect((await look(frame(page))).edge).toContain("2px solid");
    expect(await toldApart(frame(page), other)).toBe(true);
    await say(page, { invalid: false });
    await expect.poll(async () => (await look(frame(page))).edge).toContain("1px solid");
  });
}
