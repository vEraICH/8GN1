// For Agents: what to say to one, what it can read, and how it checks its work.
import { ASKS, FILES, SITE, WHICH, agentsLede, agentsWords, inPackage } from "./agent-files";
import type { Host } from "./chrome";
import { Sections } from "./pages";
import { Code } from "./shared";

export function AgentsPage({ host }: { host: Host }) {
  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={host.href({ kind: "home" })}>
          8GN1
        </a>
        <h1 className="x-h1">For Agents</h1>
        <p className="x-lede">{agentsLede}</p>
      </div>
      <div className="x-wrap">
        <section>
          <h2 className="x-sect">Give this to your agent</h2>
          <div className="x-asks">
            {ASKS.map((ask) => (
              <div key={ask.title} className="x-panel x-step">
                <h3>{ask.title}</h3>
                <p>{ask.says}</p>
                <Code text={ask.text} what={ask.what} />
              </div>
            ))}
          </div>
        </section>
        <section className="x-files">
          <h2 className="x-sect">What it can read</h2>
          <p className="x-lede">{WHICH}</p>
          <ul>
            {FILES.map((file) => {
              const packed = inPackage(file);
              return (
                <li key={file.path}>
                  <div>
                    <h3>{file.title}</h3>
                    <p>{file.says}</p>
                  </div>
                  <dl>
                    <dt>On this site</dt>
                    <dd>
                      <Code text={SITE + file.path} what={`the address of ${file.title}`} />
                    </dd>
                    {packed ? (
                      <>
                        <dt>In the package</dt>
                        <dd>
                          <Code text={packed} what={`the path of ${file.title} in the package`} />
                        </dd>
                      </>
                    ) : null}
                  </dl>
                </li>
              );
            })}
          </ul>
        </section>
        <Sections>{agentsWords}</Sections>
      </div>
    </main>
  );
}
