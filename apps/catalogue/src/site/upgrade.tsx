// The Upgrade Guide: a note for an agent, the steps of every update, then what each version asks.
import type { Host } from "./chrome";
import { Code, Words } from "./shared";
import { NEXT, STEPS, UPGRADE_ASK, upgradeLede, versions } from "./upgrade-text";

export function UpgradePage({ host }: { host: Host }) {
  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={host.href({ kind: "releases" })}>
          Releases
        </a>
        <h1 className="x-h1">Upgrade Guide</h1>
        <p className="x-lede">{upgradeLede}</p>
      </div>
      <div className="x-wrap">
        <section className="x-panel x-hand">
          <h2 className="x-sect">Give this to your agent</h2>
          <Code text={UPGRADE_ASK} what="the words that update 8GN1" />
        </section>
        <section className="x-todo">
          <h2 className="x-sect">Every update</h2>
          <ol>
            {STEPS.map((step) => (
              <li key={step.title}>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.says}</p>
                </div>
                {step.code ? <Code lang="sh" text={step.code} what={step.what!} /> : null}
              </li>
            ))}
          </ol>
        </section>
        <section className="x-releases" aria-labelledby="h-versions">
          <h2 id="h-versions" className="x-sect">
            What each version asks
          </h2>
          <p className="x-next-note">{NEXT}</p>
          {versions.map((version) => (
            <div key={version.to} className="x-release">
              <div className="x-release-head">
                <h3 className="x-sect">{version.to}</h3>
                <p>From {version.from}</p>
                <a className="x-more" href={host.href({ kind: "releases" })}>
                  What is new in it
                </a>
              </div>
              <div className="x-asked">
                {version.body
                  .split(/^### /m)
                  .slice(1)
                  .map((block) => {
                    const [title = "", ...body] = block.split("\n");
                    return (
                      <section key={title}>
                        <h4>{title}</h4>
                        <Words>{body.join("\n").trim()}</Words>
                      </section>
                    );
                  })}
              </div>
            </div>
          ))}
        </section>
        <p className="x-list-end x-after-list">
          Not on the package yet?
          <a className="x-more" href={host.href({ kind: "move" })}>
            Moving to the package
          </a>
        </p>
      </div>
    </main>
  );
}
