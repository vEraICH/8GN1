import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { expectFonts, expectReady } from "./ready";
import { blockSamples, openSample, pluginSamples, samples } from "./sample-list";

// Every stop of every sample, reached by key: the part has a ring, and no parent and no edge of the window cuts the
// box the ring needs. That box is the part and 4 pixels around it, or the part itself where the ring is inside it.
// It is measured, from the computed style and the boxes; no picture is taken. See docs/design/0.2.0-focus-ring.md.

/** What is wrong with the ring of the part that has the focus; null when all is well, or when there is no such part. */
function look() {
  const part = document.activeElement as HTMLElement | null;
  if (!part || part === document.body || !part.matches(":focus-visible")) return null;
  const drawn = (el: Element) => {
    const style = getComputedStyle(el);
    // `auto` is the browser's own ring, not ours. A date's input has one that nobody sees: its frame draws the ring.
    return style.outlineStyle !== "none" && style.outlineStyle !== "auto" && parseFloat(style.outlineWidth) > 0 && !/rgba\([^)]*, 0\)|transparent/.test(style.outlineColor);
  };
  // The ring is on the part, on the frame around it (a date, a Combobox), on the chip beside it, or on a child.
  let ringed: Element | null = drawn(part) ? part : null;
  for (let el = part.parentElement, up = 0; !ringed && el && up < 6; el = el.parentElement, up++) if (el.matches(":focus-within") && drawn(el)) ringed = el;
  ringed ??= [...(part.closest("[data-chip]")?.querySelectorAll("*") ?? [])].find(drawn) ?? null;
  const name = (el: Element) => {
    const words = (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 24);
    const marks = [...el.attributes].map((a) => a.name).filter((a) => a.startsWith("data-8gn1"));
    return `${el.tagName.toLowerCase()}${el.getAttribute("role") ? `[${el.getAttribute("role")}]` : ""}${marks[0] ? `[${marks[0]}]` : ""} "${words}"`;
  };
  if (!ringed) return `${name(part)}: no ring`;
  const style = getComputedStyle(ringed);
  // In the theme's colour for it, or in that of a part that is not valid.
  const probe = document.body.appendChild(document.createElement("i"));
  const ours = ["--ring", "--danger-text"].map((token) => {
    probe.style.color = `var(${token})`;
    return getComputedStyle(probe).color;
  });
  probe.remove();
  if (!ours.includes(style.outlineColor) || style.outlineWidth !== "2px") return `${name(part)}: its ring is ${style.outlineWidth} ${style.outlineColor}`;
  const room = Math.max(0, parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset));
  const own = ringed.getBoundingClientRect();
  const need = { left: own.left - room, top: own.top - room, right: own.right + room, bottom: own.bottom + room };
  const faults: string[] = [];
  const check = (by: string, box: { left: number; top: number; right: number; bottom: number }, x: boolean, y: boolean) => {
    const over = { left: x ? box.left - need.left : 0, right: x ? need.right - box.right : 0, top: y ? box.top - need.top : 0, bottom: y ? need.bottom - box.bottom : 0 };
    const sides = Object.entries(over).filter(([, px]) => px > 0.5).map(([side, px]) => `${side} ${Math.round(px * 10) / 10}`);
    if (sides.length) faults.push(`cut by ${by}: ${sides.join(", ")}`);
  };
  // A parent cuts what is inside it where its overflow is not visible. A box that is placed by itself is cut only by
  // the parents it is placed in. What is in the top layer is cut by nothing outside it.
  let placed = style.position;
  let top = ringed.matches(":popover-open, :modal");
  for (let el = ringed.parentElement; el && !top && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    const its = getComputedStyle(el);
    const holds = its.transform !== "none" || its.translate !== "none" || its.filter !== "none" || /paint|layout|strict|content/.test(its.contain);
    const inIt = placed === "fixed" ? holds : placed === "absolute" ? holds || its.position !== "static" : true;
    if (inIt) {
      placed = its.position;
      const paint = /paint|strict|content/.test(its.contain) || its.clipPath !== "none";
      const x = paint || its.overflowX !== "visible";
      const y = paint || its.overflowY !== "visible";
      if (x || y) {
        const r = el.getBoundingClientRect();
        const left = r.left + el.clientLeft;
        const up = r.top + el.clientTop;
        check(name(el), { left, top: up, right: left + el.clientWidth, bottom: up + el.clientHeight }, x, y);
      }
    }
    top = el.matches(":popover-open, :modal");
  }
  // The window: the page never scrolls sideways, and nothing is above its start.
  const root = document.documentElement;
  check("the window", { left: 0, top: -window.scrollY, right: root.clientWidth, bottom: root.scrollHeight - window.scrollY }, true, true);
  return faults.length ? `${name(part)}: ${faults.join("; ")}` : null;
}

/** Tab to every stop; in a group that the arrows walk (a menu, tabs, radios), along it too. */
async function walk(page: Page, tab: string) {
  const faults = new Set<string>();
  const seen = async () => {
    const fault = await page.evaluate(look);
    if (fault) faults.add(fault);
  };
  const mark = () =>
    page.evaluate(() => {
      const el = document.activeElement as (Element & { walked?: boolean }) | null;
      if (!el || el === document.body) return { again: true, group: "" };
      const again = Boolean(el.walked);
      el.walked = true;
      const group = el.closest('[role="menu"]') ? "menu" : el.matches('[role="tab"], [role="radio"], input[type="radio"]') ? "row" : "";
      return { again, group };
    });
  // What has the focus before the first key is measured and counted too: a window that opens gives it to a part, and
  // coming round to that part again, Safari's engine does not scroll the window's body back to it.
  await seen();
  await mark();
  for (let stop = 0, again = 0; stop < 40 && again < 2; stop++) {
    await page.keyboard.press(tab);
    const at = await mark();
    // Once round is enough. Twice, because a stop may be passed again on the way out of a part.
    if (at.again) {
      again++;
      continue;
    }
    await seen();
    if (!at.group) continue;
    for (let step = 0; step < 12; step++) {
      await page.keyboard.press(at.group === "menu" ? "ArrowDown" : "ArrowRight");
      if ((await mark()).again) break;
      await seen();
    }
  }
  return [...faults];
}

const all = [...samples, ...blockSamples, ...pluginSamples];
for (const found of all) {
  const { component, sample, kind } = found;
  const plugin = "plugin" in found ? (found.plugin as string) : "";
  const prefix = kind === "block" ? "block " : plugin ? `plugin ${plugin} ` : "";
  test(`focus ring, ${prefix}${component} / ${sample}: every stop has a ring that nothing cuts`, async ({ page, browserName }) => {
    await page.goto(`/?${plugin ? `plugin=${plugin}&component` : kind}=${component}&sample=${sample}&theme=light`);
    await expectReady(page);
    await expect(page.locator('[role="status"]', { hasText: "Loading" })).toHaveCount(0);
    await openSample(page);
    // What is still on its way would be measured where it is not. Not by asking for less movement: the theme then gives
    // every property a short transition, and the ring would be read before it has arrived.
    await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important }" });
    // Safari's engine reaches a link only with the Option key held.
    expect(await walk(page, browserName === "webkit" ? "Alt+Tab" : "Tab")).toEqual([]);
  });
}

// An entry of a menu and of a Combobox's list: the ring where the keyboard put the place, the fill alone for the pointer.
const drawn = `/@fs${join(import.meta.dirname, "focus-ring.page.tsx")}`;

async function draw(page: Page, what: "menu" | "list" | "edges" | "opens", forced: "active" | "none" = "none") {
  await page.emulateMedia({ forcedColors: forced, reducedMotion: what === "opens" ? "no-preference" : "reduce" });
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./focus-ring.page")).draw(one), [drawn, what] as const);
}
/** The entries that wear a ring one can see, as "words colour offset". `ring` and `red` are the theme's two colours. */
const rings = (page: Page) =>
  page.evaluate(() => {
    const colour = (name: string) => {
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.color = `var(${name})`;
      const got = getComputedStyle(probe).color;
      probe.remove();
      return got;
    };
    const names: Record<string, string> = { [colour("--ring")]: "ring", [colour("--danger-text")]: "red" };
    return [...document.querySelectorAll('[role^="menuitem"], [role="option"]')].flatMap((el) => {
      const style = getComputedStyle(el);
      const seen = style.outlineStyle !== "none" && style.outlineColor !== "rgba(0, 0, 0, 0)" && style.outlineColor !== "transparent";
      return seen ? [`${el.textContent!.replace("✓", "").trim()} ${names[style.outlineColor] ?? style.outlineColor} ${style.outlineOffset}`] : [];
    });
  });
const ringed = (page: Page, ...expected: string[]) => expect.poll(() => rings(page)).toEqual(expected);
const entry = (page: Page, words: string) => page.locator('[role^="menuitem"], [role="option"]', { hasText: words });
const over = async (page: Page, words: string) => {
  const box = (await entry(page, words).boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + box.height / 2);
  await page.mouse.move(box.x + 24, box.y + box.height / 2);
};

test("focus ring, a menu opened by mouse has no ring, and gets one where a key goes", async ({ page }) => {
  await draw(page, "menu");
  await page.getByRole("button", { name: "Actions" }).click();
  await over(page, "Copy");
  await expect(entry(page, "Copy")).toHaveAttribute("data-highlighted", "");
  await ringed(page);
  await page.keyboard.press("ArrowDown");
  // The switched-off entry is passed over. The pointer rests on "Copy", which has neither fill nor ring now.
  await ringed(page, "Name ring -2px");
  await expect(entry(page, "Copy")).not.toHaveAttribute("data-highlighted");
  await over(page, "Edit");
  await expect(entry(page, "Edit")).toHaveAttribute("data-highlighted", "");
  await ringed(page);
});

test("focus ring, a menu by keys: the first entry, Home, End, a letter, and a red entry in its own colour", async ({ page }) => {
  await draw(page, "menu");
  await page.getByRole("button", { name: "Actions" }).focus();
  await page.keyboard.press("Enter");
  await ringed(page, "Edit ring -2px");
  await page.keyboard.press("End");
  await ringed(page, "Remove red -2px");
  await page.keyboard.press("Home");
  await ringed(page, "Edit ring -2px");
  await page.keyboard.press("w");
  await ringed(page, "Wrap ring -2px");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Actions" }).click();
  await over(page, "Edit");
  await ringed(page);
});

test.describe("by finger", () => {
  test.use({ hasTouch: true });

  test("focus ring, a menu that wears the ring by key loses it at a tap", async ({ page }) => {
    await draw(page, "menu");
    await page.getByRole("button", { name: "Actions" }).focus();
    await page.keyboard.press("Enter");
    await ringed(page, "Edit ring -2px");
    // A switch: the menu stays open after it, and the entry under the finger is the lit one.
    const box = (await entry(page, "Wrap").boundingBox())!;
    await page.touchscreen.tap(box.x + 20, box.y + box.height / 2);
    await expect(entry(page, "Wrap")).toHaveAttribute("data-highlighted", "");
    await ringed(page);
  });
});

test("focus ring, a Combobox's list: by key the ring, by pointer the fill alone, and the ring comes back with a key", async ({ page }) => {
  await draw(page, "list");
  const field = page.getByRole("combobox", { name: "Fruit" });
  await field.click();
  await expect(entry(page, "Cherry")).toHaveAttribute("data-highlighted", "");
  await ringed(page);
  await page.keyboard.press("ArrowDown");
  await ringed(page, "Date ring -2px");
  await over(page, "Elder");
  await expect(entry(page, "Elder")).toHaveAttribute("data-highlighted", "");
  await ringed(page);
  await page.keyboard.press("Home");
  await ringed(page, "Apple ring -2px");
  // The switched-off one is passed over.
  await page.keyboard.press("ArrowDown");
  await ringed(page, "Cherry ring -2px");
  await page.keyboard.press("End");
  await ringed(page, "Elder ring -2px");
  await page.keyboard.press("Escape");
  await field.click();
  await expect(entry(page, "Cherry")).toHaveAttribute("data-highlighted", "");
  await ringed(page);
  await page.keyboard.press("Escape");
  await page.keyboard.press("ArrowDown");
  await ringed(page, "Cherry ring -2px");
  await field.fill("el");
  await ringed(page, "Elder ring -2px");
});

test("focus ring, forced colours: the lit entry of a menu is drawn as before, by the see-through line alone", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari has no forced colours.");
  await draw(page, "menu", "active");
  await page.getByRole("button", { name: "Actions" }).focus();
  await page.keyboard.press("Enter");
  await expect(entry(page, "Edit")).toHaveCSS("outline-offset", "2px");
});

test("focus ring, the editor's list of `/` moves by keys alone, and its entry wears the ring", async ({ page }) => {
  await page.goto("/");
  const editor = `/@fs${join(import.meta.dirname, "editor-link.page.tsx")}`;
  await page.evaluate(async (from) => ((await import(from)) as typeof import("./editor-link.page")).draw({ value: "" }), editor);
  await expect(page.getByRole("button", { name: "Bold", exact: true })).toBeEnabled();
  await page.locator(".ProseMirror").click();
  await page.keyboard.type("/");
  const first = page.getByRole("option").first();
  await expect(first).toHaveAttribute("aria-selected", "true");
  await expect(first).toHaveCSS("outline-offset", "-2px");
  await expect.poll(() => rings(page)).toHaveLength(1);
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option").nth(1)).toHaveCSS("outline-offset", "-2px");
  await expect.poll(() => rings(page)).toHaveLength(1);
});

// Parts at an edge that might cut their ring, and the ways a page is read: either direction, and text twice as large.
for (const how of ["", "right to left", "with text twice as large"]) {
  test(`focus ring, parts at an edge${how && `, ${how}`}: every stop has a ring that nothing cuts`, async ({ page, browserName }) => {
    await draw(page, "edges");
    await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; animation: none !important }" });
    if (how === "right to left") await page.evaluate(() => (document.documentElement.dir = "rtl"));
    if (how === "with text twice as large") await page.evaluate(() => (document.documentElement.style.fontSize = "187.5%"));
    await expectFonts(page);
    const tab = browserName === "webkit" ? "Alt+Tab" : "Tab";
    const faults = await walk(page, tab);
    await page.getByRole("button", { name: "Window" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    expect([...faults, ...(await walk(page, tab))]).toEqual([]);
  });
}

// The next place in the side list is 2 pixels away and has a fill: it lay over the lower line of a ring around this one.
test("focus ring, every place and section of the side list has it inside its edge", async ({ page, browserName }) => {
  await page.goto("/?component=shell&sample=sections&theme=light");
  await expectReady(page);
  const menu = page.getByRole("button", { name: "Open the navigation" });
  if (await menu.isVisible()) await menu.click();
  const places = page.getByRole("navigation").locator("[data-8gn1-shell-nav-item], [data-8gn1-shell-nav-section] > button");
  const first = places.first();
  await expect(first).toBeVisible();
  await first.focus();
  let seen = 0;
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
    const offset = await places.evaluateAll((all) => all.filter((el) => el === document.activeElement).map((el) => `${el.textContent} ${getComputedStyle(el).outlineOffset}`)[0]);
    if (!offset) continue;
    seen++;
    expect(offset).toMatch(/ -2px$/);
  }
  expect(seen).toBeGreaterThan(4);
});

test("focus ring, a Collapse that the focus goes into still moves, and shows nothing that is outside it", async ({ page }) => {
  await draw(page, "opens");
  const box = page.locator("[data-8gn1-collapse]");
  await expect(page.getByRole("button", { name: "Notes" })).toBeVisible();
  await page.evaluate(() => {
    const heights: number[] = [];
    Object.assign(window, { heights });
    const each = () => {
      heights.push(document.querySelector("[data-8gn1-collapse]")!.clientHeight);
      requestAnimationFrame(each);
    };
    each();
  });
  await page.addStyleTag({ content: ":root { --duration-move: 400ms !important }" });
  await page.getByRole("button", { name: "Notes" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("textbox", { name: "Note" })).toBeFocused();
  await expect.poll(() => box.evaluate((el) => el.clientHeight)).toBeGreaterThan(300);
  const between = await page.evaluate(() => (window as unknown as { heights: number[] }).heights.filter((h) => h > 5 && h < 295).length);
  expect(between).toBeGreaterThan(2);
  // What is wider than the section stays cut: the page does not scroll sideways.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});
