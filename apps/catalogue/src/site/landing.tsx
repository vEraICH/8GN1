// The first page: what 8GN1 is, shown with the real components.
import * as React from "react";
import { Live, entries } from "./shared";
import { Button } from "../ui";
import { Checker } from "./checker";
import { REPO, type Host } from "./chrome";
import { Falling } from "./falling";
import { groups } from "./groups";
import { still, usePlays } from "./motion";

function Tile({ host, slug, name, wide, big }: { host: Host; slug: string; name: string; wide?: "w3" | "w4"; big?: boolean }) {
  const entry = entries.find((e) => e.slug === slug);
  if (!entry) return null;
  return (
    <div className={`x-tile x-plays ${wide ?? ""} ${big ? "big" : ""}`}>
      <div className="x-tile-live">
        <Live slug={slug} name={name} />
      </div>
      <div className="x-tile-cap">
        <a href={host.href({ kind: "component", slug })}>{entry.title}</a>
        <span>{name}</span>
      </div>
    </div>
  );
}

/** The first rules of a component, read from its own instruction file. */
function rulesOf(slug: string, count: number) {
  const text = entries.find((e) => e.slug === slug)?.instructions ?? "";
  const section = text.split(/^## Rules\s*$/m)[1] ?? "";
  return [...section.matchAll(/^\d+\. \*\*(.+?)\*\*\s*(.*)$/gm)].slice(0, count).map((m) => ({
    lead: m[1]!.replace(/`/g, ""),
    rest: m[2]!.replace(/ If the design insists.*$/, "").replace(/`/g, ""),
  }));
}

const ACCENTS = [
  { name: "Violet, the default", light: "#6E4FD4", dark: "#7C5CE0" },
  { name: "Blue", light: "#2F6BED", dark: "#4B82F0" },
  { name: "Green", light: "#0F8A68", dark: "#1FA37E" },
  { name: "Ember", light: "#C8501E", dark: "#DC6A38" },
  { name: "Graphite", light: "#33373B", dark: "#6B7278" },
];

/** The window of components at work. Its parts are set down one after another, each once. */
function Stage() {
  return (
    <div className="x-stage x-plays" data-share="0.12">
      <div className="x-stage-bar" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="x-scene">
        <div>
          <p className="x-cap">Table · basic</p>
          <Live slug="table" name="basic" />
        </div>
        <div className="x-stack">
          <div>
            <p className="x-cap">Field · horizontal</p>
            <Live slug="input" name="horizontal" />
          </div>
          <div>
            <p className="x-cap">Button · variants</p>
            <Live slug="button" name="variants" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function Landing({ host, theme }: { host: Host; theme: "light" | "dark" }) {
  const samples = entries.reduce((sum, e) => sum + e.samples.length, 0);
  const [accent, setAccent] = React.useState(0);
  React.useEffect(() => {
    const a = ACCENTS[accent]!;
    if (accent === 0) document.documentElement.style.removeProperty("--brand-accent");
    else document.documentElement.style.setProperty("--brand-accent", theme === "dark" ? a.dark : a.light);
  }, [accent, theme]);
  // When the theme section is reached, the page tries each colour once and comes back to its own.
  const tour = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  const endTour = () => tour.current.forEach(clearTimeout);
  const startTour = () => {
    if (still() || accent !== 0) return;
    tour.current = [1, 2, 3, 0].map((next, i) => setTimeout(() => setAccent(next), 500 + i * 900));
  };
  React.useEffect(() => endTour, []);
  const main = React.useRef<HTMLElement>(null);
  usePlays(main, (name) => name === "theme" && startTour());

  return (
    <main ref={main}>
      <Falling />
      <section className="x-hero" data-fall="hero">
        <div className="x-wrap">
          <p className="x-eyebrow">8GN1 · an agent-first design system for React, with its design harness</p>
          <h1 className="x-h1">
            Right <span className="x-grad">the first time.</span>
          </h1>
          <p className="x-lede">Components an AI agent can use correctly at once. Each one comes with samples that are tested, rules written for agents, and a checker that speaks up before a person has to.</p>
          <div className="x-cta">
            <a className="x-pill" href={host.href({ kind: "home", section: "components" })}>
              Browse the components
            </a>
            <a className="x-more" href={host.href({ kind: "manifesto" })}>
              Read the manifesto
            </a>
            <a className="x-more" href={host.href({ kind: "harness" })}>
              What a design harness is
            </a>
          </div>
          <Stage />
        </div>
      </section>

      <section className="x-band" id="agents" data-fall="agents">
        <div className="x-wrap x-split">
          <div>
            <p className="x-eyebrow">For agents</p>
            <h2 className="x-h2">Every component arrives with its rules.</h2>
            <p className="x-lede">
              Each one ships an instruction file in the package: what it is for, when to use it, when not to, its options and its rules. An agent reads the file and builds the screen. It does not
              have to guess from the code.
            </p>
          </div>
          <div className="x-panel x-doc x-plays">
            <div className="x-doc-live">
              <Live slug="button" name="variants" />
            </div>
            <p className="x-file">node_modules/@8gn1/ui/dist/components/button/button.md</p>
            <ol className="x-rules">
              {rulesOf("button", 4).map((rule) => (
                <li key={rule.lead}>
                  <span>
                    <b>{rule.lead}</b> {rule.rest}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="x-band alt" id="checker" data-fall="checker">
        <div className="x-wrap x-split flip">
          <div>
            <p className="x-eyebrow">The checker</p>
            <h2 className="x-h2">A broken rule is reported, with where to read it.</h2>
            <p className="x-lede">One command checks the code an agent wrote against the rules. The message names the file and the rule number, so the agent can open it, read it and fix the code by itself.</p>
          </div>
          <Checker />
        </div>
      </section>

      <section className="x-band" data-fall="samples">
        <div className="x-wrap">
          <div className="x-head">
            <p className="x-eyebrow">Tested samples</p>
            <h2 className="x-h2">What you see here is what the tests see.</h2>
            <p className="x-lede">Every sample on this site is the real component with the real theme, and the same sample the tests run. Nothing here is a drawing.</p>
          </div>
          <div className="x-bento">
            <Tile host={host} slug="button" name="sizes" />
            <Tile host={host} slug="switch" name="offAndOn" big />
            <Tile host={host} slug="avatar-stack" name="overflow" big />
            <Tile host={host} slug="segmented" name="threeChoices" />
          </div>
          <div className="x-stats">
            <div className="x-stat">
              <b>{entries.length}</b>
              <span>components, each with an instruction file</span>
            </div>
            <div className="x-stat">
              <b>{samples}</b>
              <span>samples, every one tested</span>
            </div>
          </div>
        </div>
      </section>

      <section className="x-band alt" data-fall="theme">
        <div className="x-wrap x-split">
          <div>
            <p className="x-eyebrow">Theme</p>
            <h2 className="x-h2">Light, dark, and your own colour.</h2>
            <p className="x-lede">The brand colour is one value. Set it, and every component follows in both themes. Try one: this whole page follows too.</p>
            <div className="x-swatches" role="group" aria-label="Brand colour">
              {ACCENTS.map((a, i) => (
                // eslint-disable-next-line 8gn1/no-inline-styles -- each dot shows a colour that is data, not a class
                <button key={a.name} type="button" className="x-swatch" aria-label={a.name} aria-pressed={accent === i} style={{ background: theme === "dark" ? a.dark : a.light }} onClick={() => (endTour(), setAccent(i))} />
              ))}
            </div>
            <p className="x-modes">Use the sun and moon at the top of the page to change the theme.</p>
          </div>
          <div className="x-panel x-show x-plays" data-share="0.5" data-plays="theme">
            <Live slug="button" name="variants" />
            <Live slug="switch" name="offAndOn" />
            <Live slug="progress" name="progress" />
            <Live slug="tabs" name="basic" />
          </div>
        </div>
      </section>

      <section className="x-band" id="how-to-start" data-fall="start">
        <div className="x-wrap">
          <div className="x-head">
            <p className="x-eyebrow">Start</p>
            <h2 className="x-h2">Three steps.</h2>
            <p className="x-lede">Works with any React framework. From version 0.1.0.</p>
            <p className="x-after">
              <a className="x-more" href={host.href({ kind: "start" })}>
                Get started, in full
              </a>
            </p>
          </div>
          <div className="x-steps">
            <div className="x-panel x-step x-plays">
              <span className="n">1</span>
              <h3>Install the package</h3>
              <p>The components, their instruction files and the checker come together.</p>
              <pre>npm install @8gn1/ui</pre>
            </div>
            <div className="x-panel x-step x-plays">
              <span className="n">2</span>
              <h3>Import the theme</h3>
              <p>In one of your CSS files, after Tailwind. That is all the styling set-up there is.</p>
              <pre>{'@import "tailwindcss";\n@import "@8gn1/ui/styles/theme.css";'}</pre>
            </div>
            <div className="x-panel x-step x-plays">
              <span className="n">3</span>
              <h3>Point your agent at the index</h3>
              <p>One file lists every component, where its rules are and how to check the work.</p>
              <pre>{"node_modules/@8gn1/ui/dist/\n  components/index.md"}</pre>
            </div>
          </div>
        </div>
      </section>

      <section className="x-band alt" id="components" data-fall="components">
        <div className="x-wrap">
          <div className="x-head">
            <p className="x-eyebrow">Components</p>
            <h2 className="x-h2">{entries.length} components, in {groups.length} groups.</h2>
          </div>
          {groups.map((group) => (
            <div key={group.name} className="x-group">
              <h3 className="x-group-name">
                <a href={host.href({ kind: "group", slug: group.slug })}>{group.name}</a> <span>{group.entries.length}</span>
              </h3>
              <div className="x-index">
                {group.entries.map((e) => (
                  <a key={e.slug} href={host.href({ kind: "component", slug: e.slug })}>
                    <b>{e.title}</b>
                    <span>{e.purpose}</span>
                  </a>
                ))}
              </div>
            </div>
          ))}
          <div className="x-cta">
            <Button asChild variant="secondary" size="lg">
              <a href={REPO}>Open the project on GitHub</a>
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
