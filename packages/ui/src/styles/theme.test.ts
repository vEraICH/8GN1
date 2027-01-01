import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { compile } from "tailwindcss";
import { describe, expect, it } from "vitest";
import * as tokens from "../tokens";

const css = readFileSync(join(__dirname, "theme.css"), "utf8");
const tailwind = dirname(createRequire(import.meta.url).resolve("tailwindcss/package.json"));

/** The stylesheet Tailwind makes from a client's `theme.css` import, with `after` behind it, for these class names. */
async function built(classes: string[], after = "", before = "") {
  const loadStylesheet = async (id: string) => {
    const path = id === "tailwindcss" ? join(tailwind, "index.css") : join(__dirname, id);
    return { path, base: dirname(path), content: readFileSync(path, "utf8") };
  };
  const compiled = await compile(`${before}\n@import "./theme.css";\n@tailwind utilities;\n${after}`, { base: __dirname, loadStylesheet });
  return compiled.build(classes);
}
/** Whether a rule for this class is in the stylesheet. The name is written as a selector writes it, then as a pattern. */
const made = (sheet: string, name: string) => {
  const selector = `.${name.replace(/[^\w-]/g, "\\$&")}`;
  return new RegExp(`${selector.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")}(?![\\w\\\\-])`).test(sheet);
};

describe("theme.css token layer", () => {
  it("imports tailwind and declares a custom variant for the dark theme", () => {
    expect(css).toContain('@import "tailwindcss"');
    expect(css).toContain("@custom-variant dark");
  });

  it("defines a value block for every theme and the brand hook", () => {
    expect(css).toMatch(/:root\s*\{/);
    expect(css).toContain('[data-theme="dark"]');
    expect(css).toContain("--primary: var(--brand-accent");
  });

  it("maps semantic vars to utilities via @theme inline", () => {
    expect(css).toContain("@theme inline");
    expect(css).toContain("--color-background: var(--background)");
    expect(css).toContain("--color-primary: var(--primary)");
  });

  it("sets the root size in percent, so that a person's larger text setting is kept", () => {
    // Every value the theme gives it, and every size it writes on the root itself.
    const given = [...css.matchAll(/--root-fs:\s*([^;]+);/g)].map((m) => m[1]!.trim());
    expect(given).toEqual(["93.75%"]);
    const written = [...css.matchAll(/^\s*(?:html|:root)\b[^{\n]*\{[^}]*?\bfont(?:-size)?:\s*([^;}]+)/gm)].map((m) => m[1]!.trim());
    expect(written).toEqual(["var(--root-fs)"]);
  });

  it("asks for the width in rem, never in pixels, so that it follows a person's text size as `sm` does", () => {
    const asked = [...css.matchAll(/@media([^{]*\bwidth\b[^{]*)/g)].map((m) => m[1]!.trim());
    expect(asked.length).toBeGreaterThan(0);
    for (const one of asked) expect(one).not.toMatch(/\dpx/);
  });

  it("sizes an avatar's letters in steps: at the compact step 8, 9 and 11.25 pixels", () => {
    const at = (name: string) => {
      const [, times, by] = new RegExp(`@utility ${name} \\{ font-size: calc\\(var\\(--spacing\\) \\* ([\\d.]+)(?: / ([\\d.]+))?\\); \\}`).exec(css)!;
      return (3.75 * Number(times)) / Number(by ?? 1);
    };
    expect(["letters-sm", "letters-md", "letters-lg"].map(at)).toEqual([8, 9, 11.25]);
  });

  it("no longer has the colour overload: danger has its values, in light and in dark", () => {
    expect(css).not.toContain("overload");
    expect([...css.matchAll(/--danger: (#\w+); --danger-bg: (#\w+);/g)].map((m) => [m[1], m[2]])).toEqual([["#CE433C", "#FBEDEC"], ["#E25C55", "#2C1615"]]);
  });

  it("carries the density tokens", () => {
    expect(css).toContain("--surface-3:");
    expect(css).toContain("--review:");
    // primary text is white in every theme: only :root defines the contrast
    expect(css.match(/--brand-accent-contrast:/g)).toHaveLength(1);
    expect(css).toContain("--brand-accent-contrast: #FFFFFF");
  });

  // A tone's words sit on its pale fill. The mark's own colour is too faint there in the light
  // theme, so each tone has a shade made for words, and this holds every one to 4.5 on its fill.
  it("gives every tone a text shade that reads at 4.5 or better on its fill, in both themes", () => {
    const block = (start: string) => {
      const from = css.indexOf(start);
      return css.slice(from, css.indexOf("\n}", from));
    };
    const light = block(":root {\n  /* ---- motion");
    const dark = block('[data-theme="dark"] {');
    const hex = (h: string) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
    const mix = (a: number[], b: number[], share: number) => a.map((v, i) => v * share + b[i]! * (1 - share));
    const read = (name: string, own: string, fallback: string): number[] => {
      const found = new RegExp(`--${name}: ([^;]+);`).exec(own) ?? new RegExp(`--${name}: ([^;]+);`).exec(fallback);
      if (!found) throw new Error(`--${name} is not in the theme`);
      const value = found[1]!.trim();
      if (value.startsWith("#")) return hex(value);
      const same = /^var\(--([\w-]+)\)$/.exec(value);
      if (same) return read(same[1]!, own, fallback);
      const mixed = /^color-mix\(in srgb, var\(--([\w-]+)\) (\d+)%, (?:var\(--([\w-]+)\)|(#[0-9A-Fa-f]{6}))\)$/.exec(value);
      if (mixed) return mix(read(mixed[1]!, own, fallback), mixed[3] ? read(mixed[3], own, fallback) : hex(mixed[4]!), Number(mixed[2]) / 100);
      throw new Error(`cannot read --${name}: ${value}`);
    };
    const light1 = (c: number) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
    const lum = (c: number[]) => 0.2126 * light1(c[0]!) + 0.7152 * light1(c[1]!) + 0.0722 * light1(c[2]!);
    const contrast = (a: number[], b: number[]) => {
      const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (hi! + 0.05) / (lo! + 0.05);
    };
    for (const [theme, own] of [["light", light], ["dark", dark]] as const) {
      for (const tone of ["neutral", "success", "warning", "danger", "accent"]) {
        const got = contrast(read(`${tone}-text`, own, light), read(`${tone}-bg`, own, light));
        expect(got, `${tone} in ${theme}`).toBeGreaterThanOrEqual(4.5);
      }
    }
    expect(css).toContain("--color-success-text: var(--success-text)");
    expect(css).not.toMatch(/--(ok|warn)(-bg)?:/);
  });

  // The ring that shows where the keyboard is was the brand's colour at a third: 1.6 to 1 (#724). The usual minimum for
  // such a mark is 3 to 1 (WCAG 1.4.11). The colours are read from the built theme, so a change of any of them is seen.
  it("gives the focus ring 3 to 1 or better on every surface and fill it lies on, and the red ring too, in both themes", () => {
    const block = (start: string) => {
      const from = css.indexOf(start);
      return css.slice(from, css.indexOf("\n}", from));
    };
    expect(css).toContain(':root, [data-theme="dark"] { --ring: var(--accent-text); }');
    expect(css.match(/--ring:/g)).toHaveLength(1);
    // It stands 2 pixels off a part, or lies inside its edge. No colour of the brand's can be told from a filled button.
    expect(css).toContain("&:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }");
    expect(css).toContain("&:focus-visible { outline: 2px solid var(--ring); outline-offset: -2px; }");
    const light = block(":root {\n  /* ---- motion");
    const hex = (h: string) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
    const mix = (a: number[], b: number[], share: number) => a.map((v, i) => v * share + b[i]! * (1 - share));
    const light1 = (c: number) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
    const lum = (c: number[]) => 0.2126 * light1(c[0]!) + 0.7152 * light1(c[1]!) + 0.0722 * light1(c[2]!);
    const contrast = (a: number[], b: number[]) => {
      const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (hi! + 0.05) / (lo! + 0.05);
    };
    for (const theme of ["light", "dark"] as const) {
      const own = theme === "dark" ? block('[data-theme="dark"] {') : light;
      const read = (name: string): number[] => {
        const found = new RegExp(`--${name}: ([^;]+);`).exec(own) ?? new RegExp(`--${name}: ([^;]+);`).exec(light);
        const value = found![1]!.trim();
        if (value.startsWith("#")) return hex(value);
        const mixed = /^color-mix\(in srgb, var\(--([\w-]+)\) (\d+)%, (?:var\(--([\w-]+)\)|(#[0-9A-Fa-f]{6}))\)$/.exec(value);
        return mixed ? mix(read(mixed[1]!), mixed[3] ? read(mixed[3]) : hex(mixed[4]!), Number(mixed[2]) / 100) : read(/^var\(--([\w-]+)\)$/.exec(value)![1]!);
      };
      const surfaces = ["background", "surface", "surface-2", "surface-3", "surface-raised", "sidebar", "surface-tint"];
      // `bg-primary/10`, a pressed button, is the brand's colour let through to what is under it.
      const under: [string, number[]][] = [...surfaces, "accent-bg"].map((name) => [name, read(name)]);
      for (const name of surfaces) under.push([`primary/10 on ${name}`, mix(read("brand-accent"), read(name), 0.1)]);
      for (const [name, fill] of under) expect(contrast(read("accent-text"), fill), `the ring on ${name}, ${theme}`).toBeGreaterThanOrEqual(3);
      for (const name of ["surface", "background", "danger-bg"]) expect(contrast(read("danger-text"), read(name)), `the red ring on ${name}, ${theme}`).toBeGreaterThanOrEqual(3);
    }
  });

  // A switch that is off was a light grey on a light card and could hardly be seen (issue #41).
  it("gives a control that is off a track that is seen: 3 to 1 against a card and against its white thumb", () => {
    const light1 = (c: number) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
    const lum = (h: string) => [1, 3, 5].map((i) => light1(Number.parseInt(h.slice(i, i + 2), 16))).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i]!, 0);
    const contrast = (a: string, b: string) => {
      const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
      return (hi! + 0.05) / (lo! + 0.05);
    };
    const dark = css.slice(css.indexOf('[data-theme="dark"] {'));
    const read = (name: string, from: string) => new RegExp(`--${name}: (#[0-9A-Fa-f]{6});`).exec(from)![1]!;
    for (const [theme, from] of [["light", css], ["dark", dark]] as const) {
      const track = read("control-off", from);
      expect(contrast(track, read("surface", from)), `${theme}, against a card`).toBeGreaterThanOrEqual(3);
      expect(contrast(track, "#FFFFFF"), `${theme}, the thumb`).toBeGreaterThanOrEqual(3);
    }
  });

  it("holds the six chart colours in their order, in both themes, and none is a tone's colour", () => {
    const block = (start: string) => {
      const from = css.indexOf(start);
      expect(from, start).toBeGreaterThan(-1);
      return css.slice(from, css.indexOf("\n}", from));
    };
    const themes = [
      { own: block(':root, [data-theme="light"] {'), tones: block(":root {\n  /* ---- motion"), values: ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17"] },
      { own: block('[data-theme="dark"] {'), tones: block('[data-theme="dark"] {'), values: ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b", "#0aac23"] },
    ];
    for (const { own, tones, values } of themes) {
      const written = [...own.matchAll(/--chart-(\d+): (#[0-9a-f]{6});/g)].map((m) => [Number(m[1]), m[2]]);
      expect(written).toEqual(values.map((value, i) => [i + 1, value]));
      const taken = [...tones.matchAll(/--(?:neutral|success|warning|danger|accent)(?:-bg|-text)?: (#[0-9A-Fa-f]{6})/g)].map((m) => m[1]!.toLowerCase());
      expect(taken.length).toBeGreaterThanOrEqual(9);
      for (const value of values) expect(taken).not.toContain(value);
    }
    for (let n = 1; n <= 6; n++) expect(css).toContain(`--color-chart-${n}: var(--chart-${n});`);
    expect(css).not.toContain("--chart-7");
  });

  it("bans monospace: numerics align via tabular-nums, no mono font", () => {
    expect(css).not.toContain("--font-mono");
    expect(css).not.toMatch(/:\s*[^;{]*\bmonospace\b/i); // no mono in any declaration value
    expect(css).not.toMatch(/\bIBM Plex Mono\b/);
  });

  // Toasts stack and retrigger, so the mechanism is a correctness constraint rather than a
  // style preference: a keyframe restarts from zero, which makes a settling toast jump when the next
  // one arrives. These pin the choice, because reaching for `--animate-*` is the obvious wrong fix and
  // it would look right in a screenshot and only misbehave under a burst.
  it("animates toasts with transitions, never keyframes", () => {
    const toastRules = css.match(/\[data-8gn1-toast\][^{]*\{[^}]*\}/g) ?? [];
    expect(toastRules.length).toBeGreaterThan(0);
    for (const rule of toastRules) expect(rule).not.toMatch(/\banimation\b|--animate-/);
    expect(css).toContain("@starting-style"); // the entrance's missing first frame
  });

  it("gives the toast entrance, exit and reflow their own tokens", () => {
    // Entrance on --duration-base, exit on --duration-fast (leaving is faster than arriving,
    // an earlier change), reflow on --duration-move (movement of something already on screen).
    expect(css).toMatch(/\[data-8gn1-toast\]\s*\{[\s\S]*?--duration-base/);
    expect(css).toMatch(/\[data-8gn1-toast\]\[data-state="closed"\][\s\S]*?--duration-fast/);
    expect(css).toMatch(/\[data-8gn1-toast\]\[data-sliding\][\s\S]*?--duration-move/);
  });

  it("suspends the toast transition mid-swipe so the drag tracks the finger", () => {
    expect(css).toMatch(/\[data-8gn1-toast\]\[data-swipe="move"\][\s\S]*?transition:\s*none/);
  });

  it("gives empty and populated ONE arrival rule, transition-based", () => {
    const arrive = css.match(/\[data-8gn1-arrive\][^{]*\{[^}]*\}/g) ?? [];
    expect(arrive.length).toBeGreaterThan(0);
    // A keyframe would restart from zero, so tightening a filter mid-fade would blink — the same
    // reasoning that kept keyframes off the toast.
    for (const rule of arrive) expect(rule).not.toMatch(/\banimation\b|--animate-/);
    expect(css).toMatch(/@starting-style[\s\S]{0,200}\[data-8gn1-arrive\]/);
    // `translate`, not `transform`: dnd-kit owns transform on board cards, and Tailwind v4 emits the
    // standalone properties anyway — a bell dot was already lost to that confusion.
    expect(css).toMatch(/\[data-8gn1-arrive\]\s*\{[\s\S]*?translate\b/);
  });

  it("has none of the names that 0.2.0 took out, in a page as a client builds it", async () => {
    // Every size that the installed Tailwind has, so that a new one of its own is noticed.
    const sizes = [...readFileSync(join(tailwind, "theme.css"), "utf8").matchAll(/--text-([a-z0-9]+):/g)].map((m) => `text-${m[1]}`);
    expect(sizes).toContain("text-sm");
    const gone = [...sizes, "text-sm/6", "placeholder:text-sm", "sm:text-base", "text-foreground-2", "bg-foreground-2", "shadow-raised", "never-compact"];
    const sheet = await built(gone);
    expect(gone.filter((name) => made(sheet, name))).toEqual([]);
    expect(sheet).not.toMatch(/--foreground-2|--elev-raised|never-compact/);
  });

  it("reads no name that it does not give, unless it says what holds without it", () => {
    // Such a colour is no colour, and nothing warns: `role-subtle` on a name that left would be the text around it.
    const rules = css.replace(/\/\*[\s\S]*?\*\//g, "");
    const given = new Set([...rules.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
    const read = [...rules.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]);
    expect(read.length).toBeGreaterThan(80);
    expect(read.filter((name) => !given.has(name))).toEqual([]);
  });

  it("still makes the ladder, what only begins with `text-`, and a value written out", async () => {
    const kept = ["text-caption", "text-small", "text-body", "text-title", "text-heading", "text-label", "text-muted", "text-neutral-text", "text-center", "text-start", "text-balance", "text-shadow-sm", "text-[13px]", "sm:text-small", "text-small/6", "shadow-overlay"];
    const sheet = await built(kept);
    expect(kept.filter((name) => !made(sheet, name))).toEqual([]);
  });

  it("lets a client give one of Tailwind's sizes back, in an `@theme` of its own", async () => {
    expect(made(await built(["text-sm"], "@theme { --text-sm: 0.8rem; }"), "text-sm")).toBe(true);
  });

  it("takes Tailwind's names alone: a size of a client's own stays, also one set before the import", async () => {
    const sheet = await built(["text-hero", "text-poster"], "@theme { --text-poster: 4rem; }", "@theme { --text-hero: 3rem; }");
    expect(["text-hero", "text-poster"].filter((name) => !made(sheet, name))).toEqual([]);
  });

  it("gives the words on a neutral fill the same grey as before, in both themes", () => {
    expect([...css.matchAll(/--neutral-text: ([^;]+);/g)].map((m) => m[1])).toEqual(["#4E5355", "#B9BDBF"]);
  });

  it("exposes exactly the two theme names", () => {
    expect(tokens.THEMES).toEqual(["light", "dark"]);
  });

  it("gives JavaScript no numbers for corners, spacing or fonts: they follow the part, and `base` could not", () => {
    expect(tokens).not.toHaveProperty("base");
  });

  // Two things worth pinning, for opposite reasons.
  //
  // The inherited `scrollbar-color` on :root is the entire mechanism — one declaration reaching
  // every scroller — so deleting it as a stray rule would silently restore the grey track app-wide.
  //
  // The webkit ban is the subtler one: since Chrome 121 the standard properties DISABLE
  // `::-webkit-scrollbar-*`, so a pseudo-element rule added later would have no effect while looking
  // exactly like working code. Better to fail here than to be debugged in a browser.
  describe("native scrollbars are recoloured, never resized", () => {
    it("sets an inherited scrollbar-color on :root with a transparent track", () => {
      expect(css).toMatch(/:root\s*\{\s*scrollbar-color:\s*var\(--scrollbar-thumb\)\s+transparent/);
    });

    it("gives every theme a thumb colour", () => {
      // Two blocks define it: :root (light) and the dark block.
      expect(css.match(/--scrollbar-thumb:/g)).toHaveLength(2);
    });

    // Both bans are about DECLARATIONS, so they run against the stylesheet with comments removed —
    // the comment above the rule has to be free to name the things it is banning and say why.
    const declarations = css.replace(/\/\*[\s\S]*?\*\//g, "");

    it("never sets scrollbar-width — that would forfeit the WCAG 2.5.8 user-agent exception", () => {
      expect(declarations).not.toMatch(/scrollbar-width\s*:/);
    });

    it("carries no ::-webkit-scrollbar rules, which the standard properties disable", () => {
      expect(declarations).not.toMatch(/::-webkit-scrollbar/);
    });
  });

  // The bug this pins was invisible to every other kind of check: a board card was
  // painted `--surface` inside a `--surface-2` lane, which is correct in light (both #FFFFFF and
  // #F4F5F5 respectively) and wrong in dark, where --surface is #141515 against a #181A1B well —
  // the card came out DARKER than the container holding it. It shipped because the ladder's
  // direction FLIPS between themes: light recedes darker, dark recedes brighter. So "is it
  // lighter?" is the wrong question in one theme whichever way you ask it.
  //
  // Distance from --background is the invariant that holds in all three. A rung further out must
  // be further from the canvas, whichever direction the theme runs.
  describe("the elevation ladder points the same way in every theme", () => {
    const lum = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };

    /** The value a theme resolves a var to: its own block if it sets one, else the block it
     *  inherits from (dark overrides :root). */
    const resolve = (theme: string, name: string): string => {
      const chain = theme === "dark" ? ["dark", "root"] : ["root"];
      for (const scope of chain) {
        const block =
          scope === "root"
            ? css.slice(css.indexOf(":root {"), css.indexOf("/* ---- dark ---- */"))
            : css.slice(css.indexOf(`[data-theme="${scope}"]`), css.indexOf("@theme inline"));
        const m = new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`).exec(block);
        if (m) return m[1]!;
      }
      throw new Error(`--${name} is not defined for the ${theme} theme`);
    };

    for (const theme of ["light", "dark"] as const) {
      it(`${theme}: a card sits further from the canvas than the well it lies in`, () => {
        const canvas = lum(resolve(theme, "background"));
        const well = Math.abs(lum(resolve(theme, "surface-2")) - canvas);
        const raised = Math.abs(lum(resolve(theme, "surface-raised")) - canvas);

        // The whole bug in one assertion: with --surface-raised wrongly set to --surface, dark
        // scores raised=6 against well=10 and this fails.
        expect(raised).toBeGreaterThan(well);
      });

      it(`${theme}: a card never disappears into its own well`, () => {
        const gap = Math.abs(lum(resolve(theme, "surface-raised")) - lum(resolve(theme, "surface-2")));
        expect(gap).toBeGreaterThanOrEqual(3);
      });
    }
  });
});

describe("the theme tells Tailwind where the components are", () => {
  // Without this line a client gets components with almost no styling, and no check notices: Tailwind does
  // not read installed packages by itself. Found by the exam pilot.
  it("names the components folder beside it, code files only", () => {
    expect(css).toMatch(/^@source "\.\.\/components\/\*\*\/\*\.\{js,jsx,ts,tsx\}";$/m);
  });
});
