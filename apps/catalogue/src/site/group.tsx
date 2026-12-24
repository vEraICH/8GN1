// One group's page: its components, each with one live sample.
import type { Host } from "./chrome";
import { groups, type Group } from "./groups";
import { Live } from "./shared";

export function GroupPage({ group, host }: { group: Group; host: Host }) {
  const at = groups.indexOf(group);
  const previous = groups[at - 1];
  const next = groups[at + 1];
  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={host.href({ kind: "home", section: "components" })}>
          Components
        </a>
        <h1 className="x-h1">{group.name}</h1>
        <p className="x-lede">
          {group.entries.length} component{group.entries.length === 1 ? "" : "s"}. Each is shown with its first sample; open one for the rest, its code and its instructions.
        </p>
      </div>
      <div className="x-wrap x-group-list">
        {group.entries.map((entry) => (
          <section key={entry.slug} className="x-group-item x-reveal" aria-label={entry.title}>
            <div>
              <h2 className="x-sect">
                <a href={host.href({ kind: "component", slug: entry.slug })}>{entry.title}</a>
              </h2>
              <p className="x-group-purpose">{entry.purpose}</p>
              <a className="x-more" href={host.href({ kind: "component", slug: entry.slug })}>
                Open {entry.title}
              </a>
            </div>
            {entry.samples[0] ? (
              <div className="x-show-live">
                <Live slug={entry.slug} name={entry.samples[0].name} />
              </div>
            ) : null}
          </section>
        ))}
        <div className="x-next">
          {previous ? (
            <a href={host.href({ kind: "group", slug: previous.slug })}>
              <span>Previous group</span>
              <b>{previous.name}</b>
            </a>
          ) : (
            <span />
          )}
          {next ? (
            <a className="r" href={host.href({ kind: "group", slug: next.slug })}>
              <span>Next group</span>
              <b>{next.name}</b>
            </a>
          ) : null}
        </div>
      </div>
    </main>
  );
}
