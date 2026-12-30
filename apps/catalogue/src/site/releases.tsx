// Releases: one part for each version, newest first.
import { AwayMark } from "./away";
import type { Host } from "./chrome";
import { STAGE_MEANS, UPDATE, early, releaseUrl, releases, releasesLede } from "./record";
import { Code, Words } from "./shared";

export function ReleasesPage({ host }: { host: Host }) {
  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={host.href({ kind: "home" })}>
          8GN1
        </a>
        <h1 className="x-h1">Releases</h1>
        <p className="x-lede">{releasesLede}</p>
        <div className="x-update">
          <Code lang="sh" text={UPDATE} what="the update command" />
        </div>
        <p className="x-after">
          <a className="x-more" href={host.href({ kind: "upgrade" })}>
            How to update, step by step
          </a>
        </p>
        {early ? (
          <p className="x-stage-means">
            <span className="x-stage-of">{early.label}</span> {STAGE_MEANS}
          </p>
        ) : null}
      </div>
      <div className="x-wrap x-releases">
        {releases.map((release, i) => (
          <section key={release.version} id={`v${release.version}`} className="x-release" aria-labelledby={`h-${release.version}`}>
            <div className="x-release-head">
              <h2 id={`h-${release.version}`} className="x-sect">
                {release.version}
              </h2>
              {i === 0 ? <span className="x-newest">Newest</span> : null}
              <p>{release.date}</p>
              {release.stage ? <span className="x-stage-of">{release.stage}</span> : null}
              <a className="x-more" href={releaseUrl(release.version)}>
                On GitHub
                <AwayMark />
              </a>
            </div>
            <Words>{release.body}</Words>
          </section>
        ))}
      </div>
    </main>
  );
}
