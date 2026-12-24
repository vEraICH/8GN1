// One component's page: its samples on show, then its instructions as an article.
import * as React from "react";
import { useMounted, type Entry, type Sample, type Theme } from "./shared";
import { Button, Markdown, SegmentedButton, SegmentedControl } from "../ui";
import type { Host } from "./chrome";
import { groupOf, groups, ordered } from "./groups";

function Show({ entry, sample, phone, theme, host }: { entry: Entry; sample: Sample; phone: boolean; theme: Theme; host: Host }) {
  const mounted = useMounted();
  const [copied, setCopied] = React.useState(false);
  return (
    <div className="x-sample x-reveal">
      <h3>{sample.name}</h3>
      <p>{sample.note}</p>
      <div className={phone ? "x-show-live phone" : "x-show-live"}>
        {!mounted ? null : phone ? <iframe className="x-phone" title={`${entry.title}, ${sample.name}, at phone width`} src={host.frameSrc(entry.slug, sample.name, theme)} /> : <div>{sample.render()}</div>}
      </div>
      <details className="x-codebox">
        <summary>Show the code</summary>
        <pre>{sample.code}</pre>
        <div className="x-copy">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              navigator.clipboard?.writeText(sample.code).then(
                () => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                },
                () => setCopied(false),
              );
            }}
          >
            {copied ? "Copied" : "Copy code"}
          </Button>
        </div>
      </details>
    </div>
  );
}

export function ComponentPage({ entry, host, theme }: { entry: Entry; host: Host; theme: Theme }) {
  const [phone, setPhone] = React.useState(false);
  const at = ordered.indexOf(entry);
  const previous = ordered[at - 1];
  const next = ordered[at + 1];
  const group = groupOf(entry.slug);
  // The page's own title and purpose are already shown large above; the article starts at "Use when".
  const body = entry.instructions.replace(/^# .+\n+/, "").replace(/^## Purpose\s+[^\n]+\n+/, "");
  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={group ? host.href({ kind: "group", slug: group.slug }) : host.href({ kind: "home", section: "components" })}>
          {group?.name ?? "Components"}
        </a>
        <h1 className="x-h1">{entry.title}</h1>
        <p className="x-lede">{entry.purpose}</p>
      </div>
      <div className="x-sub">
        <div className="x-wrap x-sub-in">
          <div className="x-anchors">
            <a href="#samples" onClick={(e) => (e.preventDefault(), document.getElementById("samples")?.scrollIntoView())}>
              Samples
            </a>
            <a href="#instructions" onClick={(e) => (e.preventDefault(), document.getElementById("instructions")?.scrollIntoView())}>
              Instructions
            </a>
          </div>
          <SegmentedControl aria-label="Width">
            <SegmentedButton active={!phone} onClick={() => setPhone(false)}>
              Desktop
            </SegmentedButton>
            <SegmentedButton active={phone} onClick={() => setPhone(true)}>
              Phone
            </SegmentedButton>
          </SegmentedControl>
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
            <div className="x-article-in">
              <Markdown>{body}</Markdown>
            </div>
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
      </div>
    </main>
  );
}
