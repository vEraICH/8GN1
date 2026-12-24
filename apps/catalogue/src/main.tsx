import * as React from "react";
import { createRoot } from "react-dom/client";
import "./catalogue.css";
import { Button } from "../../../packages/ui/src/components/button/button";
import { Card } from "../../../packages/ui/src/components/card/card";
import { Select } from "../../../packages/ui/src/components/input/input";
import { Markdown } from "../../../packages/ui/src/components/markdown/markdown";
import { SegmentedButton, SegmentedControl } from "../../../packages/ui/src/components/segmented/segmented";
import { entries, type Entry } from "./components";

const THEMES = ["light", "dark"] as const;
type Theme = (typeof THEMES)[number];
const WIDTHS = [
  { key: "desktop", label: "Desktop" },
  // The phone width is the class w-104 in Samples: 104 steps of the scale, 390 pixels at this theme's root text size.
  { key: "phone", label: "Phone 390" },
] as const;
type Width = (typeof WIDTHS)[number]["key"];

const slugFromHash = () => location.hash.replace(/^#/, "");
const label = (s: string) => s[0]!.toUpperCase() + s.slice(1);

function useHash() {
  const [slug, setSlug] = React.useState(slugFromHash);
  React.useEffect(() => {
    const onChange = () => setSlug(slugFromHash());
    addEventListener("hashchange", onChange);
    return () => removeEventListener("hashchange", onChange);
  }, []);
  return slug;
}

function Samples({ entry, phone }: { entry: Entry; phone: boolean }) {
  return (
    <section className={phone ? "flex w-104 max-w-full flex-col gap-3" : "flex flex-col gap-3"}>
      <h2 className="text-sm font-medium text-foreground">Samples</h2>
      {entry.samples.map((s) => (
        <Card key={s.name}>
          <div className="flex flex-col gap-3 p-4">
            <div>
              <div className="text-sm font-medium text-foreground">{s.name}</div>
              {s.note ? <div className="text-xs text-muted">{s.note}</div> : null}
            </div>
            <div>{s.render()}</div>
          </div>
        </Card>
      ))}
    </section>
  );
}

function App() {
  const hash = useHash();
  const entry = entries.find((e) => e.slug === hash) ?? entries[0];
  const [theme, setTheme] = React.useState<Theme>("light");
  const [width, setWidth] = React.useState<Width>("desktop");

  React.useEffect(() => {
    if (theme === "light") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
  }, [theme]);
  React.useEffect(() => {
    if (entry) document.title = `${entry.title} · 8GN1 catalogue`;
  }, [entry]);

  if (!entry) {
    return <p className="p-6 text-sm text-foreground-2">No component has both a samples file and an instructions file yet.</p>;
  }
  const phone = width === "phone";

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col md:flex-row">
      <nav aria-label="Components" className="hidden w-52 shrink-0 flex-col gap-0.5 border-r border-border p-4 md:flex">
        <div className="mb-2 font-display text-base font-bold text-foreground">8GN1</div>
        <div className="mb-1 text-xs text-muted">
          {entries.length} component{entries.length === 1 ? "" : "s"}
        </div>
        {entries.map((e) => (
          <Button key={e.slug} asChild variant={e.slug === entry.slug ? "secondary" : "ghost"} size="lg" className="justify-start">
            <a href={`#${e.slug}`} aria-current={e.slug === entry.slug ? "page" : undefined}>
              {e.title}
            </a>
          </Button>
        ))}
      </nav>

      <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-6">
        <header className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 md:hidden">
            <div className="font-display text-base font-bold text-foreground">8GN1</div>
            <Select aria-label="Component" value={entry.slug} onChange={(e) => (location.hash = e.target.value)}>
              {entries.map((e) => (
                <option key={e.slug} value={e.slug}>
                  {e.title}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-foreground">{entry.title}</h1>
            <p className="text-sm text-foreground-2">{entry.purpose}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <SegmentedControl aria-label="Theme">
              {THEMES.map((t) => (
                <SegmentedButton key={t} active={theme === t} onClick={() => setTheme(t)}>
                  {label(t)}
                </SegmentedButton>
              ))}
            </SegmentedControl>
            <SegmentedControl aria-label="Width">
              {WIDTHS.map((w) => (
                <SegmentedButton key={w.key} active={width === w.key} onClick={() => setWidth(w.key)}>
                  {w.label}
                </SegmentedButton>
              ))}
            </SegmentedControl>
          </div>
        </header>

        <Samples entry={entry} phone={phone} />

        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-medium text-foreground">Instructions for agents</h2>
          <Card>
            <div className="overflow-x-auto p-4">
              <Markdown>{entry.instructions}</Markdown>
            </div>
          </Card>
        </section>

        <footer className="pb-6 text-xs text-muted">
          These are the real components, theme and fonts. The phone width narrows the samples to 390 pixels; parts that react to the real window size are best checked by narrowing the window itself.
        </footer>
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
