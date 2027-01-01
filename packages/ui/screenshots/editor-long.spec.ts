import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import type { Owner } from "./editor-link.page";

// A tool over many lines writes them in one piece where that is exact, and types them where it is not (#528). What a
// text box holds after it, and after Undo and Redo, only the browser says.
const drawn = `/@fs${join(import.meta.dirname, "editor-link.page.tsx")}`;
const written = `/@fs${join(import.meta.dirname, "../../plugin-markdown/src/markdown-editor/markdown-editor.typed.ts")}`;

const lines = (line: (i: number) => string, n = 60) => Array.from({ length: n }, (_, i) => line(i)).join("\n");
const listed = (text: string) => text.split("\n").map((line) => (line ? `- ${line}` : line)).join("\n");
const plain = lines((i) => `line ${i}`);
// Thai, with marks above and below that stand in one group with their letter.
const thai = lines((i) => `กี่ครั้ง ${i} ที่สอง`);

/** [what is in the box, what it shall hold]. */
const CASES: Record<string, [string, string]> = {
  "plain lines": [plain, listed(plain)],
  "an empty last line": [`${plain}\n`, `${listed(plain)}\n`],
  "an empty first line and empty lines between": [`\n${plain}\n\n${plain}`, `\n${listed(plain)}\n\n${listed(plain)}`],
  "a change in the middle only": [`top\n${plain}\nend`, `top\n${listed(plain)}\nend`],
  "Thai": [thai, listed(thai)],
  "Thai cut inside a group of letters": [thai, `ก${lines(() => "\u0e35\u0e48x")}${thai.slice(3)}`],
  "signs of HTML, spaces and tabs": [plain, lines((i) => `  <b>&amp; "x" </textarea> &nbsp; <br>\t${i}  `)],
  "a space that does not break": [plain, lines((i) => `a\u00a0b\u3000c\u200bd ${i}`)],
  "rare characters": [plain, lines((i) => `👩‍👩‍👧 e\u0301 🇹🇭 مرحبا שלום \u00ad\ufeff\u2028\u2029\u0085\v\f ${i}`)],
  // The four that `insertHTML` alone gets wrong: these are typed as before.
  "a text that now ends with a line break": ["q", `${plain}\n`],
  "a text that now begins with a line break": ["q", `\n${plain}`],
  "a text that is now empty lines only": ["q", "\n".repeat(60)],
  "spaces that do not break, alone on a line": ["q", `a\u00a0b\n\u00a0\n${plain}\n\u00a0`],
  "a very long line": [plain, `${"word ".repeat(20000)}\n${plain}`],
  "a thousand lines": [lines((i) => `line ${i}`, 1000), listed(lines((i) => `line ${i}`, 1000))],
};

async function fresh(page: Page, value: string) {
  await page.goto("/");
  await page.evaluate((value) => {
    const box = document.body.appendChild(document.createElement("textarea"));
    box.id = "typed";
    box.value = value;
    box.focus();
  }, value);
}
const holds = (page: Page) => page.locator("#typed").inputValue();

test.describe("editor long", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name === "phone", "Keys."));

  test("editor long: \"Bulleted list\" over a thousand lines with an empty last line, then Undo and Redo, through the editor", async ({ page }) => {
    const before = `${lines((i) => `line ${i}`, 1000)}\n`;
    const owner = () => page.evaluate(() => ({ holds: (window as unknown as { owner: Owner }).owner.holds(), given: (window as unknown as { owner: Owner }).owner.given.length }));
    await page.goto("/");
    await page.evaluate(async ([from]) => ((await import(from!)) as typeof import("./editor-link.page")).draw({ value: "a" }), [drawn]);
    await page.getByRole("button", { name: "Markdown (MD)" }).click();
    await page.evaluate((value) => (window as unknown as { owner: Owner }).owner.put(value), before);
    await page.locator("textarea").click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.getByRole("button", { name: "Bulleted list" }).click();
    const after = `${listed(before.slice(0, -1))}\n`;
    expect(await owner()).toEqual({ holds: after, given: 1 }); // the app hears of it once
    await page.keyboard.press("ControlOrMeta+z");
    expect((await owner()).holds).toBe(before);
    await page.keyboard.press("ControlOrMeta+Shift+z");
    expect((await owner()).holds).toBe(after);
  });

  // A sign that no HTML holds: `insertHTML` loses it, and the step is taken back.
  test("editor long: the app hears once, and only the right text, where the fast way is taken back", async ({ page }) => {
    const before = lines((i) => `line\u0000 ${i}`);
    await fresh(page, before);
    const heard = await page.evaluate(
      async ([from, value]) => {
        const { writeAsTyped } = (await import(from)) as typeof import("../../plugin-markdown/src/markdown-editor/markdown-editor.typed");
        const box = document.querySelector<HTMLTextAreaElement>("#typed")!;
        const wrong: string[] = [];
        box.addEventListener("input", () => box.value !== value && wrong.push(box.value));
        const typed = writeAsTyped(box, { value, start: 0, end: 0 });
        return { typed, wrong: wrong.length };
      },
      [written, listed(before)] as const,
    );
    expect(heard).toEqual({ typed: true, wrong: 0 });
    await page.keyboard.press("ControlOrMeta+z");
    expect(await holds(page)).toBe(before);
  });

  test("editor long: in a page that asks for Trusted Types, many lines are typed as before", async ({ page }) => {
    await fresh(page, plain);
    const typed = await page.evaluate(
      async ([from, value]) => {
        const { writeAsTyped } = (await import(from)) as typeof import("../../plugin-markdown/src/markdown-editor/markdown-editor.typed");
        const rule = document.head.appendChild(document.createElement("meta"));
        rule.httpEquiv = "Content-Security-Policy";
        rule.content = "require-trusted-types-for 'script'";
        return writeAsTyped(document.querySelector<HTMLTextAreaElement>("#typed")!, { value, start: 0, end: 0 });
      },
      [written, listed(plain)] as const,
    );
    expect(typed).toBe(true);
    expect(await holds(page)).toBe(listed(plain));
    await page.keyboard.press("ControlOrMeta+z");
    expect(await holds(page)).toBe(plain);
  });

  for (const [name, [before, after]] of Object.entries(CASES)) {
    test(`editor long: ${name}: the text is exact, and Undo and Redo are`, async ({ page }) => {
      await fresh(page, before);
      const typed = await page.evaluate(
        async ([from, value]) => {
          const { writeAsTyped } = (await import(from)) as typeof import("../../plugin-markdown/src/markdown-editor/markdown-editor.typed");
          return writeAsTyped(document.querySelector<HTMLTextAreaElement>("#typed")!, { value, start: 0, end: 0 });
        },
        [written, after] as const,
      );
      expect(typed).toBe(true);
      expect(await holds(page)).toBe(after);
      await page.keyboard.press("ControlOrMeta+z");
      expect(await holds(page)).toBe(before);
      await page.keyboard.press("ControlOrMeta+Shift+z");
      expect(await holds(page)).toBe(after);
    });
  }
});
