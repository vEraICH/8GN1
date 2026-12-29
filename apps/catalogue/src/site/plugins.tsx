// The plug-ins: what is not part of @8gn1/ui and is installed beside it.
import { plugins } from "../plugins";
import type { Host } from "./chrome";
import { Code, useMounted } from "./shared";

export function PluginsPage({ host }: { host: Host }) {
  const mounted = useMounted();
  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={host.href({ kind: "home" })}>
          8GN1
        </a>
        <h1 className="x-h1">Plug-ins</h1>
        <p className="x-lede">A plug-in is a package of its own, installed beside 8GN1, for work that stands on someone else's engine. None is published yet.</p>
      </div>
      <div className="x-wrap">
        <div className="x-words x-f">
          {plugins.map((plugin) => (
            <section key={plugin.name} className="x-words-part">
              <h2 className="x-sect">{plugin.name}</h2>
              {plugin.parts.map((part) => (
                <div key={part.title}>
                  <h3>{part.title}</h3>
                  <p className="x-f-note">{part.purpose}</p>
                  {part.samples.map((sample) => (
                    <div key={sample.name} className="x-fig">
                      <div className="text-label x-f-label">{sample.name}</div>
                      <p className="x-f-note">{sample.note}</p>
                      {mounted ? sample.render() : null}
                      <div className="x-b-code">
                        <details>
                          <summary>Code</summary>
                          <Code lang="tsx" text={sample.code} what={`the code of ${part.title}, ${sample.name}`} />
                        </details>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
