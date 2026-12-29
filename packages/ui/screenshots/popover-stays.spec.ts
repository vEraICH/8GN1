import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import type { Case } from "./popover-stays.page";

// The browser gives the focus back while it is still closing a panel, and it refuses to show another one in that moment.
// What that focus opens must come all the same, and the page must stay. Only a real browser refuses.
const drawn = `/@fs${join(import.meta.dirname, "popover-stays.page.tsx")}`;

async function draw(page: Page, it: Case) {
  const faults: string[] = [];
  page.on("pageerror", (error) => faults.push(error.message));
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./popover-stays.page")).draw(one), [drawn, it] as const);
  // It is drawn a moment later, and a key that comes before it reaches nothing.
  await expect(page.locator("button, input").first()).toBeVisible();
  return faults;
}
const open = (page: Page) => page.getByRole("button", { name: "Open" });

/** What the focus on the button opens. A menu may close again by itself, because it has not got the focus: then its
 *  button says so. */
const then: Record<Case["kind"], (page: Page) => Promise<unknown>> = {
  tooltip: (page) => expect(page.getByRole("tooltip")).toBeVisible(),
  popover: async (page) => {
    await expect(page.getByRole("textbox", { name: "Name" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  },
  menu: async (page) => {
    await page.waitForTimeout(100);
    const said = await page.getByRole("button", { name: "Other" }).getAttribute("aria-expanded");
    await expect(page.getByRole("menu")).toHaveCount(said === "true" ? 1 : 0);
  },
  combobox: (page) => expect(page.getByRole("option", { name: "France" })).toBeVisible(),
  toast: (page) => expect(page.getByRole("region").getByText("Saved")).toBeVisible(),
};

for (const kind of Object.keys(then) as Case["kind"][]) {
  test(`popover stays: Escape, and the focus on the button opens a ${kind}`, async ({ page, browserName }) => {
    // Firefox does not count a focus it gives back as the keyboard's, so no tooltip opens there.
    test.skip(kind === "tooltip" && browserName === "firefox");
    const faults = await draw(page, { kind, strict: true });
    await open(page).click();
    await expect(page.getByRole("textbox", { name: "Words" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("textbox", { name: "Words" })).toHaveCount(0);
    await expect(open(page)).toHaveAttribute("aria-expanded", "false");
    await then[kind](page);
    expect(faults).toEqual([]);
  });
}

/** How a person brings each one, and what is there then. */
const plain: Record<Case["kind"], { bring: (page: Page) => Promise<unknown>; there: (page: Page) => Locator; control?: (page: Page) => Locator; focused?: (page: Page) => Locator }> = {
  tooltip: { bring: (page) => page.keyboard.press("Tab"), there: (page) => page.getByRole("tooltip") },
  popover: { bring: (page) => open(page).click(), there: (page) => page.getByRole("dialog"), control: open, focused: (page) => page.getByRole("textbox") },
  menu: { bring: (page) => open(page).click(), there: (page) => page.getByRole("menu"), control: open, focused: (page) => page.getByRole("menu") },
  combobox: { bring: (page) => page.getByRole("combobox").click(), there: (page) => page.getByRole("listbox"), control: (page) => page.getByRole("combobox") },
  toast: { bring: (page) => open(page).click(), there: (page) => page.getByRole("region").getByText("Saved") },
};

for (const [kind, it] of Object.entries(plain) as [Case["kind"], (typeof plain)["menu"]][]) {
  test(`popover stays: a ${kind} that the browser refuses once comes a moment later`, async ({ page }) => {
    const faults = await draw(page, { kind, strict: true, refused: 1 });
    await it.bring(page);
    await expect(it.there(page)).toBeVisible();
    if (it.focused) await expect(it.focused(page)).toBeFocused();
    if (kind === "toast") {
      // It is read aloud all the same, and it goes when its time is up.
      await expect(page.locator("[aria-live=polite]")).toContainText("Saved");
      await expect(it.there(page)).toHaveCount(0);
    }
    expect(faults).toEqual([]);
  });

  // A toast has no state to say otherwise: the next change in the page asks again.
  if (kind !== "toast")
    test(`popover stays: a ${kind} that the browser refuses twice is closed, and says so`, async ({ page }) => {
      const faults = await draw(page, { kind, refused: Infinity });
      await it.bring(page);
      await expect.poll(() => faults.length).toBeGreaterThan(0);
      await expect(it.there(page)).toHaveCount(0);
      if (it.control) await expect(it.control(page)).toHaveAttribute("aria-expanded", "false");
      await expect(page.locator("[aria-expanded=true]")).toHaveCount(0);
    });
}
