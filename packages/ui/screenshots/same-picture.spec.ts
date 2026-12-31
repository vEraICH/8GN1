import { expect, test } from "@playwright/test";
import { difference } from "./same-picture";

// The check itself: does it see what Playwright's own comparison leaves out?
const box = (radius: number, colour = "#ecedee") => `<body style="margin:0;background:#fff"><div style="width:60px;height:40px;margin:10px;border-radius:${radius}px;background:${colour}">`;

test("the picture check sees one step of a corner, and one step of a colour", async ({ page }) => {
  // TEMPORARY, undone in the next commit: which processor draws GitHub's pictures.
  const cpu = (await import("node:fs")).readFileSync("/proc/cpuinfo", "utf8");
  console.log("CPU", /model name\s*:\s*(.*)/.exec(cpu)?.[1], "|", /flags\s*:\s*(.*)/.exec(cpu)?.[1]?.split(" ").filter((f) => /^(avx|fma|sse4)/.test(f)).join(" "));
  const draw = async (html: string) => {
    await page.setContent(html);
    return page.screenshot({ scale: "css" });
  };
  const first = await draw(box(6));
  expect(difference(first, await draw(box(6)))).toBeNull();
  expect(difference(first, await draw(box(3.75)))?.words).toMatch(/^\d+ pixels differ/);
  // Without a corner every pixel of the box is another colour, and nothing else is.
  expect(difference(await draw(box(0)), await draw(box(0, "#ecedef")))?.words).toBe("2400 pixels differ, all between 10,10 and 69,49; the first at 10,10: 236 237 239 in the official picture, 236 237 238 here.");
  // One pixel, and the second picture is the official one.
  const dot = (colour: string) => `<body style="margin:0;background:#fff"><div style="position:absolute;left:7px;top:3px;width:1px;height:1px;background:${colour}">`;
  expect(difference(await draw(dot("#b0a0e4")), await draw(dot("#b0a0e5")))?.words).toBe("1 pixel differs, at 7,3: 176 160 229 in the official picture, 176 160 228 here.");
  await page.setViewportSize({ width: 100, height: 100 });
  expect(difference(first, await draw(box(6)))?.words).toMatch(/^The size differs/);
});
