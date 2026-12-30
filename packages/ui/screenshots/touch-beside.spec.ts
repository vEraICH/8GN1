import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";

// On a phone a small control is pressed over 44 by 44 pixels, which in a row lies over the control before it. A tap on
// a control must be that control's (#484). Real taps, and not boxes at rest: a button that is pressed is scaled, and
// that changes what lies on top while the finger is on it.
const drawn = `/@fs${join(import.meta.dirname, "touch-beside.page.tsx")}`;
test.skip(({ viewport }) => viewport!.width >= 640, "A touch area is a phone's.");
test.use({ hasTouch: true });

async function open(page: Page, what: "draw" | "drawMore" | "drawDialog", first: string) {
  await page.goto("/");
  await page.evaluate(async ([from, name]) => ((await import(from!)) as typeof import("./touch-beside.page"))[name as "draw"](), [drawn, what]);
  await expect(page.getByRole("button", { name: first, exact: true })).toBeVisible();
  // What a press reaches: the control, or the cover over it. Nothing is followed or sent.
  await page.evaluate(() => {
    addEventListener("click", (event) => {
      const at = event.target as Element;
      const it = at.closest("[role=img], button, a, input");
      document.body.dataset.got = it ? (it.getAttribute("aria-label") ?? it.textContent!) : "nothing";
      event.preventDefault();
    }, true);
  });
}
test.beforeEach(({ page }) => open(page, "draw", "one"));

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

/** What a press at a point of the thing's box reaches. A point under 0 lies above or left of the box. */
async function press(page: Page, name: string | ReturnType<typeof button>, across: (width: number) => number, down: (height: number) => number, by: "finger" | "mouse" = "finger") {
  const box = (await (typeof name === "string" ? button(page, name) : name).boundingBox())!;
  await page.evaluate(() => (document.body.dataset.got = "nothing"));
  const [x, y] = [box.x + across(box.width), box.y + down(box.height)];
  if (by === "finger") await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await page.waitForTimeout(50);
  return page.evaluate(() => document.body.dataset.got);
}

const middle = (size: number) => size / 2;
const start = () => 1.5;
const end = (size: number) => size - 1.5;
/** The middle and the four sides, just inside the drawn control. */
const WITHIN = [[middle, middle], [start, middle], [end, middle], [middle, start], [middle, end]] as const;

async function own(page: Page, names: string[], by: "finger" | "mouse" = "finger") {
  for (const name of names) {
    for (const [across, down] of WITHIN) expect(await press(page, name, across, down, by), name).toBe(name);
  }
}

/** Above the control, where nothing is drawn: still its area. At its left, where no later area reaches: between two areas
    the later one wins, as before. With the mouse: Chromium, like Safari, moves a finger's tap from a card to a button close
    by, and then it would not show that an area has sunk under the card. */
async function around(page: Page, names: string[]) {
  for (const name of names) expect(await press(page, name, start, () => -6, "mouse"), `above ${name}`).toBe(name);
}

test("in a row of small icon buttons, each tap is the button's it is on", async ({ page }) => {
  await own(page, ["one", "two", "three"]);
  await around(page, ["one", "two", "three"]);
});

test("so it is in a row of buttons with words", async ({ page }) => {
  await own(page, ["Undo", "Dismiss"]);
  await around(page, ["Undo", "Dismiss"]);
});

test("a switched-off button takes the press on itself", async ({ page, browserName }) => {
  // WebKit moves a finger's tap on a switched-off button to an enabled one beside it, also on a page with nothing but
  // two buttons. A mouse is not moved, and says what lies on top.
  const by = browserName === "webkit" ? "mouse" : "finger";
  for (const [across, down] of WITHIN) expect(await press(page, "off", across, down, by)).toBe("nothing");
  await own(page, ["before", "after"], by);
});

test("in a part that is neither a row nor a block the areas are kept too", async ({ page }) => {
  await own(page, ["span one", "span two"]);
  await around(page, ["span one", "span two"]);
});

test("a row straight in a Density keeps its areas over the card", async ({ page }) => {
  // No box of its own could keep them, so they are as they were: over the card, and the later one over the earlier.
  expect(await press(page, "dense one", () => -6, middle, "mouse"), "left of the first").toBe("dense one");
  await around(page, ["dense two"]);
});

test("a link and a field beside a button are theirs, and so are two with a divider between", async ({ page }) => {
  // The two buttons have a divider between them: they need not be next to each other to be of one row.
  await own(page, ["keep", "drop"]);
  for (const it of [page.getByRole("link", { name: "the plan" }), page.getByRole("textbox", { name: "a note" })]) {
    const name = (await it.getAttribute("aria-label")) ?? (await it.textContent())!;
    expect(await press(page, it, start, middle), name).toBe(name);
  }
});

test("a cover over a row wins, over it and inside it", async ({ page, browserName }) => {
  // WebKit moves a finger's tap from a thing that takes no press to a button under it, also without the rule for areas.
  const by = browserName === "webkit" ? "mouse" : "finger";
  for (const name of ["Cancel", "Save", "Close", "Send"]) expect(await press(page, name, middle, middle, by), name).toBe("the cover");
});

test("a second button that comes later is kept apart too", async ({ page }) => {
  await button(page, "first").evaluate((el) => {
    const second = el.cloneNode(true) as HTMLElement;
    second.setAttribute("aria-label", "second");
    el.after(second);
  });
  await own(page, ["first", "second"]);
  await around(page, ["first", "second"]);
});

test("from right to left each tap is the button's it is on", async ({ page }) => {
  await page.evaluate(() => (document.documentElement.dir = "rtl"));
  await own(page, ["one", "two", "three"]);
});

test("a control that stands alone, and two in a part without a box, keep their areas over the card", async ({ page }) => {
  await open(page, "drawMore", "alone");
  await around(page, ["alone", "styled one", "styled two", "class one", "class two"]);
});

test("two buttons straight in a form around a DialogBody keep their areas over the dialog", async ({ page }) => {
  await open(page, "drawDialog", "Add");
  for (const name of ["Add", "Clear"]) expect(await press(page, name, middle, () => -6, "mouse"), `above ${name}`).toBe(name);
});

test("a switched-off button in a part that lets presses through lets them through too", async ({ page }) => {
  await open(page, "drawMore", "alone");
  const under = (name: string) => button(page, name).evaluate((el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(left + width / 2, top + height / 2));
  });
  expect([await under("unseen"), await under("unseen off")]).toEqual([false, false]);
});

const look = (page: Page, name: string) => button(page, name).evaluate((el) => {
  const { backgroundColor, scale } = getComputedStyle(el);
  return `${backgroundColor} ${scale}`;
});

test("a switched-off button does not give way to a tap", async ({ page, browserName }) => {
  await open(page, "drawMore", "alone");
  const rest = await look(page, "Later");
  // Chromium holds the pressed state for a moment after a tap, so the button is watched on every frame.
  const seen = button(page, "Later").evaluate(async (el) => {
    const looks = new Set<string>();
    let pressed = false;
    for (const start = performance.now(); performance.now() - start < 500; await new Promise(requestAnimationFrame)) {
      const { backgroundColor, scale } = getComputedStyle(el);
      looks.add(`${backgroundColor} ${scale}`);
      pressed ||= el.matches(":active");
    }
    return { looks: [...looks], pressed };
  });
  await press(page, "Later", middle, middle);
  expect((await seen).looks).toEqual([rest]);
  if (browserName === "chromium") expect((await seen).pressed, "the tap has reached it").toBe(true);
});

test("only the parent of two controls is kept to itself, and nothing further out", async ({ page }) => {
  const kept = (name: string) => button(page, name).evaluate((el) => {
    const [parent, card] = [el.parentElement!, el.parentElement!.parentElement!];
    return [getComputedStyle(parent).isolation, getComputedStyle(card).isolation];
  });
  expect(await kept("one"), "three in a row, on a card").toEqual(["isolate", "auto"]);
  expect(await kept("first"), "one alone, on a card").toEqual(["auto", "auto"]);
});

test.describe("with a mouse in a narrow window", () => {
  test.use({ hasTouch: false });
  test("a switched-off button does not light up", async ({ page }) => {
    await open(page, "drawMore", "alone");
    const rest = await look(page, "Later");
    await button(page, "Later").hover({ force: true });
    await page.mouse.down();
    await page.waitForTimeout(150);
    expect(await look(page, "Later")).toBe(rest);
  });
});
