import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import type { Case, Owner } from "./editor-link.page";

// One Escape closes one thing (#527): the list of "/", the link panel, "Insert" and "More", each in both modes, on the
// page, in a `Dialog`, in a `Popover`, and in a `Popover` in a `Dialog`. Which layer hears a key first only a browser says.
const drawn = `/@fs${join(import.meta.dirname, "editor-link.page.tsx")}`;

const tool = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const rich = (page: Page) => page.locator(".ProseMirror");
const box = (page: Page) => page.locator("textarea");
const holds = (page: Page) => page.evaluate(() => (window as unknown as { owner: Owner }).owner.holds());
const asked = (page: Page) => page.evaluate(() => (window as unknown as { owner: Owner }).owner.asked);
const slash = (page: Page) => page.getByRole("listbox", { name: "Insert a block" });
const link = (page: Page) => page.getByRole("dialog", { name: "Link" });
const menu = (page: Page) => page.getByRole("menu");
const dialog = (page: Page) => page.getByRole("dialog", { name: "Edit", exact: true });
const note = (page: Page) => page.getByRole("dialog", { name: "Note" });

const PLACES = {
  "on the page": {},
  "in a dialog": { dialog: true },
  "in a popover": { popover: true },
  "in a popover in a dialog": { dialog: true, popover: true },
} satisfies Record<string, Partial<Case>>;
type Place = keyof typeof PLACES;
type Mode = "Rich" | "Markdown";

/** The layers around the editor, the outer one first. */
const around = (page: Page, place: Place) =>
  ({ "on the page": [], "in a dialog": [dialog(page)], "in a popover": [dialog(page)], "in a popover in a dialog": [dialog(page), note(page)] })[place];

const THINGS = {
  "the list of /": { there: slash, open: (page: Page) => page.keyboard.type("/") },
  "the link panel": { there: link, open: (page: Page) => page.keyboard.press("ControlOrMeta+k") },
  Insert: { there: menu, open: (page: Page) => tool(page, "Insert").click() },
  More: { there: menu, open: (page: Page) => tool(page, "More").click() },
};

/** The editor where it is asked for, with the cursor in its text. */
async function draw(page: Page, place: Place, mode: Mode, it: Partial<Case> = {}) {
  await page.goto("/");
  const one: Case = { value: "", ...PLACES[place], ...it };
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./editor-link.page")).draw(one), [drawn, one] as const);
  if (one.dialog || one.popover) await tool(page, "Open").click();
  if (one.dialog && one.popover) await tool(page, "Write").click();
  await expect(tool(page, "Bold")).toBeEnabled();
  if (mode === "Markdown") {
    await tool(page, "Markdown (MD)").click();
    await box(page).click();
  } else await rich(page).click();
}
const escape = (page: Page) => page.keyboard.press("Escape");

test.describe("editor escape", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name === "phone", "Keys and a mouse."));

  for (const place of Object.keys(PLACES) as Place[]) {
    for (const mode of ["Rich", "Markdown"] as const) {
      for (const [name, thing] of Object.entries(THINGS)) {
        if (name === "the link panel" && mode === "Markdown") continue; // there Ctrl+K writes the link, and no panel comes
        test(`editor escape: ${name} ${place}, in ${mode}, closes alone`, async ({ page }) => {
          await draw(page, place, mode, name === "More" ? { width: 260 } : {});
          await thing.open(page);
          await expect(thing.there(page)).toBeVisible();
          await escape(page);
          await expect(thing.there(page)).toBeHidden();
          await page.waitForTimeout(300); // a layer that closes as well is still seen for a moment
          const layers = around(page, place);
          for (const layer of layers) await expect(layer).toBeVisible();
          if (name === "More") return; // a tooltip of "More" may still be up, and takes the next press
          // Then the layers go, one press each, the inner one first.
          for (let i = layers.length - 1; i >= 0; i--) {
            await escape(page);
            await expect(layers[i]!).toBeHidden();
            for (const outer of layers.slice(0, i)) await expect(outer).toBeVisible();
          }
        });
      }
    }
  }

  for (const mode of ["Rich", "Markdown"] as const) {
    test(`editor escape: two quick presses close two things and no more, in ${mode}`, async ({ page }) => {
      await draw(page, "in a popover in a dialog", mode);
      await page.keyboard.type("/");
      await expect(slash(page)).toBeVisible();
      await escape(page);
      await escape(page);
      await expect(note(page)).toBeHidden();
      await page.waitForTimeout(300);
      await expect(dialog(page)).toBeVisible();
    });

    test(`editor escape: while a word is being composed it closes nothing, in ${mode}`, async ({ page }) => {
      await draw(page, "in a dialog", mode);
      await page.keyboard.type("/");
      await expect(slash(page)).toBeVisible();
      // As an input method sends it: Chromium and Firefox say "composing", Safari marks the key with 229.
      for (const how of [{ isComposing: true }, { keyCode: 229 }]) {
        await page.evaluate((how) => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true, ...how })), how);
      }
      await page.waitForTimeout(150);
      await expect(slash(page)).toBeVisible();
      await expect(dialog(page)).toBeVisible();
    });

    test(`editor escape: a dialog that asks before it closes is not asked while something in the editor closes, in ${mode}`, async ({ page }) => {
      await draw(page, "in a dialog", mode, { asks: true });
      await page.keyboard.type("/");
      await expect(slash(page)).toBeVisible();
      await escape(page);
      await expect(slash(page)).toBeHidden();
      expect(await asked(page)).toBe(0);
      await escape(page);
      await expect.poll(() => asked(page)).toBe(1);
      await expect(dialog(page)).toBeVisible();
    });

    test(`editor escape: after the list of / and after Insert the cursor is where it was, in ${mode}`, async ({ page }) => {
      await draw(page, "in a dialog", mode, { value: "one two" });
      // Arrows, and not the End key, which moves no cursor on a Mac.
      for (let i = 0; i < 10; i++) await page.keyboard.press("ArrowRight");
      for (let i = 0; i < 2; i++) await page.keyboard.press("ArrowLeft");
      await tool(page, "Insert").click();
      await expect(menu(page)).toBeVisible();
      await escape(page);
      await expect(menu(page)).toBeHidden();
      await page.keyboard.type("x");
      await expect.poll(() => holds(page)).toBe("one txwo");
      // A new line at the end, for the list. The engine hears of a moved cursor a moment after the key.
      for (let i = 0; i < 2; i++) await page.keyboard.press("ArrowRight");
      await page.waitForTimeout(100);
      await page.keyboard.press("Enter");
      await page.keyboard.type("/");
      await expect(slash(page)).toBeVisible();
      await escape(page);
      await expect(slash(page)).toBeHidden();
      await page.keyboard.type("y");
      await expect.poll(() => holds(page)).toMatch(/^one txwo\n+\/y$/);
    });
  }
});
