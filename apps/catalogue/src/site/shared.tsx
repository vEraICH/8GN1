// Small things every part of the site uses.
import * as React from "react";
import { entries, type Entry, type Sample } from "../components";
import { Button } from "../ui";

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

/** A button that copies a text and says so. `what` names the text for a screen reader. */
export function Copy({ text, what, children = "Copy" }: { text: string; what: string; children?: string }) {
  const [copied, setCopied] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <Button
      variant="secondary"
      size="sm"
      aria-label={copied ? "Copied" : `${children} ${what}`}
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(
          () => {
            setCopied(true);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setCopied(false), 2000);
          },
          () => {},
        );
      }}
    >
      {copied ? "Copied" : children}
    </Button>
  );
}

/** One tested sample, live. It is in the page as it is built, so that nothing moves down when the page
    starts to run, and an agent that reads the page finds it. */
export function Live({ slug, name }: { slug: string; name: string }) {
  const Sample = entries.find((e) => e.slug === slug)?.samples.find((s) => s.name === name)?.render;
  return <div className="x-live">{Sample ? <Sample /> : null}</div>;
}

/** One sample alone, for the phone-width frame. The address says which: #dark-button--variants */
export function Frame() {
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
  if (!mounted || !m) return null;
  const found = entries.find((e) => e.slug === m[2])?.samples.find((s) => s.name === m[3]);
  if (!found) return <p className="x-frame-none">No such sample.</p>;
  return <div className="x-frame">{found.render()}</div>;
}
