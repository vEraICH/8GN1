// The frame every page of the catalogue shares: the top bar, the jump-to box and the footer.
import * as React from "react";
import { groupOf } from "./groups";
import { entries, type Theme } from "./shared";

export type Route = { kind: "home"; section?: string } | { kind: "component"; slug: string } | { kind: "group"; slug: string } | { kind: "start" } | { kind: "move" } | { kind: "manifesto" } | { kind: "harness" } | { kind: "foundations" } | { kind: "blocks" } | { kind: "plugins" };
export interface Host {
  route: Route;
  href: (route: Route) => string;
  frameSrc: (slug: string, sample: string, theme: Theme) => string;
}

export const REPO = "https://github.com/vEraICH/8GN1";

/** The icon, drawn in the page so its ink follows the text colour and its dot the accent.
    The same shapes as assets/brand/mark.svg: change both together. */
function Mark() {
  return (
    <svg className="x-mark-icon" viewBox="0 0 96 96" aria-hidden="true">
      <rect x="30.5" y="20.5" width="23" height="22" rx="10" fill="none" stroke="currentColor" strokeWidth="7" />
      <rect x="22" y="49" width="40" height="32" rx="15" fill="currentColor" />
      <rect x="69" y="33" width="6" height="32" rx="3" fill="currentColor" />
      <rect x="58" y="55" width="19" height="10" rx="5" fill="currentColor" />
      <circle cx="72" cy="22" r="7.5" fill="var(--x-mark-dot)" />
    </svg>
  );
}

const Sun = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);
const Moon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z" />
  </svg>
);

function Palette({ host, close }: { host: Host; close: () => void }) {
  const [query, setQuery] = React.useState("");
  const [at, setAt] = React.useState(0);
  const q = query.trim().toLowerCase();
  const found = entries.filter((e) => !q || e.title.toLowerCase().includes(q) || e.purpose.toLowerCase().includes(q));
  const on = Math.min(at, Math.max(found.length - 1, 0));
  // The chosen row stays in view when the arrow keys move past the edge of the list.
  const list = React.useRef<HTMLUListElement>(null);
  React.useEffect(() => {
    list.current?.querySelector("li.on")?.scrollIntoView({ block: "nearest" });
  }, [on, query]);
  return (
    <div
      className="x-pal"
      role="dialog"
      aria-modal="true"
      aria-label="Find a component"
      onClick={(e) => e.target === e.currentTarget && close()}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
        else if (e.key === "ArrowDown") (e.preventDefault(), setAt(Math.min(on + 1, found.length - 1)));
        else if (e.key === "ArrowUp") (e.preventDefault(), setAt(Math.max(on - 1, 0)));
        else if (e.key === "Enter" && found[on]) {
          location.href = host.href({ kind: "component", slug: found[on].slug });
          close();
        }
      }}
    >
      <div className="x-pal-box">
        <input
          autoFocus
          aria-label="Find a component"
          placeholder="Find a component"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setAt(0);
          }}
        />
        {found.length === 0 ? (
          <div className="none">No component matches.</div>
        ) : (
          <ul ref={list}>
            {found.map((e, i) => (
              <li key={e.slug} className={i === on ? "on" : undefined}>
                <a href={host.href({ kind: "component", slug: e.slug })} onClick={close}>
                  {e.title}
                  <span>{groupOf(e.slug)?.name}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function Nav({ host, theme, setTheme }: { host: Host; theme: Theme; setTheme: (theme: Theme) => void }) {
  const [finding, setFinding] = React.useState(false);
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setFinding((v) => !v);
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  const home = (section?: string) => host.href({ kind: "home", section });
  return (
    <>
      <header className="x-nav">
        <div className="x-wrap x-nav-in">
          <a className="x-mark" href={home()}>
            <Mark />
            8GN1
          </a>
          <nav className="x-links" aria-label="Sections">
            <a href={home("components")}>Components</a>
            <a href={home("agents")}>For agents</a>
            <a href={home("checker")}>The checker</a>
            <a href={host.href({ kind: "start" })}>Get started</a>
            <a href={REPO}>GitHub</a>
          </nav>
          <div className="x-nav-end">
            <button type="button" className="x-find" onClick={() => setFinding(true)}>
              Find<span> a component</span> <kbd>⌘K</kbd>
            </button>
            <button type="button" className="x-round" aria-label={theme === "dark" ? "Use the light theme" : "Use the dark theme"} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
              {theme === "dark" ? <Sun /> : <Moon />}
            </button>
          </div>
        </div>
      </header>
      {finding ? <Palette host={host} close={() => setFinding(false)} /> : null}
    </>
  );
}

export function Footer({ host }: { host: Host }) {
  return (
    <footer className="x-foot">
      <div className="x-wrap">
        <div className="x-foot-top">
          <div>
            <a className="x-mark" href={host.href({ kind: "home" })}>
              <Mark />
              8GN1
            </a>
            <p>An agent-first design system for React, with its design harness. Open source, under the MIT licence.</p>
          </div>
          <nav className="x-foot-links" aria-label="Footer">
            <div>
              <h5>Catalogue</h5>
              <a href={host.href({ kind: "home", section: "components" })}>All components</a>
              <a href={host.href({ kind: "start" })}>Get started</a>
              <a href={host.href({ kind: "blocks" })}>Blocks</a>
              <a href={host.href({ kind: "plugins" })}>Plug-ins</a>
              <a href={host.href({ kind: "foundations" })}>Foundations</a>
            </div>
            <div>
              <h5>Project</h5>
              <a href={REPO}>GitHub</a>
              <a href={host.href({ kind: "manifesto" })}>Manifesto</a>
              <a href={host.href({ kind: "harness" })}>Design harness</a>
              <a href={`${REPO}/blob/main/LICENSE`}>Licence</a>
            </div>
          </nav>
        </div>
        <div className="x-foot-end">
          <span>
            © 2026 8GN1 · by <a href="https://www.vra-lab.tech/authors/vashira/">Vashira Ravipanich</a>
          </span>
          <span>Issues and ideas are welcome on GitHub.</span>
          <span>Visits to this site are counted with Cloudflare Web Analytics. It uses no cookies.</span>
        </div>
      </div>
    </footer>
  );
}
