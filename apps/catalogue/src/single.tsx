// The whole catalogue as one page, for places that can show only a single page (a private preview).
// The real site is built by Astro from the same parts; see src/pages. Addresses here are plain names
// after the #: a section of the first page ("components"), "c-button", "g-forms", "get-started",
// "manifesto", and "frame-dark-button--variants" for the phone-width frame.
import * as React from "react";
import { createRoot } from "react-dom/client";
import "./catalogue.css";
import "./site/site.css";
import type { Host, Route } from "./site/chrome";
import { Frame } from "./site/shared";
import { Shell } from "./site/Site";

/** Pages whose own name is already a section of the first page. */
const NAMES: Partial<Record<Route["kind"], string>> = { agents: "for-agents", checker: "the-checker", components: "all-components", rules: "rule-book", upgrade: "upgrade-guide", examples: "example-screens", why: "why-8gn1" };

const read = () => location.hash.replace(/^#/, "");

function routeOf(hash: string): Route {
  const c = /^c-(.+)$/.exec(hash);
  if (c) return { kind: "component", slug: c[1]! };
  const g = /^g-(.+)$/.exec(hash);
  if (g) return { kind: "group", slug: g[1]! };
  if (hash === "get-started") return { kind: "start" };
  if (hash === "move") return { kind: "move" };
  if (hash === "manifesto") return { kind: "manifesto" };
  if (hash === "harness") return { kind: "harness" };
  if (hash === "foundations") return { kind: "foundations" };
  if (hash === "blocks") return { kind: "blocks" };
  if (hash === "plugins") return { kind: "plugins" };
  if (hash === "mcp") return { kind: "mcp" };
  if (hash === "for-agents") return { kind: "agents" };
  if (hash === "the-checker") return { kind: "checker" };
  if (hash === "all-components") return { kind: "components" };
  if (hash === "rule-book") return { kind: "rules" };
  if (hash === "upgrade-guide") return { kind: "upgrade" };
  if (hash === "example-screens") return { kind: "examples" };
  if (hash === "why-8gn1" || hash === "8gn1-or-shadcn") return { kind: "why" };
  if (hash === "theming") return { kind: "theming" };
  if (hash === "releases") return { kind: "releases" };
  if (hash === "accessibility") return { kind: "accessibility" };
  return { kind: "home", section: hash && hash !== "top" ? hash : undefined };
}

function App() {
  const [hash, setHash] = React.useState(read);
  React.useEffect(() => {
    const onChange = () => setHash(read());
    addEventListener("hashchange", onChange);
    return () => removeEventListener("hashchange", onChange);
  }, []);
  const route = routeOf(hash);
  React.useEffect(() => {
    if (route.kind === "home" && route.section) document.getElementById(route.section)?.scrollIntoView();
    else if (hash === "8gn1-or-shadcn") document.getElementById("shadcn")?.scrollIntoView();
    else scrollTo(0, 0);
  }, [hash]);
  if (hash.startsWith("frame-")) return <Frame />;
  const host: Host = {
    route,
    oneFile: true,
    href: (to) => (to.kind === "component" ? `#c-${to.slug}` : to.kind === "group" ? `#g-${to.slug}` : to.kind === "start" ? "#get-started" : to.kind === "home" ? `#${to.section ?? "top"}` : `#${NAMES[to.kind] ?? to.kind}`),
    frameSrc: (s, sample, theme) => `index.html#frame-${theme}-${s}--${sample}`,
  };
  return <Shell host={host} />;
}

createRoot(document.getElementById("root")!).render(<App />);
