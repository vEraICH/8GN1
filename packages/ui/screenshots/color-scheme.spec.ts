import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";

// Each theme states its colour scheme (#101). Without that, a page that allows both schemes gets the browser's own
// controls dark on our light theme, on a computer set to dark. Only a real browser chooses a scheme.
test.use({ colorScheme: "dark" });
test.skip(({ viewport }) => viewport!.width < 640, "A colour scheme is the same at both widths.");

const drawn = `/@fs${join(import.meta.dirname, "color-scheme.page.tsx")}`;

/** A client's page that allows both schemes, with the theme on `<html>`, or none. */
async function draw(page: Page, theme?: "light" | "dark") {
  await page.goto("/");
  await page.evaluate(
    async ([from, theme]) => {
      document.head.insertAdjacentHTML("beforeend", '<meta name="color-scheme" content="light dark">');
      if (theme) document.documentElement.dataset.theme = theme;
      ((await import(from!)) as typeof import("./color-scheme.page")).draw();
    },
    [drawn, theme] as const,
  );
  await expect(page.getByRole("checkbox").first()).toBeVisible();
}

/** What the stylesheet says, and how light the empty box of a checkbox is drawn (0 to 255). */
async function scheme(page: Page, where: string, expected: "light" | "dark") {
  const box = page.getByRole("checkbox", { name: `Done, ${where}` });
  for (const control of [box, page.getByLabel(`Due, ${where}`), page.getByRole("combobox", { name: `Status, ${where}` })]) {
    await expect(control).toHaveCSS("color-scheme", expected);
  }
  const picture = (await box.screenshot()).toString("base64");
  const middle = await page.evaluate(async (png) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const canvas = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
    canvas.drawImage(image, 0, 0);
    return canvas.getImageData(image.width >> 1, image.height >> 1, 1, 1).data[0]!;
  }, picture);
  if (expected === "light") expect(middle, `the box, ${where}`).toBeGreaterThan(200);
  else expect(middle, `the box, ${where}`).toBeLessThan(100);
}

for (const theme of [undefined, "light", "dark"] as const) {
  test(`colour scheme: the controls follow the theme, with ${theme ?? "no"} theme on the page`, async ({ page }) => {
    await draw(page, theme);
    await scheme(page, "page", theme === "dark" ? "dark" : "light");
    // A light part keeps the dark surfaces of a dark page, so its controls stay dark with them until #552 is decided.
    await scheme(page, "light part", theme === "dark" ? "dark" : "light");
    await scheme(page, "dark part", "dark");
  });
}

// Said weakly on purpose: a client who has stated a scheme of its own keeps it.
for (const [how, css] of [
  ["its own rule for html", "html { color-scheme: dark }"],
  ["a rule in base", "@layer base { html { color-scheme: dark } }"],
]) {
  test(`colour scheme: a client's own scheme still wins, by ${how}`, async ({ page }) => {
    await draw(page);
    await page.addStyleTag({ content: css! });
    await scheme(page, "page", "dark");
  });
}
