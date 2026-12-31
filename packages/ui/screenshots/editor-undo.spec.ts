import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import type { Case, Owner } from "./editor-tools.page";

// Undo in the Markdown editor stays in one text. A screen shows one record and then another in the same editor, by a
// new `value`: Undo must not bring back the first, or the owner gets it for the second and may save it.
const drawn = `/@fs${join(import.meta.dirname, "editor-tools.page.tsx")}`;

test.beforeEach(({}, info) => test.skip(info.project.name === "phone", "Keys and a mouse."));

const box = (page: Page) => page.locator("textarea");
const rich = (page: Page) => page.locator(".ProseMirror");
const tool = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const holds = (page: Page) => page.evaluate(() => (window as unknown as { owner: Owner }).owner.holds());
const put = (page: Page, text: string) => page.evaluate((text) => (window as unknown as { owner: Owner }).owner.put(text), text);
const UNDO = "ControlOrMeta+z";
const REDO = "ControlOrMeta+Shift+z";

async function draw(page: Page, it: Case, mode: "Rich" | "Markdown") {
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./editor-tools.page")).draw(one), [drawn, it] as const);
  await expect(tool(page, "Bold").first()).toBeEnabled();
  if (mode === "Markdown") await tool(page, "Markdown (MD)").first().click();
}
const text = (page: Page, mode: "Rich" | "Markdown") => (mode === "Rich" ? rich(page) : box(page)).first();
const shows = (page: Page, mode: "Rich" | "Markdown", words: string) =>
  mode === "Rich" ? expect(rich(page).first()).toHaveText(words) : expect(box(page).first()).toHaveValue(words);
/** Types at the end of the first line of the first editor. */
async function type(page: Page, mode: "Rich" | "Markdown", words: string) {
  await text(page, mode).click();
  await page.keyboard.press("End");
  await page.keyboard.type(words);
}
/** Undo or Redo as the browser's menu, a shake or a gesture asks for it. Chromium lets a test give its own command.
 *  Elsewhere the rich text gets the event that comes first, which the editor answers, and the rest the command. */
async function menu(page: Page, redo: boolean) {
  if (page.context().browser()!.browserType().name() === "chromium") {
    const keyboard = await page.context().newCDPSession(page);
    await keyboard.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "F13", code: "F13", commands: [redo ? "Redo" : "Undo"] });
    await keyboard.detach();
    return;
  }
  await page.evaluate((redo) => {
    const at = document.activeElement!;
    if (at.closest("[contenteditable=true]")) at.dispatchEvent(new InputEvent("beforeinput", { inputType: redo ? "historyRedo" : "historyUndo", bubbles: true, cancelable: true }));
    else document.execCommand(redo ? "redo" : "undo");
  }, redo);
}
const WAYS = { keys: (page: Page, redo: boolean) => page.keyboard.press(redo ? REDO : UNDO), menu };

for (const mode of ["Rich", "Markdown"] as const) {
  for (const [way, ask] of Object.entries(WAYS)) {
    test(`editor undo: in ${mode}, Undo by ${way} does not bring the record before into this one`, async ({ page }) => {
      await draw(page, { value: "alpha" }, mode);
      await type(page, mode, " one");
      await put(page, "bravo");
      await shows(page, mode, "bravo");
      await text(page, mode).click();
      for (let i = 0; i < 4; i++) await ask(page, false);
      await shows(page, mode, "bravo");
      expect(await holds(page)).toBe("bravo");
      // What is done now is undone as before.
      await type(page, mode, " two");
      await ask(page, false);
      await ask(page, false);
      await ask(page, false);
      await ask(page, false);
      await shows(page, mode, "bravo");
      await expect.poll(() => holds(page)).toBe("bravo");
    });

    test(`editor undo: in ${mode}, Redo by ${way} does not bring the record before into this one`, async ({ page }) => {
      await draw(page, { value: "alpha" }, mode);
      await type(page, mode, " one");
      await ask(page, false);
      await put(page, "bravo");
      await shows(page, mode, "bravo");
      await text(page, mode).click();
      for (let i = 0; i < 4; i++) await ask(page, true);
      await shows(page, mode, "bravo");
      expect(await holds(page)).toBe("bravo");
    });
  }

  test(`editor undo: in ${mode}, an owner that gives A, B and A again gets no text of B or of the first A`, async ({ page }) => {
    await draw(page, { value: "alpha" }, mode);
    await type(page, mode, " one");
    await put(page, "bravo");
    await shows(page, mode, "bravo");
    await type(page, mode, " two");
    await put(page, "alpha");
    await shows(page, mode, "alpha");
    await text(page, mode).click();
    for (let i = 0; i < 4; i++) await page.keyboard.press(UNDO);
    await shows(page, mode, "alpha");
    expect(await holds(page)).toBe("alpha");
  });

  test(`editor undo: in ${mode}, a text of the editor's own that the owner gives again later is from outside`, async ({ page }) => {
    await draw(page, { value: "alpha" }, mode);
    await type(page, mode, " one");
    await put(page, "bravo");
    await shows(page, mode, "bravo");
    await put(page, "alpha one");
    await shows(page, mode, "alpha one");
    await text(page, mode).click();
    for (let i = 0; i < 4; i++) await page.keyboard.press(UNDO);
    await shows(page, mode, "alpha one");
    expect(await holds(page)).toBe("alpha one");
  });

  // In the Markdown mode an owner that answers late loses letters, as with any text box of React's (#523).
  for (const late of mode === "Rich" ? [undefined, 100] : [undefined]) {
    test(`editor undo: in ${mode}, Undo takes back the typing with an owner that answers ${late ? "late" : "at once"}`, async ({ page }) => {
      await draw(page, { value: "alpha", late }, mode);
      await type(page, mode, " one");
      await expect.poll(() => holds(page)).toBe("alpha one");
      for (let i = 0; i < 4 && (await holds(page)) !== "alpha"; i++) {
        await page.keyboard.press(UNDO);
        await page.waitForTimeout((late ?? 0) * 2);
      }
      await shows(page, mode, "alpha");
      expect(await holds(page)).toBe("alpha");
    });
  }

  // A tool is written as typing is, and Chromium keeps such a step when a text is set from outside.
  for (const undone of [0, 1]) {
    test(`editor undo: in ${mode}, a tool of the record before, ${undone ? "undone" : "not undone"} there, gives this one nothing`, async ({ page }) => {
      await draw(page, { value: "alpha" }, mode);
      await type(page, mode, " one");
      await page.keyboard.press("ControlOrMeta+a");
      await tool(page, "Bold").click();
      for (let i = 0; i < undone; i++) await page.keyboard.press(UNDO);
      await tool(page, "Bold").focus(); // the focus is not in the text when the other record comes
      await put(page, "bravo");
      await shows(page, mode, "bravo");
      await text(page, mode).click();
      for (const key of [REDO, REDO, UNDO, UNDO, UNDO, UNDO, REDO, REDO]) {
        await page.keyboard.press(key);
        await shows(page, mode, "bravo");
        expect(await holds(page)).toBe("bravo");
      }
      // And what is done now is undone, and done again.
      await type(page, mode, "x");
      await expect.poll(() => holds(page)).toBe("bravox");
      await page.keyboard.press(UNDO);
      await expect.poll(() => holds(page)).toBe("bravo");
      await page.keyboard.press(REDO);
      await expect.poll(() => holds(page)).toBe("bravox");
    });
  }

  test(`editor undo: in ${mode}, a new text that comes while the focus is in the text takes what is typed next`, async ({ page }) => {
    await draw(page, { value: "alpha" }, mode);
    await type(page, mode, " one");
    await put(page, "bravo");
    await shows(page, mode, "bravo");
    await page.keyboard.type(" two");
    await expect.poll(() => holds(page)).toBe("bravo two");
    await expect(text(page, mode)).toBeFocused();
    for (let i = 0; i < 4; i++) await page.keyboard.press(UNDO);
    await expect.poll(() => holds(page)).toBe("bravo");
  });

  test(`editor undo: in ${mode}, a new text that comes while the menu "Insert" is open is the one the tool writes in`, async ({ page }) => {
    await draw(page, { value: "alpha" }, mode);
    await type(page, mode, " one");
    await tool(page, "Insert").click();
    await expect(page.getByRole("menu")).toBeVisible();
    await put(page, "bravo");
    await page.getByRole("menuitem", { name: "Quote" }).click();
    await expect.poll(() => holds(page)).toBe("> bravo");
    for (let i = 0; i < 4; i++) await page.keyboard.press(UNDO);
    await expect.poll(() => holds(page)).toBe("bravo");
  });

  test(`editor undo: in ${mode}, a new text that comes while an input method holds a word can not be undone past`, async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "Only Chromium lets a test play the input method.");
    await draw(page, { value: "alpha" }, mode);
    await type(page, mode, " ");
    const keyboard = await page.context().newCDPSession(page);
    await keyboard.send("Input.imeSetComposition", { text: "held", selectionStart: 4, selectionEnd: 4 });
    await expect.poll(() => holds(page)).toBe("alpha held");
    await put(page, "bravo");
    await shows(page, mode, "bravo");
    for (let i = 0; i < 4; i++) await page.keyboard.press(UNDO);
    await shows(page, mode, "bravo");
    expect(await holds(page)).toBe("bravo");
  });

  test(`editor undo: from ${mode}, to the other mode and back, with a new text in between, Undo stays in it`, async ({ page }) => {
    const other = mode === "Rich" ? "Markdown" : "Rich";
    await draw(page, { value: "alpha" }, mode);
    await type(page, mode, " one");
    await tool(page, "Markdown (MD)").click();
    await shows(page, other, "alpha one");
    await put(page, "bravo");
    await tool(page, "Markdown (MD)").click(); // at once after the new text
    await shows(page, mode, "bravo");
    await text(page, mode).click();
    for (let i = 0; i < 4; i++) await page.keyboard.press(UNDO);
    await shows(page, mode, "bravo");
    expect(await holds(page)).toBe("bravo");
  });

  test(`editor undo: in ${mode}, two editors on a page each undo their own`, async ({ page }) => {
    await draw(page, { value: "alpha", second: "xray" }, mode);
    await type(page, mode, " one");
    const other = page.getByRole("textbox", { name: "More words" });
    await other.click();
    await page.keyboard.press("End");
    await page.keyboard.type(" two");
    await put(page, "bravo"); // only the first gets another record
    await page.keyboard.press(UNDO);
    await expect(other).toHaveText("xray");
    await shows(page, mode, "bravo");
  });
}

// The box is there under the preview, out of sight. In WebKit an Undo there wrote in it, and the next letter gave it away.
for (const redo of [false, true]) {
  test(`editor undo: in Markdown, ${redo ? "Redo" : "Undo"} pressed while the preview is shown gives this record nothing of the one before`, async ({ page }) => {
    await draw(page, { value: "alpha" }, "Markdown");
    await type(page, "Markdown", " one");
    await page.keyboard.press("ControlOrMeta+a");
    await tool(page, "Bold").click();
    if (redo) await page.keyboard.press(UNDO);
    await put(page, "bra\r\nvo"); // the box holds other line breaks than its owner
    await shows(page, "Markdown", "bra\nvo");
    await tool(page, "Preview").click();
    for (let i = 0; i < 3; i++) await page.keyboard.press(redo ? REDO : UNDO);
    await tool(page, "Preview").click();
    await box(page).focus();
    await page.keyboard.press("ControlOrMeta+End");
    await page.keyboard.type("x");
    await shows(page, "Markdown", "bra\nvox");
    expect(await holds(page)).toBe("bra\nvox");
  });
}

const preview = (page: Page) => tool(page, "Preview").click();

/** "alpha", then " one" written, then all of it made bold: two steps of Undo, and `**alpha one**`. */
async function twoSteps(page: Page) {
  await draw(page, { value: "alpha" }, "Markdown");
  await box(page).click();
  await page.keyboard.press("End");
  await page.keyboard.insertText(" one"); // one step, however the browser cuts typed letters into steps
  await page.keyboard.press("ControlOrMeta+a");
  await tool(page, "Bold").click();
  await shows(page, "Markdown", "**alpha one**");
}
/** Undo and Redo go on as if nothing had happened in between. */
async function goesOn(page: Page) {
  await shows(page, "Markdown", "**alpha one**");
  await box(page).focus();
  await page.keyboard.press(UNDO);
  await shows(page, "Markdown", "alpha one");
  await page.keyboard.press(UNDO);
  await shows(page, "Markdown", "alpha");
  await page.keyboard.press(REDO);
  await shows(page, "Markdown", "alpha one");
  await page.keyboard.press(REDO);
  await shows(page, "Markdown", "**alpha one**");
  expect(await holds(page)).toBe("**alpha one**");
}
/** What is pressed under the preview: the text the owner holds, and the one the preview shows, stay. */
async function unseen(page: Page, ask: (page: Page, redo: boolean) => Promise<void>, redo = false) {
  const given = () => page.evaluate(() => (window as unknown as { owner: Owner }).owner.given.length);
  const before = await given();
  for (let i = 0; i < 3; i++) await ask(page, redo);
  expect(await holds(page)).toBe("**alpha one**");
  expect(await given()).toBe(before);
  await expect(page.getByRole("group", { name: "Preview" })).toHaveText("alpha one");
}

test("editor undo: in Markdown, to look at the preview and back ends no Undo", async ({ page }) => {
  await twoSteps(page);
  await preview(page);
  await expect(box(page)).toBeHidden();
  await preview(page);
  await goesOn(page);
});

// Where the focus is under the preview: on the button "Preview", or nowhere, as after a press on the drawn text.
for (const where of ["on Preview", "nowhere"]) {
  for (const [way, ask] of Object.entries(WAYS)) {
    test(`editor undo: in Markdown, Undo and Redo by ${way} change nothing under the preview, with the focus ${where}`, async ({ page }) => {
      await twoSteps(page);
      await preview(page);
      await expect(tool(page, "Preview")).toBeFocused();
      if (where === "nowhere") await page.evaluate(() => (document.activeElement as HTMLElement).blur());
      await unseen(page, ask);
      await unseen(page, ask, true);
      if (where === "on Preview") await expect(tool(page, "Preview")).toBeFocused();
      await preview(page);
      await goesOn(page);
    });
  }
}

test("editor undo: in Markdown, Redo under the preview does not do again what was undone before it", async ({ page }) => {
  await twoSteps(page);
  await page.keyboard.press(UNDO);
  await shows(page, "Markdown", "alpha one");
  await preview(page);
  await page.keyboard.press(REDO);
  await page.keyboard.press("Control+y");
  await menu(page, true);
  expect(await holds(page)).toBe("alpha one");
  await preview(page);
  await box(page).focus();
  await page.keyboard.press(REDO);
  await shows(page, "Markdown", "**alpha one**");
});

test("editor undo: in Markdown, a field of the app's own keeps its Undo while the preview is shown", async ({ page }) => {
  await twoSteps(page);
  await page.evaluate(() => {
    const own = document.createElement("input");
    own.setAttribute("aria-label", "Own");
    document.body.prepend(own);
  });
  await preview(page);
  const own = page.getByRole("textbox", { name: "Own" });
  await own.pressSequentially("xy");
  await page.keyboard.press(UNDO);
  await expect(own).toHaveValue("");
  await page.keyboard.press(REDO);
  await expect(own).toHaveValue("xy");
  expect(await holds(page)).toBe("**alpha one**");
  // Also when its own Undo has no more: the editor's text stays.
  for (let i = 0; i < 3; i++) await page.keyboard.press(UNDO);
  await expect(own).toHaveValue("");
  await expect(own).toBeFocused();
  expect(await holds(page)).toBe("**alpha one**");
  await expect(page.getByRole("group", { name: "Preview" })).toHaveText("alpha one");
  await preview(page);
  await goesOn(page);
});

// An e-mail field and one for a number do not say where their cursor is. One in a component of its own is behind it.
for (const kind of ["email", "number", "text, in a component"] as const) {
  test(`editor undo: in Markdown, a field of the app's own (${kind}) keeps its cursor while the preview is shown`, async ({ page }) => {
    await twoSteps(page);
    await page.evaluate((kind) => {
      const own = document.createElement("input");
      const around = document.body.insertBefore(document.createElement("div"), document.body.firstChild);
      (kind === "text, in a component" ? around.attachShadow({ mode: "open" }) : around).append(own);
      own.type = kind.split(",")[0]!;
      own.value = "1234"; // nothing here that Undo could take back
      own.setAttribute("aria-label", "Own");
    }, kind);
    await preview(page);
    const own = page.getByLabel("Own", { exact: true });
    await own.focus();
    await page.keyboard.press("End");
    await page.keyboard.press("ArrowLeft");
    for (let i = 0; i < 2; i++) await page.keyboard.press(UNDO);
    await expect(own).toBeFocused();
    await page.keyboard.type("5");
    await expect(own).toHaveValue("12354");
    expect(await holds(page)).toBe("**alpha one**");
  });
}

test("editor undo: in Markdown, a rich text field of the app's own keeps its cursor while the preview is shown", async ({ page }) => {
  await twoSteps(page);
  await page.evaluate(() => {
    const own = document.createElement("div");
    own.contentEditable = "true";
    own.setAttribute("aria-label", "Own");
    own.textContent = "abcdef"; // nothing here that Undo could take back
    document.body.prepend(own);
  });
  await preview(page);
  const own = page.getByLabel("Own", { exact: true });
  await own.click();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Shift+ArrowLeft"); // "e" is chosen
  for (let i = 0; i < 2; i++) await page.keyboard.press(UNDO);
  await expect(own).toBeFocused();
  await page.keyboard.insertText("Z");
  await expect(own).toHaveText("abcdZf");
});

test("editor undo: in Markdown, the words chosen in the text stay chosen after Undo under the preview", async ({ page }) => {
  await twoSteps(page);
  await box(page).evaluate((it: HTMLTextAreaElement) => it.setSelectionRange(8, 11)); // "one"
  await preview(page);
  await unseen(page, menu);
  await preview(page);
  await box(page).focus();
  await page.keyboard.insertText("two");
  await shows(page, "Markdown", "**alpha two**");
});

test("editor undo: in Markdown, a page that saves by itself never meets a text that was undone unseen", async ({ page }) => {
  await twoSteps(page);
  await preview(page);
  await page.evaluate(() => {
    const heard: string[] = ((window as unknown as { heard: string[] }).heard = []);
    for (const down of [true, false]) document.addEventListener("input", (event) => void heard.push((event.target as HTMLTextAreaElement).value), down);
  });
  await unseen(page, menu);
  // And by a button of the app's own: Chromium takes no command within a command.
  await page.evaluate(() => {
    const own = document.createElement("button");
    own.textContent = "Take back";
    own.onclick = () => ["undo", "undo", "redo"].forEach((command) => document.execCommand(command));
    document.body.prepend(own);
  });
  await page.getByRole("button", { name: "Take back" }).click();
  expect(await holds(page)).toBe("**alpha one**");
  expect((await page.evaluate(() => (window as unknown as { heard: string[] }).heard)).filter((text) => text !== "**alpha one**")).toEqual([]);
  await preview(page);
  await goesOn(page);
});

test("editor undo: in Markdown, a new text that comes while the preview is shown stays under Undo", async ({ page }) => {
  await twoSteps(page);
  await preview(page);
  await put(page, "bravo");
  await expect(page.getByRole("group", { name: "Preview" })).toHaveText("bravo");
  for (let i = 0; i < 3; i++) await menu(page, false);
  for (let i = 0; i < 3; i++) await page.keyboard.press(UNDO);
  expect(await holds(page)).toBe("bravo");
  await preview(page);
  await shows(page, "Markdown", "bravo");
  await box(page).focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press(UNDO);
  await shows(page, "Markdown", "bravo");
  expect(await holds(page)).toBe("bravo");
});

test("editor undo: in Markdown, the box takes no room under the preview, also one that a person dragged taller", async ({ page }) => {
  await draw(page, { value: "alpha" }, "Markdown");
  await box(page).evaluate((it) => (it.style.height = "300px"));
  await page.addStyleTag({ content: "textarea { margin-bottom: 20px }" }); // as a client's own page may say
  await preview(page);
  await expect(box(page)).toBeHidden();
  expect(await box(page).evaluate((it) => it.getBoundingClientRect().height)).toBe(0);
  expect(await box(page).evaluate((it) => it.nextElementSibling!.getBoundingClientRect().top - it.getBoundingClientRect().top)).toBe(0);
  await preview(page);
  expect(await box(page).evaluate((it) => it.getBoundingClientRect().height)).toBe(300);
});

test("editor undo: in Markdown, Undo goes back to a text with the line breaks of Windows", async ({ page }) => {
  await draw(page, { value: "a\r\nb" }, "Markdown");
  await box(page).click();
  await page.keyboard.press("ControlOrMeta+End");
  await page.keyboard.type("c");
  await page.keyboard.press(UNDO);
  await shows(page, "Markdown", "a\nb");
});

// An owner that changes the text on the way. In the Markdown mode a text set in the box starts the box's Undo again.
for (const late of [undefined, 100]) {
  test(`editor undo: in Rich, Undo works as before with an owner that cuts spaces${late ? " and answers late" : ""}`, async ({ page }) => {
    await draw(page, { value: "alpha", changes: "trims", late }, "Rich");
    await type(page, "Rich", " one two");
    await expect.poll(() => holds(page)).toBe("alpha one two");
    await page.waitForTimeout(600); // what comes now is a step of Undo of its own
    await page.keyboard.press("ControlOrMeta+Backspace"); // takes "two": the owner cuts the space that is left
    await expect.poll(() => holds(page)).toBe("alpha one");
    await page.waitForTimeout((late ?? 0) * 2);
    await page.keyboard.press(UNDO);
    await expect.poll(() => holds(page)).toBe("alpha one two");
    await shows(page, "Rich", "alpha one two");
    for (let i = 0; i < 4 && (await holds(page)) !== "alpha"; i++) await page.keyboard.press(UNDO);
    await expect.poll(() => holds(page)).toBe("alpha");
  });
}

test("editor undo: in Rich, a text that the owner changes in more than spaces is a new one", async ({ page }) => {
  await draw(page, { value: "alpha", changes: "shouts" }, "Rich");
  await type(page, "Rich", "x");
  await shows(page, "Rich", "ALPHAX");
  await page.keyboard.press(UNDO);
  await page.keyboard.type("y"); // the editor still takes what is typed, at the end
  await shows(page, "Rich", "ALPHAXY");
});
