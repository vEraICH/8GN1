// The frame every page of the catalogue shares: the top bar, the jump-to box and the footer.
import * as React from "react";
import { Away } from "./away";
import { groupOf } from "./groups";
import { entries, type Theme } from "./shared";
import { useWave } from "./wave";
import { SITE } from "./agent-files";

export type Route = { kind: "home"; section?: string } | { kind: "component"; slug: string } | { kind: "group"; slug: string } | { kind: "start" } | { kind: "move" } | { kind: "manifesto" } | { kind: "harness" } | { kind: "foundations" } | { kind: "blocks" } | { kind: "plugins" } | { kind: "mcp" } | { kind: "agents" } | { kind: "releases" } | { kind: "accessibility" } | { kind: "checker" } | { kind: "theming" } | { kind: "components" } | { kind: "rules" } | { kind: "upgrade" } | { kind: "examples" } | { kind: "why" };
export interface Host {
  route: Route;
  href: (route: Route) => string;
  frameSrc: (slug: string, sample: string, theme: Theme) => string;
  /** In the preview that is one file, what stands after the # is a page. A place on a page is then reached by hand. */
  oneFile?: boolean;
}

export const REPO = "https://github.com/vEraICH/8GN1";
export const NPM = "https://www.npmjs.com/package/@8gn1/ui";

/** The icon, drawn in the page so its ink follows the text colour and its dot the accent.
    The same shapes as assets/brand/mark.svg: change both together. */
function Mark({ icon }: { icon?: React.Ref<SVGSVGElement> }) {
  return (
    <svg ref={icon} className="x-mark-icon" viewBox="0 0 96 96" aria-hidden="true">
      <rect x="30.5" y="20.5" width="23" height="22" rx="10" fill="none" stroke="currentColor" strokeWidth="7" />
      <rect x="22" y="49" width="40" height="32" rx="15" fill="currentColor" />
      <g className="x-mark-arm">
        <rect x="58" y="55" width="19" height="10" rx="5" fill="currentColor" />
        <g className="x-mark-brush">
          <rect x="69" y="33" width="6" height="32" rx="3" fill="currentColor" />
          <circle cx="72" cy="22" r="7.5" fill="var(--x-mark-dot)" />
        </g>
      </g>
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

const Lines = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d="M4 8.5h16M4 15.5h16" />
  </svg>
);
const Cross = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

/** Opens the browser's own dialog: the page behind it is out of reach, Escape closes it, and the focus goes
    back to where it was. Closed before it leaves the page, because only then does the browser give the focus back. */
function useOpen() {
  const box = React.useRef<HTMLDialogElement>(null);
  React.useLayoutEffect(() => {
    const dialog = box.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return box;
}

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
    <dialog
      ref={useOpen()}
      className="x-pal"
      aria-label="Find a component"
      onClose={close}
      onClick={(e) => e.target === e.currentTarget && close()}
      onKeyDown={(e) => {
        if (e.key === "ArrowDown") (e.preventDefault(), setAt(Math.min(on + 1, found.length - 1)));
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
          role="combobox"
          aria-expanded="true"
          aria-controls="x-pal-list"
          aria-activedescendant={found[on] ? `x-pal-${found[on].slug}` : undefined}
          aria-label="Find a component"
          placeholder="Find a component"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setAt(0);
          }}
        />
        {found.length === 0 ? <div className="none">No component matches.</div> : null}
        <ul ref={list} id="x-pal-list" role="listbox" aria-label="Components" hidden={found.length === 0}>
          {found.map((e, i) => (
            <li key={e.slug} id={`x-pal-${e.slug}`} role="option" aria-selected={i === on} className={i === on ? "on" : undefined}>
              <a href={host.href({ kind: "component", slug: e.slug })} tabIndex={-1} onClick={close}>
                {e.title}
                <span>{groupOf(e.slug)?.name}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  );
}

/** Every page of the site, for a screen too narrow for the links in the top bar. */
function Menu({ host, close }: { host: Host; close: () => void }) {
  const home = (section: string) => host.href({ kind: "home", section });
  const links: [name: string, href: string, tag?: string][][] = [
    [
      ["Get Started", host.href({ kind: "start" })],
      ["Components", host.href({ kind: "components" })],
      ["Why 8GN1\u00a0?", host.href({ kind: "why" })],
      ["Design Harness", host.href({ kind: "harness" })],
      ["For Agents", host.href({ kind: "agents" })],
      ["Checker", host.href({ kind: "checker" })],
    ],
    [
      ["Rule Book", host.href({ kind: "rules" })],
      ["Example Screens", host.href({ kind: "examples" })],
      ["Theming", host.href({ kind: "theming" })],
      ["Blocks", host.href({ kind: "blocks" }), "Soon"],
      ["Plug-ins", host.href({ kind: "plugins" }), "Soon"],
      ["Foundations", host.href({ kind: "foundations" }), "Soon"],
      ["MCP Server", host.href({ kind: "mcp" }), "Soon"],
      ["Manifesto", host.href({ kind: "manifesto" })],
      ["Releases", host.href({ kind: "releases" })],
      ["Upgrade Guide", host.href({ kind: "upgrade" })],
      ["Accessibility", host.href({ kind: "accessibility" })],
      ["GitHub", REPO],
    ],
  ];
  return (
    <dialog ref={useOpen()} className="x-menu" aria-label="Menu" onClose={close}>
      <div className="x-wrap x-nav-in">
        <a className="x-mark" href={host.href({ kind: "home" })} onClick={close}>
          <Mark />
          8GN1
        </a>
        <button type="button" className="x-round" aria-label="Close the menu" onClick={close}>
          <Cross />
        </button>
      </div>
      <nav className="x-wrap" aria-label="Pages">
        {links.map((group, i) => (
          <ul key={i}>
            {group.map(([name, href, tag]) => (
              <li key={name}>
                <a href={href} onClick={close}>
                  {name} {tag ? <small className="x-tag">{tag}</small> : null}
                </a>
              </li>
            ))}
          </ul>
        ))}
      </nav>
    </dialog>
  );
}

/** The keys that open the find box, as this visitor's keyboard writes them. Not known until the page runs. */
function useFindKeys() {
  const [keys, setKeys] = React.useState("");
  React.useEffect(() => setKeys(/mac|iphone|ipad/i.test(navigator.platform) ? "⌘K" : "Ctrl K"), []);
  return keys;
}

export function Nav({ host, theme, setTheme }: { host: Host; theme: Theme; setTheme: (theme: Theme) => void }) {
  const [open, setOpen] = React.useState<"find" | "menu">();
  const keys = useFindKeys();
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((now) => (now === "find" ? undefined : "find"));
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  const close = () => setOpen(undefined);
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
            <a href={host.href({ kind: "components" })}>Components</a>
            <a href={host.href({ kind: "harness" })}>Design Harness</a>
            <a href={host.href({ kind: "agents" })}>For Agents</a>
            <a href={host.href({ kind: "checker" })}>Checker</a>
            <a href={host.href({ kind: "start" })}>Get Started</a>
            <Away href={REPO}>GitHub</Away>
          </nav>
          <div className="x-nav-end">
            <button type="button" className="x-find" aria-label="Find a component" aria-keyshortcuts="Meta+K Control+K" onClick={() => setOpen("find")}>
              <b>
                Find<span> a component</span>
              </b>
              <kbd>{keys}</kbd>
            </button>
            <button type="button" className="x-round" aria-label={theme === "dark" ? "Use the light theme" : "Use the dark theme"} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
              {theme === "dark" ? <Sun /> : <Moon />}
            </button>
            <button type="button" className="x-round x-burger" aria-label="Open the menu" aria-haspopup="dialog" onClick={() => setOpen("menu")}>
              <Lines />
            </button>
          </div>
        </div>
      </header>
      {open === "find" ? <Palette host={host} close={close} /> : null}
      {open === "menu" ? <Menu host={host} close={close} /> : null}
    </>
  );
}

/** Where the whole site stands as plain text. The preview that is one file has no copy of its own. */
export const textOf = (host: Host) => (host.oneFile ? SITE : host.href({ kind: "home" })) + "llms.txt";

export function Footer({ host }: { host: Host }) {
  const icon = React.useRef<SVGSVGElement>(null);
  useWave(icon);
  return (
    <footer className="x-foot">
      <div className="x-wrap">
        <div className="x-foot-top">
          <div>
            <a className="x-mark" href={host.href({ kind: "home" })}>
              <Mark icon={icon} />
              8GN1
            </a>
            <p>An agent-first design system for React, with its design harness. Open source, under the MIT licence.</p>
          </div>
          <nav className="x-foot-links" aria-label="Footer">
            <div>
              <h5>Build</h5>
              <a href={host.href({ kind: "start" })}>Get Started</a>
              <a href={host.href({ kind: "agents" })}>For Agents</a>
              <a href={textOf(host)}>Site as Text</a>
              <a href={host.href({ kind: "rules" })}>Rule Book</a>
              <a href={host.href({ kind: "checker" })}>Checker</a>
              <a href={host.href({ kind: "theming" })}>Theming</a>
              <a href={host.href({ kind: "upgrade" })}>Upgrade Guide</a>
              <a href={host.href({ kind: "mcp" })}>
                MCP Server <small className="x-tag">Soon</small>
              </a>
            </div>
            <div>
              <h5>Catalogue</h5>
              <a href={host.href({ kind: "components" })}>All Components</a>
              <a href={host.href({ kind: "examples" })}>Example Screens</a>
              <a href={host.href({ kind: "blocks" })}>
                Blocks <small className="x-tag">Soon</small>
              </a>
              <a href={host.href({ kind: "plugins" })}>
                Plug-ins <small className="x-tag">Soon</small>
              </a>
              <a href={host.href({ kind: "foundations" })}>
                Foundations <small className="x-tag">Soon</small>
              </a>
            </div>
            <div>
              <h5>Project</h5>
              <a href={host.href({ kind: "why" })}>Why 8GN1&nbsp;?</a>
              <a href={host.href({ kind: "harness" })}>Design Harness</a>
              <a href={host.href({ kind: "manifesto" })}>Manifesto</a>
              <a href={host.href({ kind: "releases" })}>Releases</a>
              <a href={host.href({ kind: "accessibility" })}>Accessibility</a>
              <Away href={REPO}>GitHub</Away>
              <Away href={NPM}>npm</Away>
              <Away href={`${REPO}/blob/main/LICENSE`}>Licence</Away>
            </div>
          </nav>
        </div>
        <div className="x-foot-end">
          <span>
            © 2026 8GN1 · by <Away href="https://www.vra-lab.tech/authors/vashira/">Vashira Ravipanich</Away>
          </span>
          <span>Issues and ideas are welcome on GitHub.</span>
          <span>Visits to this site are counted with Cloudflare Web Analytics. It uses no cookies.</span>
        </div>
      </div>
    </footer>
  );
}
