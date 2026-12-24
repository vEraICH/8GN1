// Small things every part of the site uses.
import * as React from "react";
import { entries, type Entry, type Sample } from "../components";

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

/** Light or dark, kept for this visitor in this browser. Works without storage too. */
export function useTheme() {
  const [theme, setThemeState] = React.useState<Theme>("light");
  React.useEffect(() => {
    try {
      if (localStorage.getItem(KEY) === "dark") setThemeState("dark");
    } catch {
      // No storage here: the choice lasts for this page only.
    }
  }, []);
  React.useEffect(() => {
    if (theme === "light") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
  }, [theme]);
  const setTheme = (next: Theme) => {
    setThemeState(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // See above.
    }
  };
  return [theme, setTheme] as const;
}

/** One tested sample, drawn live once the page runs in a browser. */
export function Live({ slug, name }: { slug: string; name: string }) {
  const mounted = useMounted();
  const sample = entries.find((e) => e.slug === slug)?.samples.find((s) => s.name === name);
  return <div className="x-live">{mounted && sample ? sample.render() : null}</div>;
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
