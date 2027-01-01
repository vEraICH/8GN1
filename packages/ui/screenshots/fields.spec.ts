import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import type { Options } from "./fields.page";

// An invalid Select or DateField looks as an invalid Input does, the words of an error are in the text shade of danger and are
// heard with their control, and the letters of a Select of size sm are whole on a phone (#289, #292, #703). jsdom knows
// none of this: no colour of a border, no ink, no accessibility tree.
const drawn = `/@fs${join(import.meta.dirname, "fields.page.tsx")}`;

async function draw(page: Page, options: Options = {}, dark = false) {
  await page.goto("/");
  if (dark) await page.evaluate(() => (document.documentElement.dataset.theme = "dark"));
  await page.evaluate(async ([from, o]) => ((await import(from)) as typeof import("./fields.page")).draw(o), [drawn, options] as const);
  await page.getByRole("button", { name: "Away" }).waitFor();
  await page.evaluate(() => document.fonts.ready);
}

const get = (page: Page, name: string) => page.getByLabel(name, { exact: true });
/** The edge and the ring, as a person gets them. */
const look = (field: Locator) =>
  field.evaluate((element) => {
    const s = getComputedStyle(element);
    return { edge: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`, ring: s.outlineStyle === "none" ? "none" : `${s.outlineWidth} ${s.outlineStyle} ${s.outlineColor}, ${s.outlineOffset} away` };
  });
/** A theme colour, as the browser writes it. */
const colour = (page: Page, name: string) =>
  page.evaluate((token) => {
    const probe = document.body.appendChild(document.createElement("i"));
    probe.style.color = `var(${token})`;
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
  }, name);

for (const scheme of ["light", "dark"]) {
  test(`an invalid Select has the edge and the focus ring of an invalid Input, in every size, ${scheme} scheme`, async ({ page }) => {
    await draw(page, {}, scheme === "dark");
    const red = await colour(page, "--danger");
    for (const size of ["xs", "sm", "md", "lg"]) {
      const select = get(page, `select ${size}, invalid`);
      const input = get(page, `input ${size}, invalid`);
      const valid = await look(get(page, `select ${size}`));
      expect(valid.edge, size).not.toContain(red);
      expect(await look(select), size).toEqual(await look(input));
      expect((await look(select)).edge, size).toBe(`1px solid ${red}`);
      // Under the pointer it stays red.
      await select.hover();
      expect((await look(select)).edge, `${size}, hovered`).toBe(`1px solid ${red}`);
      // With the focus: reached by keyboard, as a select is.
      const rings = [];
      for (const field of [select, input]) {
        await field.focus();
        rings.push(await look(field));
      }
      expect(rings[0], `${size}, focused`).toEqual(rings[1]);
      expect(rings[0]!.ring, `${size}, focused`).not.toBe("none");
      await get(page, `select ${size}`).focus();
      expect((await look(get(page, `select ${size}`))).ring, `${size}, a valid one`).not.toBe(rings[0]!.ring);
    }
  });
}

test('a Select with aria-invalid="false" or none has the usual edge, and a disabled invalid one is as a disabled invalid Input', async ({ page }) => {
  await draw(page);
  expect(await look(get(page, "select, said to be valid"))).toEqual(await look(get(page, "select md")));
  const [select, input] = [get(page, "select, invalid and disabled"), get(page, "input, invalid and disabled")];
  expect(await look(select)).toEqual(await look(input));
  await expect(select).toHaveCSS("opacity", "0.5");
  await expect(get(page, "Sort")).toHaveCSS("border-top-color", await colour(page, "--danger"));
});

for (const scheme of ["light", "dark"]) {
  test(`the words of an error are in the text shade of danger, and a hint is not, ${scheme} scheme`, async ({ page }) => {
    await draw(page, {}, scheme === "dark");
    const [words, mark, muted] = [await colour(page, "--danger-text"), await colour(page, "--danger"), await colour(page, "--muted")];
    expect(words).not.toBe(mark);
    await expect(page.getByText("Choose an order.")).toHaveCSS("color", words);
    await expect(page.getByText("As on the door.")).toHaveCSS("color", muted);
  });
}

test("a Select is as tall as an Input and a Button of its size, also right to left and with a long choice", async ({ page }) => {
  for (const compact of [false, true]) {
    await draw(page, { compact, words: "A choice whose words are far longer than the box is wide" });
    for (const way of ["ltr", "rtl"]) {
      await page.evaluate((dir) => (document.documentElement.dir = dir), way);
      for (const size of ["xs", "sm", "md", "lg"]) {
        const tall = await page.locator(`[data-row=${size}] > *`).evaluateAll((all) => all.map((one) => one.getBoundingClientRect().height));
        expect(new Set(tall).size, `${size}, compact ${compact}, ${way}: ${tall.join(" ")}`).toBe(1);
        const box = (await get(page, `select ${size}`).boundingBox())!;
        expect(box.width, `${size}: a long choice does not widen it`).toBe(120);
      }
    }
  }
});

/** The rows of the box that hold ink, left of the arrow, with the edge made see-through. */
async function rows(page: Page, field: Locator) {
  await field.evaluate((element) => ((element as HTMLElement).style.borderColor = "transparent"));
  const data = (await field.screenshot()).toString("base64");
  return page.evaluate(async (png) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
    const ink = canvas.getContext("2d")!;
    ink.drawImage(image, 0, 0);
    const { data: d } = ink.getImageData(0, 0, canvas.width, canvas.height);
    let count = 0;
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 4; x < 90; x++) {
        if (d[(y * canvas.width + x) * 4]! < 200) {
          count++;
          break;
        }
      }
    }
    return count;
  }, data);
}

test("on a phone the letters of a Select are whole from size sm up", async ({ page, browserName, viewport }) => {
  test.skip(viewport!.width >= 640, "a field's text is larger on a phone only");
  test.skip(browserName === "webkit" && process.platform === "linux", "WebKit on Linux draws a select in its own way and cuts it at sm too: it says nothing about an iPhone");
  await draw(page);
  for (const size of ["sm", "md", "lg"]) {
    const whole = await rows(page, get(page, `input ${size}`));
    expect(whole, `${size}: the Input shows its letters`).toBeGreaterThan(12);
    expect(await rows(page, get(page, `select ${size}`)), size).toBe(whole);
  }
});

test("with forced colours an invalid Select is drawn as an invalid Input is", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari has no forced colours.");
  await page.emulateMedia({ forcedColors: "active" });
  await draw(page);
  for (const size of ["xs", "sm", "md", "lg"]) {
    expect(await look(get(page, `select ${size}, invalid`)), size).toEqual(await look(get(page, `input ${size}, invalid`)));
    expect(await look(get(page, `select ${size}`)), size).toEqual(await look(get(page, `input ${size}`)));
  }
});

/** The frame that a person sees: the input of a DateField is see-through and lies over it. */
const frame = (page: Page, name: string) => get(page, name).locator("..");

test("the dark scheme of these tests is dark", async ({ page }) => {
  await draw(page);
  const light = await colour(page, "--danger");
  await draw(page, {}, true);
  expect(await colour(page, "--danger")).not.toBe(light);
});

// After a click a date input is not `:focus-visible` in WebKit, and in Chromium not even `:focus`.
test("a click with the mouse gives an invalid DateField the ring of an invalid Input, in both looks", async ({ page }) => {
  await draw(page);
  const input = get(page, "input md, invalid");
  await input.click();
  const ringed = await look(input);
  expect(ringed.ring).not.toBe("none");
  for (const way of ["framed", "inline"]) {
    await get(page, `date ${way}, invalid`).click();
    expect(await look(frame(page, `date ${way}, invalid`)), way).toEqual(ringed);
  }
});

for (const scheme of ["light", "dark"]) {
  test(`an invalid DateField has the edge and the focus ring of an invalid Input, in both looks, ${scheme} scheme`, async ({ page }) => {
    await draw(page, {}, scheme === "dark");
    const red = await colour(page, "--danger");
    const input = get(page, "input md, invalid");
    for (const way of ["framed", "inline"]) {
      const wrong = frame(page, `date ${way}, invalid`);
      // The valid one says aria-invalid="false".
      expect((await look(frame(page, `date ${way}`))).edge, way).not.toContain(red);
      expect((await look(wrong)).edge, way).toBe(`1px solid ${red}`);
      await wrong.hover();
      expect((await look(wrong)).edge, `${way}, hovered`).toBe(`1px solid ${red}`);
      await input.focus();
      const ringed = await look(input);
      await get(page, `date ${way}, invalid`).focus();
      expect(await look(wrong), `${way}, focused`).toEqual(ringed);
      await get(page, `date ${way}`).focus();
      expect((await look(frame(page, `date ${way}`))).ring, `${way}, a valid one`).not.toBe(ringed.ring);
    }
  });
}

test("Chromium's accessibility tree gives each control its name, and the error as its description", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium hands out its tree");
  await draw(page);
  const session = await page.context().newCDPSession(page);
  const { root } = await session.send("DOM.getDocument", { depth: -1 });
  const told = async (selector: string) => {
    const { nodeId } = await session.send("DOM.querySelector", { nodeId: root.nodeId, selector });
    const { nodes } = await session.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false });
    return [nodes[0]!.name?.value, nodes[0]!.description?.value];
  };
  expect(await told("#f")).toEqual(["Sort", "Choose an order."]);
  expect(await told("#h")).toEqual(["Name", "As on the door."]);
  expect(await told("#terms")).toEqual(["I accept the terms", "Accept the terms to go on."]);
  expect(await told("#told-0")).toEqual(["Date", "Date is wrong."]);
  expect(await told("#told-1")).toEqual(["Country", "Country is wrong."]);
  expect(await told("#told-2")).toEqual(["Countries", "1 chosen Countries is wrong."]);
  expect(await told("#told-3")).toEqual(["Owner", "Owner is wrong."]);
  expect(await told("#told-4")).toEqual([expect.stringContaining("Owner, inline"), "Owner, inline is wrong."]);
});

/** How a date shows that it has the focus: the edge and the ring of its frame, and the surface behind it. A colour that is
 *  still on its way is not read, so the change of colours is switched off. */
const shown = async (page: Page, name: string) => ({ ...(await look(frame(page, name))), behind: await frame(page, name).evaluate((e) => getComputedStyle(e).backgroundColor) });
const still = (page: Page) => page.addStyleTag({ content: "*, *::before, *::after { transition: none !important }" });
const leave = (page: Page) => page.getByRole("button", { name: "Away" }).focus();

for (const way of ["framed", "inline"]) {
  for (const wrong of ["", ", invalid"]) {
    const name = `date ${way}${wrong}`;

    // WebKit gives a date input no `focus-visible`, however it got the focus (#717).
    test(`${name}: reached with the Tab key it shows the ring of an Input, on every part, until the focus leaves`, async ({ page }) => {
      await draw(page);
      await still(page);
      const input = get(page, `input md${wrong}`);
      await input.focus();
      const ringed = (await look(input)).ring;
      const rest = await shown(page, name);
      expect(rest.ring).toBe("none");
      // To the date and back with the keys, so that it is the Tab key that brings the focus.
      await get(page, name).focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await expect(get(page, name)).toBeFocused();
      let parts = 0;
      // A date input has a part for the day, the month and the year, and Chromium one more for its calendar.
      for (; parts < 6 && (await get(page, name).evaluate((e) => e.ownerDocument.activeElement === e)); parts++) {
        expect((await shown(page, name)).ring, `part ${parts + 1}`).toBe(ringed);
        if (way === "inline") {
          expect((await shown(page, name)).behind, `part ${parts + 1}`).toBe(await colour(page, "--surface"));
          expect((await shown(page, name)).edge, `part ${parts + 1}`).toBe(`1px solid ${await colour(page, wrong ? "--danger" : "--border-strong")}`);
        }
        await page.keyboard.press("Tab");
      }
      expect(parts).toBeGreaterThan(1);
      expect(await shown(page, name)).toEqual(rest);
    });

    test(`${name}: a press with the mouse rings it as it rings an Input`, async ({ page }) => {
      await draw(page);
      await still(page);
      const input = get(page, `input md${wrong}`);
      await input.click();
      const ringed = (await look(input)).ring;
      expect(ringed).not.toBe("none");
      await get(page, name).click();
      expect((await shown(page, name)).ring).toBe(ringed);
      // Escape closes the calendar, and the date keeps the focus.
      await page.keyboard.press("Escape");
      expect((await shown(page, name)).ring).toBe(ringed);
      await leave(page);
      expect((await shown(page, name)).ring).toBe("none");
    });
  }
}

test("a date that has the focus looks as an Input that has it, in every size; an inline one keeps a grey edge", async ({ page }) => {
  await draw(page);
  await still(page);
  for (const size of ["xs", "sm", "md", "lg"]) {
    const input = get(page, `input ${size}`);
    await input.focus();
    const focused = await look(input);
    expect(focused.ring, size).not.toBe("none");
    const end = size === "md" ? "" : `, ${size}`;
    await get(page, `date framed${end}`).focus();
    expect(await look(frame(page, `date framed${end}`)), `framed, ${size}`).toEqual(focused);
    await get(page, `date inline${end}`).focus();
    expect(await look(frame(page, `date inline${end}`)), `inline, ${size}`).toEqual({ ...focused, edge: `1px solid ${await colour(page, "--border-strong")}` });
  }
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true });
  test("a tap with a finger rings a date, framed and inline", async ({ page }) => {
    await draw(page);
    await still(page);
    for (const name of ["date framed", "date inline"]) {
      await get(page, name).tap();
      expect((await shown(page, name)).ring, name).not.toBe("none");
      await leave(page);
    }
  });
});

test("with forced colours a date that has the focus has an outline, framed and inline", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari has no forced colours.");
  await page.emulateMedia({ forcedColors: "active" });
  await draw(page);
  await still(page);
  for (const name of ["date framed", "date inline", "date framed, invalid", "date inline, invalid"]) {
    await get(page, name).focus();
    expect((await shown(page, name)).ring, name).toContain("2px solid");
    await leave(page);
    expect((await shown(page, name)).ring, name).toBe("none");
  }
});
