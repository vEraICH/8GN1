import { existsSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";

// The words in a chart have the room they take. The plug-in's own tests have no letters, so this is asked of a
// real browser. The cases, and what is wrong in one, are in packages/plugin-chart/test/drawn.tsx.
const page = `/@fs${join(import.meta.dirname, "../../plugin-chart/test/drawn.tsx")}`;
type Drawn = typeof import("../../plugin-chart/test/drawn");

test.beforeEach(async ({ page: browser }) => {
  await browser.goto("/");
  await browser.evaluate(() => Promise.all(["400", "500"].map((weight) => document.fonts.load(`${weight} 12px ${getComputedStyle(document.body).fontFamily}`))));
});

test("plugin chart text is never drawn wider than it was measured", async ({ page: browser }) => {
  const all = ["-10,000", "-1,111", "11,111", "0", "1.1", "1e+21", "−1 111,1", "฿1.2M", "12.5%", "(1,000)", "Goal", "Record 11,000", "Thailand", "Container…East", "AVATAR", "ท่าเรือแหลมฉบัง", "ท่าเรือ 2", "ميناء الملك عبد العزيز", "ميناء-جدة 12", "2024/25", "נמל חיפה", "ܠܫܢܐ ܣܘܪܝܝܐ", "ߒߞߏ ߛߓߍ", "ᠮᠣᠩᠭᠣᠯ", "Порт Восточный", "Λιμάνι"];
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

// GitHub's machine draws letters without hinting, and many people's do. A canvas then says some words are narrower than
// they are drawn, by a pixel or two (#503). A browser of its own, so that this is asked on every machine.
test("plugin chart text has its room where letters are drawn without hinting", async ({ playwright, baseURL, viewport }) => {
  const unhinted = await playwright.chromium.launch({ args: ["--font-render-hinting=none"] });
  try {
    const browser = await unhinted.newPage({ baseURL, viewport });
    await browser.goto("/");
    await browser.evaluate(() => Promise.all(["400", "500"].map((weight) => document.fonts.load(`${weight} 12px ${getComputedStyle(document.body).fontFamily}`))));
    const words = ["ميناء جدة الإسلامي على البحر الأحمر", "الإسلامي الأحمر الأردن", "בבלבבלבבלבבל", "ท่าเรือแหลมฉบัง"];
    const seen = await browser.evaluate(async ([from, all]) => ((await import(from as string)) as Drawn).measured(all as string[]), [page, words] as const);
    for (const one of seen) expect(one.thought, `${one.words}${one.strong ? ", strong" : ""}: too little room`).toBeGreaterThanOrEqual(one.drawn);
    const wrong = await browser.evaluate(async (from) => ((await import(from)) as Drawn).wrongIn("Arabic, sideways, names on two lines", 640, "ltr"), page);
    expect(wrong).toEqual([]);
  } finally {
    await unhinted.close();
  }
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

// Safari draws a text in a drawing sign by sign when it has letter spacing (#478): Arabic and Hebrew come out
// backwards, and joined letters come apart. The width of such a text is what was thought, so only this sees it.
const OTHER = /[^\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Common}\p{Script=Inherited}]/u;
const lettersIn = (browser: Page, direction: "ltr" | "rtl") => browser.evaluate(async ([from, way]) => ((await import(from as string)) as Drawn).letters(way as "ltr"), [page, direction] as const);

test("plugin chart text has letter spacing only where its letters are Latin, Greek or Cyrillic", async ({ page: browser }) => {
  for (const direction of ["ltr", "rtl"] as const) {
    const texts = await lettersIn(browser, direction);
    expect(texts.filter((one) => OTHER.test(one.words)).length).toBeGreaterThan(8);
    for (const { words, spacing } of texts) {
      if (OTHER.test(words)) expect(spacing, `${direction}: ${words}`).toBe(0);
      // The others are drawn as before.
      else expect(spacing, `${direction}: ${words}`).toBeGreaterThan(0);
    }
    // Two lines of another script are not parts of one text, which Safari writes on top of each other.
    const two = await browser.evaluate(async (from) => ((await import(from)) as Drawn).stacked(), page);
    expect(two.filter((one) => OTHER.test(one.words)).length, direction).toBeGreaterThan(1);
    for (const { words, parts } of two) if (OTHER.test(words)) expect(parts, `${direction}: ${words}`).toBe(0);
  }
});

test("plugin chart letters stand joined and in order in WebKit", async ({ playwright, baseURL }) => {
  test.skip(!existsSync(playwright.webkit.executablePath()), "WebKit is not installed here");
  // None of the switches of the configuration: they are Chromium's, and WebKit does not start with them.
  const webkit = await playwright.webkit.launch({ args: [] });
  const browser = await webkit.newPage({ baseURL });
  await browser.goto("/");
  for (const direction of ["ltr", "rtl"] as const) {
    for (const { words, length, unspaced, starts } of await lettersIn(browser, direction)) {
      if (!OTHER.test(words)) continue;
      expect(Math.abs(length - unspaced), `${direction}: ${words}, its letters are apart`).toBeLessThan(1);
      // Two letters that are read from right to left: the second stands left of the first.
      if (/^[\u0590-\u08ff]{2}/.test(words)) expect(starts[1], `${direction}: ${words}, its letters are backwards`).toBeLessThan(starts[0]!);
    }
    for (const { words, lines, tall, one } of await browser.evaluate(async (from) => ((await import(from)) as Drawn).stacked(), page))
      expect(tall, `${direction}: ${words}, its lines lie on each other`).toBeGreaterThan(one * (lines - 0.5));
  }
  await webkit.close();
});

test("plugin chart tooltip breaks a word only where it is longer than a line, and never a number", async ({ page: browser }) => {
  test.setTimeout(120_000);
  const wrong = await browser.evaluate(async (from) => {
    const { broken } = (await import(from)) as Drawn;
    const found: string[] = [];
    for (const width of [150, 180, 200, 220, 240, 300, 420])
      // A number of fourteen digits is longer than a whole line of the narrowest one, and then it sticks out: it is not broken.
      for (const value of width < 180 ? [120, 1_234_567] : [120, 1_234_567, 12_345_678_901_234])
        for (const [label, series] of [["April", "Containers landed"], ["Laem Chabang deepwater port", "Containers transhipped onward"], ["Wilhelmshaven", "Averyverylongwordwithoutoneplacewherealinemaybreakinitandstillnotattheend"]])
          for (const direction of ["ltr", "rtl"] as const) for (const one of await broken(width, label!, series!, value, direction)) found.push(`${width}, ${direction}, ${value}, ${series}: ${one}`);
    return found;
  }, page);
  expect(wrong).toEqual([]);
});

test("plugin chart text has its room when its names came while it was hidden", async ({ page: browser }) => {
  for (const name of ["ميناء جدة الإسلامي", "ท่าเรือแหลมฉบัง", "North Quay"])
    expect(await browser.evaluate(async ([from, one]) => ((await import(from!)) as Drawn).renamedWhileHidden(one!), [page, name]), name).toBeLessThan(1.1);
});

// Cyrillic stands for every script that is not in the first file of the page's font: its letters come late, in a file of their own.
// The letter repeated is one that another font draws narrower, so a width from before it came is too small.
test("plugin chart text has its room when its letters arrive after it was first drawn", async ({ page: browser }) => {
  const off = await browser.evaluate(async (from) => ((await import(from)) as Drawn).lettersCameLate("м".repeat(20)), page);
  expect(off).toBeGreaterThan(-1.1);
  expect(off).toBeLessThan(1.5);
});

// A line's numbers stand where they cover nothing: the place is worked out from the points, so it is asked of what is drawn.
test("plugin line chart numbers lie on no line and no point", async ({ page: browser }) => {
  let written = 0;
  for (const name of ["a line, numbers that go up and down", "two lines that cross, with numbers"])
    for (const width of [330, 640])
      for (const direction of ["ltr", "rtl"] as const) {
        const seen = await browser.evaluate(async ([from, one, wide, way]) => ((await import(from as string)) as Drawn).covered(one as string, wide as number, way as "ltr"), [page, name, width, direction] as const);
        expect(seen.wrong, `${name}, ${width}, ${direction}`).toEqual([]);
        written += seen.numbers;
      }
  // Where there is no room none is written; were none written anywhere, nothing would have been asked.
  expect(written).toBeGreaterThan(20);
});

// Only a browser knows where a press lands, and what a line covers with its round ends.
for (const [days, width] of [[200, 358], [365, 358]] as const)
  test(`plugin line chart: ${days} days on a phone, the line that is pressed and the day that is missing`, async ({ page: browser }) => {
    const seen = await browser.evaluate(async ([from, all, wide]) => ((await import(from as string)) as Drawn).longRun(all as number, wide as number), [page, days, width] as const);
    expect(seen.pressed).toEqual(["n1", "n0"]);
    expect(seen.bridged, "a line runs over the missing day").toBe(false);
    expect(seen.gapBesideAlone).toBeGreaterThan(0.2);
  });
