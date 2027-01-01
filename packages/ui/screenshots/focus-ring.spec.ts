import { expect, type Page, test } from "@playwright/test";
import { expectReady } from "./ready";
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
    return style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0 && !/rgba\([^)]*, 0\)|transparent/.test(style.outlineColor);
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
