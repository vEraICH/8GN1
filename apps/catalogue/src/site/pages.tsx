import * as React from "react";
// The pages of words: Get Started, Moving, the manifesto, accessibility and the design harness.
import manifesto from "../../../../design-system-manifesto.md?raw";
import harness from "./words/harness.md?raw";
import type { Host, Route } from "./chrome";
import { HarnessStage } from "./harness-stage";
import { PARTS, harnessLede } from "./harness-text";
import { accessibilityLede, accessibilityText } from "./record";
import { moveLede, moveText, startLede, startText } from "./start-text";
import { Words } from "./shared";

/** A text cut at its second-level headings, so each can be set in the site's own heading size. */
function sections(text: string) {
  return text
    .split(/^## /m)
    .map((block, i) => (i === 0 ? { title: "", body: block.trim() } : { title: block.split("\n")[0]!.trim(), body: block.split("\n").slice(1).join("\n").trim() }))
    .filter((s) => s.title || s.body);
}

/** The parts of a text, one under the other, each under the site's own heading. */
export function Sections({ children }: { children: string }) {
  return (
    <div className="x-words">
      {sections(children).map((section, i) => (
        <section key={i} className="x-words-part">
          {section.title ? <h2 className="x-sect">{section.title}</h2> : null}
          <Words>{section.body}</Words>
        </section>
      ))}
    </div>
  );
}

function Article({ host, crumb, crumbTo, title, lede, children }: { host: Host; crumb: string; crumbTo?: Route; title: string; lede: string; children: string }) {
  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={host.href(crumbTo ?? { kind: "home" })}>
          {crumb}
        </a>
        <h1 className="x-h1">{title}</h1>
        <p className="x-lede">{lede}</p>
      </div>
      <div className="x-wrap">
        <Sections>{children}</Sections>
      </div>
    </main>
  );
}

export function StartPage({ host }: { host: Host }) {
  return (
    <Article host={host} crumb="8GN1" title="Get Started" lede={startLede}>
      {startText}
    </Article>
  );
}

export function MovePage({ host }: { host: Host }) {
  return (
    <Article host={host} crumb="Get Started" crumbTo={{ kind: "start" }} title="Moving to the package" lede={moveLede}>
      {moveText}
    </Article>
  );
}

export function ManifestoPage({ host }: { host: Host }) {
  const body = manifesto.replace(/^# .+\n+/, "");
  const title = /^# (.+)$/m.exec(manifesto)?.[1] ?? "Manifesto";
  return (
    <Article host={host} crumb="8GN1" title={title} lede="What 8GN1 is for, and what decides when a choice is unclear.">
      {body}
    </Article>
  );
}

export function AccessibilityPage({ host }: { host: Host }) {
  return (
    <Article host={host} crumb="8GN1" title="Accessibility" lede={accessibilityLede}>
      {accessibilityText}
    </Article>
  );
}

/** The four parts, in the order they meet a piece of work: from a person's intention to a person's approval. */
function Parts() {
  return (
    <div className="x-parts">
      <div className="x-parts-end">
        <b>A person states the intention</b>
      </div>
      <ol className="x-parts-list">
        {PARTS.map((p, i) => (
          <li key={p.name}>
            <span className="x-parts-n" aria-hidden>
              {i + 1}
            </span>
            <div>
              <em>{p.when}</em>
              <h3>{p.name}</h3>
              <p>{p.does}</p>
              <p className="x-parts-ours">
                <b>In 8GN1</b> {p.ours}
              </p>
            </div>
          </li>
        ))}
      </ol>
      <div className="x-parts-end">
        <b>A person approves the result</b>
      </div>
    </div>
  );
}

export function HarnessPage({ host }: { host: Host }) {
  const figures: Record<string, React.ReactNode> = { equation: <HarnessStage />, parts: <Parts /> };
  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={host.href({ kind: "home" })}>
          8GN1
        </a>
        <h1 className="x-h1">Design Harness</h1>
        <p className="x-lede">{harnessLede}</p>
      </div>
      <div className="x-wrap">
        <div className="x-words">
          {sections(harness).map((section) => (
            <section key={section.title} className="x-words-part">
              <h2 className="x-sect">{section.title}</h2>
              {section.body.split(/\{\{(\w+)\}\}/).map((piece, i) =>
                i % 2 ? (
                  <React.Fragment key={i}>{figures[piece]}</React.Fragment>
                ) : piece.trim() ? (
                  <Words key={i}>{piece.trim()}</Words>
                ) : null,
              )}
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
