import { expect, type Page, test } from "@playwright/test";
import { differences, toldApart } from "./told-apart";

// The helper's own tests. A helper that says "yes" too easily is worse than none: most of these try to fool it.
test.skip(({ browserName }) => browserName === "webkit", "Safari has no forced colours.");
test.skip(({ viewport }) => viewport!.width < 640, "Nothing here depends on the width.");

/** Two boxes with these styles and insides, under forced colours. `none` leaves our colours as they are written. */
async function two(page: Page, a: [style: string, inside?: string], b: [style: string, inside?: string], scheme: "light" | "dark" = "light") {
  await page.emulateMedia({ forcedColors: "active", colorScheme: scheme });
  const box = (id: string, [style, inside = "Tab"]: [string, string?]) => `<div id="${id}" style="position:relative;width:80px;height:30px;margin:10px;${style}">${inside}</div>`;
  await page.setContent(`<style>.after::after{content:"";position:absolute;inset:auto 0 0;height:4px;background:CanvasText;forced-color-adjust:none}
    .gone::after{content:"";position:absolute;width:0;height:4px;background:CanvasText;forced-color-adjust:none}
    .clear::after{content:"";position:absolute;inset:0;forced-color-adjust:none}</style>${box("a", a)}${box("b", b)}`);
  return [page.locator("#a"), page.locator("#b")] as const;
}

const OURS = "forced-color-adjust:none;";
const dot = (style: string) => `<span style="${OURS}display:inline-block;width:8px;height:8px;background:CanvasText;${style}"></span>Tab`;

const SAME: [name: string, a: [string, string?], b: [string, string?]][] = [
  ["two that are the same", [""], [""]],
  ["other words, and another size", ["", "Overview"], ["width:120px", "People"]],
  ["two fills of ours, which are forced to one", ["background:#f00"], ["background:#00f"]],
  ["two colours of ours that nobody sees apart", [`${OURS}background:rgb(10,10,10)`], [`${OURS}background:rgb(14,14,14)`]],
  ["a colour that is all see-through", [`${OURS}background:rgba(255,0,0,0)`], [""]],
  ["a colour that hardly covers", [`${OURS}background:rgba(0,0,0,0.05)`], [""]],
  ["a fill on an element that is nearly faded away inside", ["", `<span style="opacity:0;${OURS}background:red">Tab</span>`], ["", "<span>Tab</span>"]],
  ["an edge of no width", ["border:0 solid red"], [""]],
  ["an edge of style none", ["border:3px none red"], [""]],
  ["an edge in the colour of the page", ["border:2px solid Canvas"], [""]],
  ["an edge in the colour of its own fill", [`${OURS}background:Highlight;border:2px solid Highlight`], [`${OURS}background:Highlight`]],
  ["an edge that is see-through, where our colours stay", [`${OURS}border:2px solid transparent`], [""]],
  ["an outline of style none", ["outline:3px none red"], [""]],
  ["an outline of no width", ["outline:0 solid red"], [""]],
  ["an outline in the colour of the page", ["outline:2px solid Canvas"], [""]],
  ["weights that nobody sees apart", ["font-weight:400"], ["font-weight:500"]],
  ["a line under no words", ["text-decoration:underline", ""], ["", ""]],
  ["a mark with no size", ["", dot("width:0")], ["", "Tab"]],
  ["a mark that is hidden", ["", dot("visibility:hidden")], ["", "Tab"]],
  ["a mark in the colour behind it", ["", dot("background:Canvas")], ["", "Tab"]],
  ["a mark for a screen reader only", ["", `Tab<span style="position:absolute;width:1px;height:1px;overflow:hidden">${dot("")}</span>`], ["", "Tab"]],
  ["a drawing with no paint", ["", `<svg width="10" height="10"><path d="M0 0h9v9z" fill="none"/></svg>Tab`], ["", "Tab"]],
  ["a drawing in the colour of the page", ["", `<svg width="10" height="10"><path fill="Canvas" d="M0 0h9v9z"/></svg>Tab`], ["", "Tab"]],
  ["two drawings of another shape", ["", `<svg width="10" height="10"><path d="M0 0h9v9z"/></svg>List`], ["", `<svg width="10" height="10"><circle cx="5" cy="5" r="4"/></svg>Board`]],
];
for (const [name, a, b] of SAME) {
  test(`told apart: not ${name}`, async ({ page }) => {
    for (const scheme of ["light", "dark"] as const) expect(await differences(...(await two(page, a, b, scheme))), scheme).toEqual([]);
  });
}
test("told apart: not a part after it with no size, or with nothing to see", async ({ page }) => {
  for (const name of ["gone", "clear"]) {
    const [a, b] = await two(page, [""], [""]);
    await a.evaluate((el, name) => el.classList.add(name), name);
    expect(await differences(a, b), name).toEqual([]);
  }
});

const APART: [way: string, a: [string, string?], b: [string, string?], found: string][] = [
  ["the colour behind", [`${OURS}background:Highlight;color:HighlightText`], [""], "the colour behind"],
  ["the colour behind, from a part around the words", [`${OURS}opacity:0.6;background:CanvasText`], ["opacity:0.6"], "the colour behind"],
  ["an edge that the other has not", ["border-bottom:2px solid"], [""], "the bottom edge"],
  ["an edge's colour", ["border:2px solid CanvasText"], [`${OURS}border:2px solid Highlight`], "the top edge's colour"],
  ["an edge's width", ["border:3px solid"], ["border:1px solid"], "the left edge's width"],
  ["an edge's style", ["border:2px dashed"], ["border:2px solid"], "the right edge's style"],
  ["a see-through edge, which forced colours make solid", ["border:2px solid transparent"], [""], "the top edge"],
  ["an outline", ["outline:2px solid"], [""], "the outline"],
  ["an outline's width", ["outline:4px solid"], ["outline:2px solid"], "the outline's width"],
  ["the weight of the words", ["font-weight:700"], ["font-weight:400"], "the weight of the words"],
  ["a line under the words", ["text-decoration:underline"], [""], "a line under the words"],
  ["a line under a word inside", ["", "<u>Tab</u>"], ["", "<span>Tab</span>"], "a line under the words"],
  ["a drawn mark", ["", dot("")], ["", "Tab"], "a drawn mark"],
  ["a drawing", ["", `<svg width="10" height="10"><path fill="currentColor" d="M0 0h9v9z"/></svg>Tab`], ["", "Tab"], "a drawn mark"],
];
for (const [way, a, b, found] of APART) {
  test(`told apart: by ${way}`, async ({ page }) => {
    for (const scheme of ["light", "dark"] as const) {
      const both = await two(page, a, b, scheme);
      expect(await differences(...both), scheme).toContain(found);
      expect(await toldApart(...both), scheme).toBe(true);
    }
  });
}
test("told apart: by a part drawn after it", async ({ page }) => {
  const [a, b] = await two(page, [""], [""]);
  await a.evaluate((el) => el.classList.add("after"));
  expect(await differences(a, b)).toEqual(["a drawn mark"]);
});

test("told apart: the ring of what has the focus does not count", async ({ page }) => {
  const [a, b] = await two(page, ["", "<button>Tab</button>"], ["", "<button>Tab</button>"]);
  await page.keyboard.press("Tab");
  await expect(a.locator("button")).toBeFocused();
  await expect(a.locator("button")).not.toHaveCSS("outline-style", "none");
  expect(await differences(a.locator("button"), b.locator("button"))).toEqual([]);
  expect(await differences(a, b)).toEqual([]);
});

test("told apart: it does not answer without forced colours, or about what is not seen", async ({ page }) => {
  const [a, b] = await two(page, [""], [""]);
  await a.evaluate((el) => ((el as HTMLElement).style.visibility = "hidden"));
  await expect(toldApart(a, b)).rejects.toThrow("not seen");
  await page.emulateMedia({ forcedColors: "none" });
  await expect(toldApart(b, b)).rejects.toThrow("forced colours");
});
