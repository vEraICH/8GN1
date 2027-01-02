// The plug-ins: what is not part of @8gn1/ui and is installed beside it.
import * as React from "react";
import type { Sample } from "../components";
import { plugins } from "../plugins";
import type { Host } from "./chrome";
import { Sections } from "./pages";
import { pluginsLede, pluginsWords } from "./plugins-text";
import { Code, Words, useMounted } from "./shared";

/** How many samples of a component stand open on the page. The others are one press away. */
const FIRST = 3;

/** "SidewaysStacked" as a person writes it. */
const spoken = (name: string) => name.replace(/(?!^)([A-Z])/g, (letter) => ` ${letter.toLowerCase()}`);

function Shown({ sample, part }: { sample: Sample; part: string }) {
  const mounted = useMounted();
  return (
    <div className="x-fig">
      <div className="text-label x-f-label">{spoken(sample.name)}</div>
      <p className="x-f-note">{sample.note}</p>
      {mounted ? sample.render() : null}
      <div className="x-b-code">
        <details>
          <summary>Code</summary>
          <Code lang="tsx" text={sample.code} what={`the code of ${part}, ${spoken(sample.name)}`} />
        </details>
      </div>
    </div>
  );
}

/** The rest of a component's samples. They are drawn once they are asked for: a chart measures its room as it is drawn. */
function More({ samples, part }: { samples: Sample[]; part: string }) {
  const [open, setOpen] = React.useState(false);
  return (
    <details className="x-more-samples" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        {samples.length} more {samples.length === 1 ? "sample" : "samples"} of {part}
      </summary>
      {open ? samples.map((sample) => <Shown key={sample.name} sample={sample} part={part} />) : null}
    </details>
  );
}

export function PluginsPage({ host }: { host: Host }) {
  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={host.href({ kind: "home" })}>
          8GN1
        </a>
        <h1 className="x-h1">Plug-ins</h1>
        <p className="x-lede">{pluginsLede}</p>
      </div>
      <div className="x-wrap">
        <div className="x-words x-f">
          {plugins.map((plugin) => (
            <section key={plugin.name} className="x-words-part">
              <h2 className="x-sect">{plugin.name}</h2>
              <Words>{plugin.install}</Words>
              {plugin.parts.map((part) => (
                <div key={part.title}>
                  <h3>{part.title}</h3>
                  <p className="x-f-note">{part.purpose}</p>
                  {part.samples.slice(0, FIRST).map((sample) => (
                    <Shown key={sample.name} sample={sample} part={part.title} />
                  ))}
                  {part.samples.length > FIRST ? <More samples={part.samples.slice(FIRST)} part={part.title} /> : null}
                </div>
              ))}
            </section>
          ))}
        </div>
        <Sections>{pluginsWords}</Sections>
      </div>
    </main>
  );
}
