// The page Checker: the play from the first page, what it checks, one message taken apart, then the package's own words.
import { Checker } from "./checker";
import { CHECKS, MESSAGE, checkerLede, checkerWords } from "./checker-text";
import type { Host } from "./chrome";
import { Sections } from "./pages";

export function CheckerPage({ host }: { host: Host }) {
  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={host.href({ kind: "home" })}>
          8GN1
        </a>
        <h1 className="x-h1">Checker</h1>
        <p className="x-lede">{checkerLede}</p>
      </div>
      <div className="x-wrap">
        <Checker />
        <section className="x-checks">
          <h2 className="x-sect">What it checks</h2>
          <ul>
            {CHECKS.map((check) => (
              <li key={check.name}>
                <code>{check.name}</code>
                <p>{check.finds}</p>
              </li>
            ))}
          </ul>
          <p className="x-after">
            <a className="x-more" href={host.href({ kind: "rules" })}>
              Read the rules in the Rule Book
            </a>
          </p>
        </section>
        {MESSAGE.length ? (
          <section className="x-message">
            <h2 className="x-sect">How to read a message</h2>
            <p className="x-message-text">
              {MESSAGE.map((part, i) => (
                <span key={i}>
                  <mark data-part={i + 1}>{part.text}</mark>
                  <sup aria-hidden="true">{i + 1}</sup>{" "}
                </span>
              ))}
            </p>
            <ol>
              {MESSAGE.map((part, i) => (
                <li key={i}>{part.means}</li>
              ))}
            </ol>
          </section>
        ) : null}
        <Sections>{checkerWords}</Sections>
      </div>
    </main>
  );
}
