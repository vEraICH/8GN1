// What a page mounts: the top bar, one page, the footer. The page around it says how addresses are written.
import * as React from "react";
import { Footer, Nav, type Host, type Route } from "./chrome";
import { AgentsPage } from "./agents";
import { AllPage } from "./all";
import { BlocksPage } from "./blocks";
import { CheckerPage } from "./checker-page";
import { ComponentPage } from "./component";
import { ExamplesPage } from "./examples";
import { FoundationsPage } from "./foundations";
import { GroupPage } from "./group";
import { groups } from "./groups";
import { Landing } from "./landing";
import { AccessibilityPage, HarnessPage, ManifestoPage, MovePage, StartPage } from "./pages";
import { Early } from "./early";
import { PluginsPage } from "./plugins";
import { ReleasesPage } from "./releases";
import { RulesPage } from "./rule-book";
import { SoonPage } from "./soon";
import { ThemingPage } from "./theming";
import { UpgradePage } from "./upgrade";
import { entries, useTheme, type Theme } from "./shared";
import { WhyPage } from "./why";

export function Shell({ host }: { host: Host }) {
  const [theme, setTheme] = useTheme();
  const content = React.useRef<HTMLDivElement>(null);
  const { route } = host;
  const entry = route.kind === "component" ? entries.find((e) => e.slug === route.slug) : undefined;
  const group = route.kind === "group" ? groups.find((g) => g.slug === route.slug) : undefined;
  return (
    <div className={entry ? "x-site wide" : "x-site"}>
      <a
        className="x-skip"
        href="#content"
        onClick={(e) => {
          // In the preview an address after the # is a page, so the place is reached by hand.
          e.preventDefault();
          content.current?.focus();
          content.current?.scrollIntoView();
        }}
      >
        Skip to the content
      </a>
      <Nav host={host} theme={theme} setTheme={setTheme} />
      {route.kind === "home" ? <Early host={host} /> : null}
      <div id="content" ref={content} tabIndex={-1}>
        {entry ? (
          <ComponentPage key={entry.slug} entry={entry} host={host} theme={theme} />
        ) : group ? (
          <GroupPage key={group.slug} group={group} host={host} />
        ) : route.kind === "start" ? (
          <StartPage host={host} />
        ) : route.kind === "move" ? (
          <MovePage host={host} />
        ) : route.kind === "manifesto" ? (
          <ManifestoPage host={host} />
        ) : route.kind === "harness" ? (
          <HarnessPage host={host} />
        ) : route.kind === "blocks" ? (
          <BlocksPage host={host} />
        ) : route.kind === "plugins" ? (
          <PluginsPage host={host} />
        ) : route.kind === "foundations" ? (
          <FoundationsPage host={host} />
        ) : route.kind === "mcp" ? (
          <SoonPage page={route.kind} host={host} />
        ) : route.kind === "components" ? (
          <AllPage host={host} />
        ) : route.kind === "why" ? (
          <WhyPage host={host} />
        ) : route.kind === "checker" ? (
          <CheckerPage host={host} />
        ) : route.kind === "theming" ? (
          <ThemingPage host={host} theme={theme} setTheme={setTheme} />
        ) : route.kind === "rules" ? (
          <RulesPage host={host} />
        ) : route.kind === "upgrade" ? (
          <UpgradePage host={host} />
        ) : route.kind === "examples" ? (
          <ExamplesPage host={host} />
        ) : route.kind === "agents" ? (
          <AgentsPage host={host} />
        ) : route.kind === "releases" ? (
          <ReleasesPage host={host} />
        ) : route.kind === "accessibility" ? (
          <AccessibilityPage host={host} />
        ) : (
          <Landing host={host} theme={theme} setTheme={setTheme} />
        )}
      </div>
      <Footer host={host} />
    </div>
  );
}

export interface SiteProps {
  page: "home" | "component" | "group" | "start" | "move" | "manifesto" | "harness" | "foundations" | "blocks" | "plugins" | "mcp" | "agents" | "releases" | "accessibility" | "checker" | "theming" | "components" | "rules" | "upgrade" | "examples" | "why";
  slug?: string;
  /** The site's base address, ending in a slash. */
  base: string;
}

/** For the static site: every page has a real address under `base`. */
export function Site({ page, slug, base }: SiteProps) {
  const route: Route = page === "component" || page === "group" ? { kind: page, slug: slug ?? "" } : { kind: page };
  const host: Host = {
    route,
    href: (to) =>
      to.kind === "component" ? `${base}components/${to.slug}/` : to.kind === "group" ? `${base}groups/${to.slug}/` : to.kind === "home" ? `${base}${to.section ? `#${to.section}` : ""}` : `${base}${to.kind}/`,
    frameSrc: (s: string, sample: string, theme: Theme) => `${base}frame/#${theme}-${s}--${sample}`,
  };
  return <Shell host={host} />;
}
