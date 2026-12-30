import { type Browser, expect, type Page, test as base } from "@playwright/test";

// A person's larger text setting, made as the person makes it: the browser's own text size, 32 where it is 16. The
// theme's root follows it, 30px for 15px: twice as large. A test never writes the root's size for this: that takes the
// theme's own rule away, which no setting of a person does.
//
// Chromium: its own setting, through its developer protocol, also under a page that is open.
// Firefox: its own setting, a preference that Playwright can give only when the browser starts.
// WebKit: Playwright has no way to set it. There the root gets the size that the setting gives the theme, 187.5% of the
// browser's 16. That holds the layout at this size. It does not show that Safari follows a setting, and the widths where
// the layout changes (rem in a media query) do not move.

type Large = {
  /** A page for this person, with the setting on before anything is drawn. */
  page: () => Promise<Page>;
  /** Changes the setting under a page that is open. False in Firefox, which reads it only when it starts. */
  change: (page: Page) => Promise<boolean>;
};

const ROOT = "html:root { font-size: 187.5% }";

async function chromium(page: Page) {
  const session = await page.context().newCDPSession(page);
  await session.send("Page.enable");
  await session.send("Page.setFontSizes", { fontSizes: { standard: 32 } });
}

export const test = base.extend<{ large: Large }>({
  large: async ({ page, browserName, playwright, viewport, baseURL, hasTouch }, use) => {
    let firefox: Browser | undefined;
    await use({
      page: async () => {
        if (browserName === "firefox") {
          firefox ??= await playwright.firefox.launch({ firefoxUserPrefs: { "font.size.variable.x-western": 32 } });
          return firefox.newPage({ viewport, baseURL, hasTouch });
        }
        const own = await page.context().newPage();
        if (browserName === "chromium") await chromium(own);
        else
          await own.addInitScript((css) => {
            document.addEventListener("DOMContentLoaded", () => (document.head.appendChild(document.createElement("style")).textContent = css));
          }, ROOT);
        return own;
      },
      change: async (open) => {
        if (browserName === "firefox") return false;
        if (browserName === "chromium") await chromium(open);
        else await open.addStyleTag({ content: ROOT });
        return true;
      },
    });
    await firefox?.close();
  },
});

/** The setting has taken: the root is twice the theme's 15px. A run where it did not would look at ordinary text. */
export const twiceAsLarge = (page: Page) => expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe("30px");
