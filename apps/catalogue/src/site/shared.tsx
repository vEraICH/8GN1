// Small things every part of the site uses.
import * as React from "react";
import { createPortal } from "react-dom";
import { entries, type Entry, type Sample } from "../components";
import { Hint, TooltipProvider } from "../ui";
import { build, codeHtml } from "./colour";

export type Theme = "light" | "dark";
export { entries };
export type { Entry, Sample };

/** True once the page runs in a browser. Samples are drawn only then, so a page can be built without one. */
export function useMounted() {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  return mounted;
}

const KEY = "8gn1-catalogue-theme";

/** The theme a visitor chose here before. Without one, or without storage, there is none. */
function chosen(): Theme | undefined {
  try {
    const kept = localStorage.getItem(KEY);
    return kept === "dark" || kept === "light" ? kept : undefined;
  } catch {
    return undefined;
  }
}
const DARK = "(prefers-color-scheme: dark)";

/** Light or dark: what the visitor chose here, kept in this browser. Until they choose, what their device is set
    to, also when that changes. The page's head sets the same thing before it is drawn: see layouts/Page.astro. */
export function useTheme() {
  const [theme, setThemeState] = React.useState<Theme>("light");
  const known = React.useRef(false);
  React.useEffect(() => {
    const device = matchMedia(DARK);
    const answer = () => setThemeState(chosen() ?? (device.matches ? "dark" : "light"));
    answer();
    device.addEventListener("change", answer);
    return () => device.removeEventListener("change", answer);
  }, []);
  React.useEffect(() => {
    // The first time, the answer above is not in yet, and the page already wears the right theme.
    if (!known.current) {
      known.current = true;
      return;
    }
    if (theme === "light") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
  }, [theme]);
  const setTheme = (next: Theme) => {
    setThemeState(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // No storage here: the choice lasts for this page only.
    }
  };
  return [theme, setTheme] as const;
}

/** The icon at the right of a block of code that copies it. It turns into a tick when that is done.
    `what` names the code for a screen reader. */
function Copy({ text, what, size = "md" }: { text: () => string; what: string; size?: "sm" | "md" }) {
  const [copied, setCopied] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const label = copied ? "Copied" : "Copy";
  return (
    <TooltipProvider>
      <span className="x-copy" data-copied={copied || undefined}>
        <Hint label={label}>
          <button
            type="button"
            className={size === "sm" ? "x-icon small" : "x-icon"}
            aria-label={`${label} ${what}`}
            onClick={() => {
              void navigator.clipboard?.writeText(text()).then(
                () => {
                  setCopied(true);
                  clearTimeout(timer.current);
                  timer.current = setTimeout(() => setCopied(false), 2000);
                },
                () => {},
              );
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {copied ? (
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              ) : (
                <>
                  <rect x="9" y="9" width="11" height="11" rx="2.5" />
                  <path d="M5.5 15A1.5 1.5 0 0 1 4 13.5v-8A1.5 1.5 0 0 1 5.5 4h8A1.5 1.5 0 0 1 15 5.5" />
                </>
              )}
            </svg>
          </button>
        </Hint>
        <span className="sr-only" role="status">
          {copied ? "Copied" : ""}
        </span>
      </span>
    </TooltipProvider>
  );
}

/** Code in colour, without a copy icon. The colours were put in while the site was built. In the browser React keeps
    the HTML that is there, though what this gives it then has no colours: that is what the warning would be about.
    The object is kept from one drawing to the next, because React writes the HTML again for a new one. */
export function Coloured({ text, lang }: { text: string; lang?: string }) {
  const html = React.useMemo(() => ({ __html: codeHtml(text, lang) }), [text, lang]);
  return <pre suppressHydrationWarning dangerouslySetInnerHTML={html} />;
}

/** A block of code with its copy icon. `what` names it: "the install command". `lang` is its language: "tsx", "css",
    "sh". Without one it is plain, as a note to an agent is. */
export function Code({ text, what, lang }: { text: string; what: string; lang?: string }) {
  return (
    <div className="x-codeblock">
      <Coloured text={text} lang={lang} />
      <Copy text={() => text} what={what} />
    </div>
  );
}

/** One object for each text: React writes the HTML again when it is given a new one. */
const made = new Map<string, { __html: string }>();
const wordsHtml = (text: string) => {
  if (!made.has(text)) made.set(text, { __html: build?.words(text) ?? "" });
  return made.get(text)!;
};

const Markdown = React.lazy(() => import("./markdown"));

/** Words written in Markdown, with a copy icon on every block of code in them. They are made into HTML while the site
    is built, and React keeps what is there. Should it ever draw the page from nothing, the words are made here. */
export function Words({ children }: { children: string }) {
  const box = React.useRef<HTMLDivElement>(null);
  const [lost, setLost] = React.useState(false);
  const [places, setPlaces] = React.useState<{ place: HTMLElement; code: HTMLElement }[]>([]);
  React.useEffect(() => {
    if (!box.current!.firstChild) return setLost(true);
    const blocks = [...box.current!.querySelectorAll("pre")].map((code) => {
      const place = document.createElement("span");
      place.className = "x-copy-place";
      code.prepend(place);
      return { place, code };
    });
    setPlaces(blocks);
    return () => blocks.forEach(({ place }) => place.remove());
  }, [children]);
  // Making the words draws a component inside this one, so it has to come after every hook here.
  const html = wordsHtml(children);
  if (lost)
    return (
      <div className="x-article-in">
        <React.Suspense fallback={null}>
          <Markdown>{children}</Markdown>
        </React.Suspense>
      </div>
    );
  return (
    <>
      <div className="x-article-in" ref={box} suppressHydrationWarning dangerouslySetInnerHTML={html} />
      {places.map(({ place, code }, i) => createPortal(<Copy size="sm" text={() => code.querySelector("code")?.textContent?.trimEnd() ?? ""} what={`code block ${i + 1}`} />, place, String(i)))}
    </>
  );
}

/** One tested sample, live. It is in the page as it is built, so that nothing moves down when the page
    starts to run, and an agent that reads the page finds it. */
export function Live({ slug, name }: { slug: string; name: string }) {
  const Sample = entries.find((e) => e.slug === slug)?.samples.find((s) => s.name === name)?.render;
  return <div className="x-live">{Sample ? <Sample /> : null}</div>;
}

/** What the phone-width page tells the page around it: how tall its sample is, and whether something is open over it. */
export const FRAME = "8gn1-sample";
export interface FrameSays {
  from: typeof FRAME;
  height: number;
  open: boolean;
}
const OPEN = '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [data-8gn1-hover-card-content]';

/** Tells the page around this one about the sample, each time it changes. */
function useTell(box: React.RefObject<HTMLDivElement | null>, shown: string) {
  React.useEffect(() => {
    const sample = box.current;
    if (!sample || parent === window) return;
    let held = false;
    const tell = () => {
      const open = document.querySelector(OPEN) !== null;
      if (open && !held) {
        // The screen is about to grow. The sample keeps its place, so what opened from it does not jump.
        held = true;
        sample.style.marginTop = `${sample.getBoundingClientRect().top - 16}px`;
        sample.parentElement!.dataset.held = "";
      }
      parent.postMessage({ from: FRAME, height: sample.offsetHeight + 32, open } satisfies FrameSays, "*");
    };
    const size = new ResizeObserver(tell);
    const opens = new MutationObserver(tell);
    size.observe(sample);
    opens.observe(document.body, { childList: true, subtree: true });
    tell();
    return () => {
      size.disconnect();
      opens.disconnect();
    };
  }, [box, shown]);
}

/** One sample alone, for the phone-width frame. The address says which: #dark-button--variants */
export function Frame() {
  const box = React.useRef<HTMLDivElement>(null);
  const mounted = useMounted();
  const [hash, setHash] = React.useState("");
  React.useEffect(() => {
    const read = () => setHash(location.hash);
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);
  const m = /^#(?:frame-)?(light|dark)-(.+)--(\w+)$/.exec(hash);
  React.useEffect(() => {
    if (m?.[1] === "dark") document.documentElement.dataset.theme = "dark";
    else delete document.documentElement.dataset.theme;
  }, [m?.[1]]);
  useTell(box, mounted ? `${m?.[2]}--${m?.[3]}` : "");
  if (!mounted || !m) return null;
  const found = entries.find((e) => e.slug === m[2])?.samples.find((s) => s.name === m[3]);
  if (!found) return <p className="x-frame-none">No such sample.</p>;
  return (
    <div className="x-frame">
      <div ref={box}>{found.render()}</div>
    </div>
  );
}
