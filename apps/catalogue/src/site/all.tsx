// All components: every one with its first sample, in its group.
import { newIn } from "./arrived";
import { AwayMark } from "./away";
import { REPO, type Host } from "./chrome";
import { groups } from "./groups";
import { Live } from "./shared";

export const allLede = "Every component in the package, in its group. Open one for its samples, its code and its rules.";

export function AllPage({ host }: { host: Host }) {
  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={host.href({ kind: "home" })}>
          8GN1
        </a>
        <h1 className="x-h1">Components</h1>
        <p className="x-lede">{allLede}</p>
      </div>
      <div className="x-sub">
        <div className="x-wrap x-sub-in x-all-bar">
          <nav className="x-anchors" aria-label="Groups">
            {groups.map((group) => (
              <a key={group.slug} href={`#${group.slug}`} onClick={(e) => (e.preventDefault(), document.getElementById(group.slug)?.scrollIntoView())}>
                {group.name}
              </a>
            ))}
          </nav>
        </div>
      </div>
      <div className="x-wrap x-all">
        {groups.map((group) => (
          <section key={group.slug} id={group.slug} aria-labelledby={`g-${group.slug}`}>
            <h2 id={`g-${group.slug}`} className="x-sect">
              <a href={host.href({ kind: "group", slug: group.slug })}>{group.name}</a>
            </h2>
            <ul>
              {group.entries.map((entry) => (
                <li key={entry.slug} className="x-card">
                  {/* A picture of the component, drawn by the component. It is not there to be used, so the keyboard and a screen reader pass it by. */}
                  <div className="x-card-live" inert aria-hidden="true">
                    {entry.samples[0] ? <Live slug={entry.slug} name={entry.samples[0].name} /> : null}
                  </div>
                  <h3>
                    <a href={host.href({ kind: "component", slug: entry.slug })}>{entry.title}</a> {newIn(entry.slug) ? <small className="x-tag">{newIn(entry.slug)}</small> : null}
                  </h3>
                  <p>{entry.purpose}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <p className="x-list-end">
          Needed a component and did not find it?{" "}
          <a className="x-more" href={`${REPO}/issues`}>
            Say so on GitHub
            <AwayMark />
          </a>
        </p>
      </div>
    </main>
  );
}
