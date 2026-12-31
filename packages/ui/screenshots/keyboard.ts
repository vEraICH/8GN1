import type { Page } from "@playwright/test";

/* The keyboard of a phone, made up, for a browser at a desk: what can be seen of the window gets lower, and the page is
   told. An iPhone may move the page to show the field, and then draws a `fixed` box higher by as much: `slid`. */
export async function phoneKeyboard(page: Page) {
  await page.addInitScript(() => {
    const seen = Object.assign(new EventTarget(), { high: 0, scale: 1, offsetLeft: 0, offsetTop: 0 });
    Object.defineProperties(seen, {
      width: { get: () => window.innerWidth / seen.scale },
      height: { get: () => (window.innerHeight - seen.high) / seen.scale },
      pageLeft: { get: () => window.scrollX },
      pageTop: { get: () => window.scrollY },
    });
    Object.defineProperty(window, "visualViewport", { get: () => seen, configurable: true });
  });
}

/** It covers so many pixels of the window now; 0 is none. */
export const keyboard = (page: Page, high: number, { slid = 0, scale = 1 } = {}) =>
  page.evaluate(
    async ([high, slid, scale]) => {
      const seen = window.visualViewport as unknown as { high: number; scale: number } & EventTarget;
      Object.assign(seen, { high, scale });
      let style = document.getElementById("slid");
      if (!style) document.head.append((style = Object.assign(document.createElement("style"), { id: "slid" })));
      style.textContent = slid ? `[popover] { translate: 0 ${-slid!}px }` : "";
      seen.dispatchEvent(new Event("resize"));
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
    },
    [high, slid, scale] as const,
  );
