// The first page: what 8GN1 is, shown with the real components.
import * as React from "react";
import { FirstTry } from "../examples/first-try";
import { SegmentedButton, SegmentedControl, ToasterProvider, TooltipProvider } from "../ui";
import { Away } from "./away";
import { Code, Live, entries, type Theme } from "./shared";
import { Checker } from "./checker";
import { NPM, REPO, type Host } from "./chrome";
import { Falling, FallsHere } from "./falling";
import { groups } from "./groups";
import { HarnessPlayer } from "./harness-stage";
import { useMore } from "./more";
import { Measured } from "./why";
import { still, usePlays } from "./motion";
import { OpenIn } from "./open-in";
import { newest } from "./record";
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

/** A number as print dots, one for each thing counted. Every number fills a field of the same size, so a larger one has
    a finer grain. The dots grow towards a corner, as they do in the footer's hill. */
function Dots({ count }: { count: number }) {
  const [wide, tall] = [315, 105];
  let rows = 1;
  while (Math.ceil(count / rows) * (tall / rows) > wide) rows++;
  const step = tall / rows;
  return (
    <svg className="x-dots" viewBox={`0 0 ${wide} ${tall}`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        // From the bottom right corner up, then to the left, so that a column that is not full is the last one.
        const x = wide - (Math.floor(i / rows) + 0.5) * step;
        const y = tall - ((i % rows) + 0.5) * step;
        return <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={(step * (0.13 + 0.25 * (0.75 * (x / wide) + 0.25 * (y / tall)))).toFixed(2)} />;
      })}
    </svg>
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

/** A whole screen at work: what an agent built from the words of the box above. Its rows are set
    down one after another, each once. From the first touch on nothing falls any more, so a list that is narrowed
    answers at once. */
function Stage({ host }: { host: Host }) {
  const [used, setUsed] = React.useState(false);
  const use = () => setUsed(true);
  const screen = React.useRef<HTMLDivElement>(null);
  useMore(screen);
  return (
    <>
      <h2 className="sr-only">A screen at work</h2>
      <div className="x-stage x-plays" data-share="0.12" data-used={used || undefined} onPointerDownCapture={use} onFocusCapture={use}>
        <div className="x-stage-bar" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div className="x-stage-screen" ref={screen}>
          <div>
            <FirstTry />
          </div>
        </div>
      </div>
      <p className="x-stage-says">
        An agent built this from “a bookings list with a filter”, in one go, and the checker found nothing to report. Since then we changed only its frame, its text colours and its class names, which are those of today's theme. Try it.{" "}
        <a className="x-more" href={host.href({ kind: "examples" })}>
          More example screens
        </a>
      </p>
    </>
  );
}

const INSTALL = "npm install @8gn1/ui";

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
        <section className="x-hero says">
          <div className="x-wrap">
            <FallsHere name="hero" />
            <p className="x-above">What tomorrow is built on.</p>
            <h1 className="x-h1">
              The design system{" "}
              <span className="x-whole">
                built for <span className="x-grad">agents.</span>
              </span>
            </h1>
            <p className="x-lede">Say what you need. Your agent builds it from real React components, by their rules, and checks its own work.</p>
            <OpenIn host={host} />
            <TooltipProvider>
              <Stage host={host} />
            </TooltipProvider>
          </div>
        </section>

        <section className="x-band alt" id="design-harness">
          <div className="x-wrap">
            <div className="x-head x-middle">
              <p className="x-above">The design harness</p>
              <h2 className="x-h2">
                Your agent has a harness. <span className="x-sentence">Your design system should too.</span>
              </h2>
              <p className="x-lede">A design harness is what lets an agent use a design system well: guides before it builds, checks while it builds, and proofs that it works. 8GN1 ships with one.</p>
              <p className="x-after">
                <a className="x-more" href={host.href({ kind: "harness" })}>
                  What a design harness is, in full
                </a>
              </p>
              <p className="x-reading">
                Further reading, on arXiv: agent harness (<Away href="https://arxiv.org/abs/2606.10106">Macedo, 2026</Away>) and design harness (<Away href="https://arxiv.org/abs/2608.13560">Luo et al., 2026</Away>).
              </p>
            </div>
            <div className="x-grand">
              <HarnessPlayer />
            </div>
          </div>
        </section>

        <section className="x-band x-proof" id="proof">
          <div className="x-wrap">
            <div className="x-head x-middle">
              <p className="x-above">Does it work?</p>
              <h2 className="x-h2">
                Agents stray less <span className="x-sentence">when they know the rules.</span>
              </h2>
              <p className="x-lede">Ten requests, sixty pages. The same agent and the same components, with 8GN1&rsquo;s instructions and without them.</p>
            </div>
            <Measured />
            <p className="x-after">
              <a className="x-more" href={host.href({ kind: "why" })}>
                See what the difference looks like
              </a>
              <a className="x-more" href={host.oneFile ? "#8gn1-or-shadcn" : `${host.href({ kind: "why" })}#shadcn`}>
                8GN1 or shadcn/ui?
              </a>
            </p>
          </div>
        </section>

        <section className="x-band" id="agents">
          <div className="x-wrap x-split">
            <div className="x-said">
              <FallsHere name="agents" />
              <p className="x-above">For Agents</p>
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
              <p className="x-file">
                node_modules/
                <wbr />
                @8gn1/ui/dist/
                <wbr />
                components/button/
                <wbr />
                button.md
              </p>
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

        <section className="x-band alt" id="checker">
          <div className="x-wrap x-split flip">
            <div className="x-said">
              <FallsHere name="checker" />
              <p className="x-above">Checker</p>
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

        <section className="x-band">
          <div className="x-wrap">
            <div className="x-head">
              <FallsHere name="samples" />
              <p className="x-above">Tested samples</p>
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
                <div>
                  <b>{entries.length}</b>
                  <span>components, each with an instruction file</span>
                  <a className="x-more" href={host.href({ kind: "components" })}>
                    All Components
                  </a>
                </div>
                <Dots count={entries.length} />
              </div>
              <div className="x-stat">
                <div>
                  <b>{samples}</b>
                  <span>samples, every one tested</span>
                  <a className="x-more" href={host.href({ kind: "accessibility" })}>
                    What is checked, and how
                  </a>
                </div>
                <Dots count={samples} />
              </div>
            </div>
          </div>
        </section>

        <section className="x-band alt">
          <div className="x-wrap x-split">
            <div className="x-said">
              <FallsHere name="theme" />
              <p className="x-above">Theme</p>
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

        <section className="x-band" id="how-to-start">
          <div className="x-wrap">
            <div className="x-head">
              <FallsHere name="start" />
              <p className="x-above">Install by hand</p>
              <h2 className="x-h2">Rather do it yourself? Three steps.</h2>
              <p className="x-lede">
                Works with any React framework, from React 18.3 and Tailwind CSS 4 on. The newest version is {newest}: <a href={host.href({ kind: "releases" })}>what changed</a>, or see it on <Away href={NPM}>npm</Away>.
              </p>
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

        <section className="x-band alt" id="components">
          <div className="x-wrap">
            <div className="x-head">
              <FallsHere name="components" />
              <p className="x-above">Components</p>
              <h2 className="x-h2">{entries.length} components, in {groups.length} groups.</h2>
            </div>
            <ul className="x-kinds">
              {groups.map((group) => (
                <li key={group.name}>
                  <a href={host.href({ kind: "group", slug: group.slug })}>
                    <b>{group.name}</b>{" "}
                    <span>
                      {group.entries.length} {group.entries.length === 1 ? "component" : "components"}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="x-kinds-all">
              <a className="x-more" href={host.href({ kind: "components" })}>
                All Components
              </a>
            </p>
          </div>
        </section>
      </main>
    </ToasterProvider>
  );
}
