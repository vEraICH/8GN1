// One component's page: its samples on show, then its instructions as an article, with a rail of what is on the page.
import * as React from "react";
import { Code, Words, useMounted, type Entry, type Sample, type Theme } from "./shared";
import { Hint, SegmentedButton, SegmentedControl, TooltipProvider } from "../ui";
import type { Host } from "./chrome";
import { groupOf, groups, ordered } from "./groups";
import { OnThisPage, type Place } from "./on-this-page";
import { Phone } from "./phone";

/** A sample's name as words: "iconOnly" is "Icon only". Its code, one press away, has the name as it is written. */
const inWords = (name: string) => {
  const words = name.replace(/([a-z])([A-Z0-9])/g, "$1 $2").toLowerCase();
  return words[0]!.toUpperCase() + words.slice(1);
};
const placeOf = (name: string) => `sample-${name}`;

/** The instructions cut at their headings, each with an address on the page. "Samples" is the name of the part above, so the list here has a longer one. */
const partsOf = (instructions: string) =>
  instructions
    // The page's own title and purpose are already shown large above; the article starts at "Use when".
    .replace(/^# .+\n+/, "")
    .replace(/^## Purpose\s+[^\n]+\n+/m, "")
    // Words above the first heading stand first, with no heading of their own.
    .replace(/^(?!## )(?=\S)/, "## \n")
    .split(/^## /m)
    .filter((part) => part.trim())
    .map((part) => {
      const [title = "", ...body] = part.split("\n");
      const name = title.trim() === "Samples" ? "List of samples" : title.trim();
      return { title: name, id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "first", body: body.join("\n").trim() };
    });

function Show({ entry, sample, phone, theme, host }: { entry: Entry; sample: Sample; phone: boolean; theme: Theme; host: Host }) {
  const mounted = useMounted();
  const name = inWords(sample.name);
  return (
    <div className="x-sample x-reveal" id={placeOf(sample.name)}>
      <h3>{name}</h3>
      <p>{sample.note}</p>
      {phone ? (
        <Phone title={`${entry.title}, ${name}, at phone width`} src={host.frameSrc(entry.slug, sample.name, theme)} />
      ) : (
        <div className="x-show-live">{mounted ? <div>{sample.render()}</div> : null}</div>
      )}
      <details className="x-codebox">
        <summary>Show the code</summary>
        <Code lang="tsx" text={sample.code} what={`the code of ${entry.title}, ${name}`} />
      </details>
    </div>
  );
}

const Icon = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

/** The width that the samples are shown at. The buttons are icons; the word is there for a screen reader, for an agent
    and for a pointer that rests on one. */
function Widths({ phone, setPhone }: { phone: boolean; setPhone: (phone: boolean) => void }) {
  return (
    <TooltipProvider>
      <SegmentedControl aria-label="Width of the samples">
        <Hint label="Desktop">
          <SegmentedButton active={!phone} onClick={() => setPhone(false)}>
            <Icon>
              <rect x="3" y="4.5" width="18" height="12" rx="2" />
              <path d="M9 20h6M12 16.5V20" />
            </Icon>
            <span className="sr-only">Desktop</span>
          </SegmentedButton>
        </Hint>
        <Hint label="Phone">
          <SegmentedButton active={phone} onClick={() => setPhone(true)}>
            <Icon>
              <rect x="7" y="3" width="10" height="18" rx="2.5" />
              <path d="M11 18h2" />
            </Icon>
            <span className="sr-only">Phone</span>
          </SegmentedButton>
        </Hint>
      </SegmentedControl>
    </TooltipProvider>
  );
}

export function ComponentPage({ entry, host, theme }: { entry: Entry; host: Host; theme: Theme }) {
  const [phone, setPhone] = React.useState(false);
  const at = ordered.indexOf(entry);
  const previous = ordered[at - 1];
  const next = ordered[at + 1];
  const group = groupOf(entry.slug);
  const parts = partsOf(entry.instructions);
  const places: Place[] = [
    { id: "samples", title: "Samples", inside: entry.samples.map((sample) => ({ id: placeOf(sample.name), title: inWords(sample.name) })) },
    { id: "instructions", title: "Instructions", inside: parts.filter(({ title }) => title).map(({ id, title }) => ({ id, title })) },
  ];
  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={group ? host.href({ kind: "group", slug: group.slug }) : host.href({ kind: "components" })}>
          {group?.name ?? "Components"}
        </a>
        <h1 className="x-h1">{entry.title}</h1>
        <p className="x-lede">{entry.purpose}</p>
      </div>
      <div className="x-sub">
        <div className="x-wrap x-sub-in">
          <b className="x-sub-name">{entry.title}</b>
          <div className="x-anchors">
            <a href="#samples" onClick={(e) => (e.preventDefault(), document.getElementById("samples")?.scrollIntoView())}>
              Samples
            </a>
            <a href="#instructions" onClick={(e) => (e.preventDefault(), document.getElementById("instructions")?.scrollIntoView())}>
              Instructions
            </a>
          </div>
          <Widths phone={phone} setPhone={setPhone} />
        </div>
      </div>
      <div className="x-wrap x-body">
        <nav className="x-rail" aria-label="Components">
          {groups.map((group) => (
            <React.Fragment key={group.name}>
              <span className="x-rail-name">{group.name}</span>
              {group.entries.map((e) => (
                <a key={e.slug} href={host.href({ kind: "component", slug: e.slug })} aria-current={e.slug === entry.slug ? "page" : undefined}>
                  {e.title}
                </a>
              ))}
            </React.Fragment>
          ))}
        </nav>
        <div>
          <section id="samples" aria-label="Samples">
            <h2 className="x-sect">Samples</h2>
            <div className="x-samples">
              {entry.samples.map((sample) => (
                <Show key={sample.name} entry={entry} sample={sample} phone={phone} theme={theme} host={host} />
              ))}
            </div>
          </section>
          <section id="instructions" className="x-article" aria-label="Instructions">
            <h2 className="x-sect">Instructions for agents</h2>
            {parts.map((part) => (
              <section key={part.id} id={part.id} className="x-part">
                {part.title ? <h3>{part.title}</h3> : null}
                <Words>{part.body}</Words>
              </section>
            ))}
          </section>
          <div className="x-next">
            {previous ? (
              <a href={host.href({ kind: "component", slug: previous.slug })}>
                <span>Previous</span>
                <b>{previous.title}</b>
              </a>
            ) : (
              <span />
            )}
            {next ? (
              <a className="r" href={host.href({ kind: "component", slug: next.slug })}>
                <span>Next</span>
                <b>{next.title}</b>
              </a>
            ) : null}
          </div>
        </div>
        <OnThisPage places={places} host={host} />
      </div>
    </main>
  );
}
