import { join } from "node:path";
import { expect, test } from "@playwright/test";

// The words in a chart have the room they take. The plug-in's own tests have no letters, so this is asked of a
// real browser. The cases, and what is wrong in one, are in packages/plugin-chart/test/drawn.tsx.
const page = `/@fs${join(import.meta.dirname, "../../plugin-chart/test/drawn.tsx")}`;
type Drawn = typeof import("../../plugin-chart/test/drawn");

test.beforeEach(async ({ page: browser }) => {
  await browser.goto("/");
  await browser.evaluate(() => Promise.all(["400", "500"].map((weight) => document.fonts.load(`${weight} 12px ${getComputedStyle(document.body).fontFamily}`))));
});

test("plugin chart text is never drawn wider than it was measured", async ({ page: browser }) => {
  const all = ["-10,000", "-1,111", "11,111", "0", "1.1", "1e+21", "−1 111,1", "฿1.2M", "12.5%", "(1,000)", "Goal", "Record 11,000", "Thailand", "Container…East", "AVATAR", "ท่าเรือแหลมฉบัง", "ท่าเรือ 2", "ميناء الملك عبد العزيز", "ميناء-جدة 12", "2024/25"];
  const seen = await browser.evaluate(async ([from, words]) => ((await import(from as string)) as Drawn).measured(words as string[]), [page, all] as const);
  expect(seen).toHaveLength(all.length * 2);
  for (const { words, strong, thought, drawn } of seen) {
    const text = `${words}${strong ? ", strong" : ""}`;
    expect(drawn, text).toBeGreaterThan(0);
    expect(thought, `${text}: too little room`).toBeGreaterThanOrEqual(drawn);
    expect(thought, `${text}: far too much room`).toBeLessThanOrEqual(drawn * 1.1 + 2);
  }
});

test("plugin chart text stays in the drawing, and no word lies on another", async ({ page: browser }) => {
  test.setTimeout(180_000);
  const wrong = await browser.evaluate(async (from) => {
    const { cases, wrongIn } = (await import(from)) as Drawn;
    const found: string[] = [];
    for (const name of Object.keys(cases))
      for (const width of [280, 330, 420, 640])
        for (const direction of ["ltr", "rtl"] as const) for (const one of await wrongIn(name, width, direction)) found.push(`${name}, ${width}, ${direction}: ${one}`);
    return found;
  }, page);
  expect(wrong).toEqual([]);
});

test("plugin chart text stays in the drawing when it was first drawn in a closed tab", async ({ page: browser }) => {
  const wrong = await browser.evaluate(async (from) => {
    const { cases, wrongIn } = (await import(from)) as Drawn;
    const found: string[] = [];
    for (const name of Object.keys(cases)) for (const one of await wrongIn(name, 420, "ltr", true)) found.push(`${name}: ${one}`);
    return found;
  }, page);
  expect(wrong).toEqual([]);
});
