import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";

// A date input takes a year of five and six digits, and jsdom cannot say what a real one does with the keys (#541).
const drawn = `/@fs${join(import.meta.dirname, "date-field.page.tsx")}`;

async function draw(page: Page, inline: boolean) {
  const faults: string[] = [];
  page.on("pageerror", (error) => faults.push(error.message));
  await page.goto("/");
  await page.evaluate(async ([from, one]) => ((await import(from)) as typeof import("./date-field.page")).draw(one), [drawn, inline] as const);
  const input = page.getByLabel("Due", { exact: true });
  await expect(input).toHaveValue("2026-03-12");
  return { faults, input, words: input.locator(".."), said: page.locator("output") };
}
const away = (page: Page) => page.getByRole("button", { name: "Away" }).focus();

for (const inline of [false, true]) {
  const look = inline ? "inline" : "framed";

  test(`date field, ${look}: a year typed one digit too long stays in the field and takes nothing away`, async ({ page, browserName }) => {
    // Firefox starts the year over, and WebKit waits for Tab between the parts.
    test.skip(browserName !== "chromium");
    const { faults, input, words, said } = await draw(page, inline);
    await input.focus();
    await page.keyboard.type("03122027");
    await expect(words).toHaveText("12 Mar 2027");
    for (const year of ["20277", "202777"]) {
      await page.keyboard.type("7");
      await expect(input).toHaveValue(`${year}-03-12`);
      await expect(words).toHaveText("12 Mar 2027");
    }
    await away(page);
    // Framed has reported 2027 on the way, so that is the date it goes back to.
    await expect(input).toHaveValue(inline ? "2026-03-12" : "2027-03-12");
    await expect(words).toHaveText(inline ? "12 Mar 2026" : "12 Mar 2027");
    const all = (await said.textContent())!.split(" ").filter(Boolean);
    for (const day of all) expect(day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(all.at(-1)).toBe(inline ? undefined : "2027-03-12");
    expect(faults).toEqual([]);
  });

  test(`date field, ${look}: a year of two digits and a part removed are not reported; every part removed is`, async ({ page, browserName }) => {
    test.skip(browserName !== "chromium");
    const { faults, input, words, said } = await draw(page, inline);
    await input.focus();
    await page.keyboard.type("031227");
    await expect(words).toHaveText("12 Mar 27");
    await away(page);
    await expect(words).toHaveText("12 Mar 2026");
    await input.focus();
    await page.keyboard.press("Backspace");
    await expect(words).toHaveText("No date");
    await away(page);
    await expect(input).toHaveValue("2026-03-12");
    await expect(words).toHaveText("12 Mar 2026");
    for (const day of (await said.textContent())!.split(" ").filter(Boolean)) expect(day).toMatch(/^[1-9]\d{3}-\d{2}-\d{2}$/);
    await input.focus();
    for (const key of ["Backspace", "ArrowRight", "Backspace", "ArrowRight", "Backspace"]) await page.keyboard.press(key);
    await page.getByRole("button", { name: "Away" }).focus();
    await expect(input).toHaveValue("");
    await expect(words).toHaveText("No date");
    expect(faults).toEqual([]);
  });

  test(`date field, ${look}: a year of five digits put in at once is not handed on`, async ({ page }) => {
    const { faults, input, words, said } = await draw(page, inline);
    await input.fill("20277-05-01");
    await expect(input).toHaveValue("20277-05-01");
    await expect(words).toHaveText("12 Mar 2026");
    await away(page);
    await expect(input).toHaveValue("2026-03-12");
    await expect(said).toHaveText("");
    expect(faults).toEqual([]);
  });
}
