// The two pages of words: Get started, and the manifesto.
import manifesto from "../../../../design-system-manifesto.md?raw";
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
