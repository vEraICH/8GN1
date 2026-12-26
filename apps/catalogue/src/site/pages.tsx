import * as React from "react";
// The two pages of words: Get started, and the manifesto.
import manifesto from "../../../../design-system-manifesto.md?raw";
import harness from "./words/harness.md?raw";
import { Markdown } from "../ui";
import type { Host, Route } from "./chrome";
import { moveLede, moveText, startLede, startText } from "./start-text";


/** A text cut at its second-level headings, so each can be set in the site's own heading size. */
function sections(text: string) {
  return text
    .split(/^## /m)
    .map((block, i) => (i === 0 ? { title: "", body: block.trim() } : { title: block.split("\n")[0]!.trim(), body: block.split("\n").slice(1).join("\n").trim() }))
    .filter((s) => s.title || s.body);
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
        <div className="x-words">
          {sections(children).map((section, i) => (
            <section key={i} className="x-words-part">
              {section.title ? <h2 className="x-sect">{section.title}</h2> : null}
              <div className="x-article-in">
                <Markdown>{section.body}</Markdown>
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}

export function StartPage({ host }: { host: Host }) {
  return (
    <Article host={host} crumb="8GN1" title="Get started" lede={startLede}>
      {startText}
    </Article>
  );
}

export function MovePage({ host }: { host: Host }) {
  return (
    <Article host={host} crumb="Get started" crumbTo={{ kind: "start" }} title="Moving to the package" lede={moveLede}>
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

/** Model plus harness makes an agent. A design system plus its design harness makes a screen that is right the first time. */
function Equation() {
  const rows = [
    { a: "Model", aNote: "It reasons", b: "Harness", bNote: "Tells it what to do, checks what it did", c: "Agent", cNote: "It gets work done" },
    { a: "Design system", aNote: "The parts", b: "Design harness", bNote: "How to use them, and proof that it works", c: "Right the first time", cNote: "A screen a person only has to approve" },
  ];
  return (
    <div className="x-eq" role="img" aria-label="A model plus a harness makes an agent. A design system plus a design harness makes a screen that is right the first time.">
      {rows.map((r, i) => (
        <div key={r.a} className={i ? "x-eq-row x-eq-ours" : "x-eq-row"}>
          <div className="x-eq-box">
            <b>{r.a}</b>
            <span>{r.aNote}</span>
          </div>
          <i aria-hidden>+</i>
          <div className="x-eq-box x-eq-key">
            <b>{r.b}</b>
            <span>{r.bNote}</span>
          </div>
          <i aria-hidden>=</i>
          <div className="x-eq-box x-eq-out">
            <b>{r.c}</b>
            <span>{r.cNote}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

const PARTS = [
  { name: "Guides", when: "Before the agent builds", does: "Tell the agent what each part is for.", ours: "An instruction file with every component, and the rule book." },
  { name: "Checks", when: "While it builds", does: "Catch a mistake the moment it is made.", ours: "The checker, with rules named for 8GN1." },
  { name: "Proofs", when: "At every release", does: "Show that a fresh agent succeeds.", ours: "The exam, with its results published." },
  { name: "Living examples", when: "For people, at any time", does: "Show the result in a working app.", ours: "Sample apps built by agents from a stated intention. From 0.2.0." },
];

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
  const figures: Record<string, React.ReactNode> = { equation: <Equation />, parts: <Parts /> };
  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={host.href({ kind: "home" })}>
          8GN1
        </a>
        <h1 className="x-h1">Design harness</h1>
        <p className="x-lede">8GN1 is an agent-first design system that ships with its design harness: the instructions, checks and proofs that let an agent build a screen right the first time.</p>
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
                  <div key={i} className="x-article-in">
                    <Markdown>{piece.trim()}</Markdown>
                  </div>
                ) : null,
              )}
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
