// The first page: what 8GN1 is, shown with the real components.
import * as React from "react";
import { Bookings } from "../examples/bookings";
import { SegmentedButton, SegmentedControl, ToasterProvider, TooltipProvider } from "../ui";
import { Code, Live, entries, type Theme } from "./shared";
import { Checker } from "./checker";
import { NPM, REPO, type Host } from "./chrome";
import { Falling } from "./falling";
import { groups } from "./groups";
import { HarnessPlayer } from "./harness-stage";
import { still, usePlays } from "./motion";
import { releases } from "./record";
import { ACCENTS } from "./theming-text";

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

/** A whole screen at work: the first of the Example Screens, the same component as on that page. Its rows are set
    down one after another, each once. From the first touch on nothing falls any more, so a list that is narrowed
    answers at once. */
function Stage({ host }: { host: Host }) {
  const [used, setUsed] = React.useState(false);
  const use = () => setUsed(true);
  return (
    <>
      <h2 className="sr-only">A screen at work</h2>
      <div className="x-stage x-plays" data-share="0.12" data-used={used || undefined} onPointerDownCapture={use} onFocusCapture={use}>
        <div className="x-stage-bar" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div className="x-stage-screen">
          <div>
            <Bookings />
          </div>
        </div>
      </div>
      <p className="x-stage-says">
        Every part of this screen comes from 8GN1. Search it, narrow the list, or open a row’s actions.{" "}
        <a className="x-more" href={host.href({ kind: "examples" })}>
          More example screens
        </a>
      </p>
    </>
  );
}

const INSTALL = "npm install @8gn1/ui";
/** The newest version that is out, read from the page Releases. */
const newest = releases[0]!.version;

/** The three steps of getting started, each with something to copy. */
const FIRST_STEPS = [
  { title: "Install the package", says: "The components, their instruction files and the checker come together.", what: "the install command", lang: "sh", code: INSTALL },
  { title: "Import the theme", says: "In one of your CSS files, after Tailwind. That is all the styling set-up there is.", what: "the two import lines", lang: "css", code: '@import "tailwindcss";\n@import "@8gn1/ui/styles/theme.css";' },
  { title: "Point your agent at the index", says: "One file lists every component, where its rules are and how to check the work.", what: "the path of the index", code: "node_modules/@8gn1/ui/dist/components/index.md" },
];

export function Landing({ host, theme, setTheme }: { host: Host; theme: Theme; setTheme: (theme: Theme) => void }) {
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
    <ToasterProvider>
      <main ref={main}>
        <Falling />
        <section className="x-hero" data-fall="hero">
          <div className="x-wrap">
            <p className="x-eyebrow">
              8GN1 · an agent-first design system for React, with its <a href={host.href({ kind: "harness" })}>design harness</a>
            </p>
            <h1 className="x-h1">
              What <span className="x-grad">tomorrow</span> <span className="x-whole">is built on.</span>
            </h1>
            <p className="x-lede">Components an AI agent can use correctly at once. Each one comes with samples that are tested, rules written for agents, and a checker that speaks up before a person has to.</p>
            <div className="x-cta">
              <a className="x-pill" href={host.href({ kind: "start" })}>
                Get Started
              </a>
              <a className="x-more" href={host.href({ kind: "home", section: "components" })}>
                Browse the components
              </a>
            </div>
            <div className="x-install">
              <Code lang="sh" text={INSTALL} what="the command that installs 8GN1" />
              <p>
                Version {newest}
                <a href={host.href({ kind: "releases" })}>What changed</a>
                <a href={NPM}>npm</a>
              </p>
            </div>
            <TooltipProvider>
              <Stage host={host} />
            </TooltipProvider>
          </div>
        </section>

        <section className="x-band alt" id="design-harness">
          <div className="x-wrap">
            <div className="x-head x-middle">
              <p className="x-eyebrow">The design harness</p>
              <h2 className="x-h2">
                Your agent has a harness. <span className="x-sentence">Your design system should too.</span>
              </h2>
              <p className="x-lede">A design harness is what lets an agent use a design system well: guides before it builds, checks while it builds, and proofs that it works. 8GN1 ships with one.</p>
            </div>
            <div className="x-grand">
              <HarnessPlayer />
            </div>
            <p className="x-after x-middle">
              <a className="x-more" href={host.href({ kind: "harness" })}>
                What a design harness is, in full
              </a>
            </p>
          </div>
        </section>

        <section className="x-band" id="agents" data-fall="agents">
          <div className="x-wrap x-split">
            <div>
              <p className="x-eyebrow">For Agents</p>
              <h2 className="x-h2">Every component arrives with its rules.</h2>
              <p className="x-lede">
                Each one ships an instruction file in the package: what it is for, when to use it, when not to, its options and its rules. An agent reads the file and builds the screen. It does not
                have to guess from the code.
              </p>
              <p className="x-after">
                <a className="x-more" href={host.href({ kind: "agents" })}>
                  Everything an agent can read
                </a>
              </p>
              <p className="x-after">
                <a className="x-more" href={host.href({ kind: "rules" })}>
                  The Rule Book, for every screen
                </a>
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
              <p className="x-eyebrow">Checker</p>
              <h2 className="x-h2">A broken rule is reported, with where to read it.</h2>
              <p className="x-lede">One command checks the code an agent wrote against the rules. The message names the file and the rule number, so the agent can open it, read it and fix the code by itself.</p>
              <p className="x-after">
                <a className="x-more" href={host.href({ kind: "checker" })}>
                  Everything it checks
                </a>
              </p>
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
              <Tile host={host} wide="w3" slug="button" name="sizes" />
              <Tile host={host} wide="w3" slug="switch" name="offAndOn" big />
              <Tile host={host} wide="w3" slug="avatar-stack" name="overflow" big />
              <Tile host={host} wide="w3" slug="segmented" name="threeChoices" />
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
              <div className="x-modes">
                <SegmentedControl aria-label="Theme">
                  <SegmentedButton active={theme === "light"} onClick={() => setTheme("light")}>
                    Light
                  </SegmentedButton>
                  <SegmentedButton active={theme === "dark"} onClick={() => setTheme("dark")}>
                    Dark
                  </SegmentedButton>
                </SegmentedControl>
              </div>
              <p className="x-after">
                <a className="x-more" href={host.href({ kind: "theming" })}>
                  Set your own colour
                </a>
              </p>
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
              <p className="x-lede">Works with any React framework. The newest version is {newest}.</p>
              <p className="x-after">
                <a className="x-more" href={host.href({ kind: "start" })}>
                  Get Started, in full
                </a>
              </p>
            </div>
            <div className="x-steps">
              {FIRST_STEPS.map((step, i) => (
                <div key={step.title} className="x-panel x-step x-plays">
                  <span className="x-count n">{i + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.says}</p>
                  <Code lang={step.lang} text={step.code} what={step.what} />
                </div>
              ))}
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
                  <a href={host.href({ kind: "group", slug: group.slug })}>{group.name}</a>{" "}
                  <span className="x-count">
                    {group.entries.length}
                    <span className="sr-only"> components</span>
                  </span>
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
            <p className="x-list-end">
              Needed a component and did not find it?{" "}
              <a className="x-more" href={`${REPO}/issues`}>
                Say so on GitHub
              </a>
            </p>
          </div>
        </section>
      </main>
    </ToasterProvider>
  );
}
