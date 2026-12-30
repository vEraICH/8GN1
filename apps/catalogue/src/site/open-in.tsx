// The box at the top of the first page: a reader says what to build, and opens an app with the words for it filled in.
import * as React from "react";
import { AwayMark } from "./away";
import { APPS, IDEAS, firstWords, type App } from "./agent-files";
import { textOf, type Host } from "./chrome";
import { Code, useMounted } from "./shared";

/** For a reader the box is not for: what they have in mind, and where that is. */
const OTHERS = [
  { when: "Have a project already?", go: "Add 8GN1 to it", to: { kind: "start" } },
  { when: "Rather do it yourself?", go: "Install by hand", to: { kind: "home", section: "how-to-start" } },
  { when: "Just looking?", go: "Browse the components", to: { kind: "components" } },
] as const;

export function OpenIn({ host }: { host: Host }) {
  const [ask, setAsk] = React.useState(IDEAS[0]!);
  const [note, setNote] = React.useState("");
  const words = firstWords(ask);
  // Until the page runs, a link goes to the app alone. With the words in every one of them, more than half of the page as
  // text would be the same words again and again.
  const mounted = useMounted();

  const copy = (say: string, orElse: string) =>
    void (navigator.clipboard?.writeText(words) ?? Promise.reject(new Error("no clipboard"))).then(
      () => setNote(say),
      () => setNote(orElse),
    );
  // The words are copied on the way out too. An app that is not installed opens nothing, and a page can lose what it was given.
  const open = (app: App) =>
    copy(
      app.filled ? `Opening ${app.name}. If it does not open, or opens empty, paste: the words are copied.` : `The words are copied. Paste them in ${app.name}.`,
      `Your browser did not let us copy. If ${app.name} opens empty, copy the words below.`,
    );

  return (
    <div className="x-panel x-openin">
      <div className="x-openin-box">
        <label className="x-openin-ask" htmlFor="what-to-build">
          What do you want to build?
        </label>
        <textarea id="what-to-build" rows={2} maxLength={400} value={ask} placeholder={IDEAS[0]} onChange={(e) => (setAsk(e.target.value), setNote(""))} />
        <div className="x-ideas" role="group" aria-label="Examples">
          {IDEAS.map((idea) => (
            <button key={idea} type="button" aria-pressed={ask === idea} onClick={() => (setAsk(idea), setNote(""))}>
              {idea.replace(/^an? /, "")}
            </button>
          ))}
        </div>
        <h2 id="open-in">Open in</h2>
        <ul className="x-apps" aria-labelledby="open-in">
          {APPS.map((app) => {
            const filled = app.href(words);
            const href = mounted ? filled : filled.split(/[?#]/)[0]!;
            return (
              <li key={app.name}>
                <a href={href} {...(href.startsWith("https:") ? { target: "_blank", rel: "noreferrer" } : {})} onClick={() => open(app)}>
                  <b>
                    {app.name}
                    <AwayMark />
                  </b>
                  <span>{app.gives}</span>
                </a>
              </li>
            );
          })}
        </ul>
        <div className="x-openin-end">
          <button type="button" className="x-pill" onClick={() => copy("Copied. Paste it to any agent.", "Your browser did not let us copy. Copy the words below.")}>
            Copy for any agent
          </button>
          <p role="status">{note || "The words are filled in for you, and nothing is sent until you press Send there. Each app needs an account of its own."}</p>
        </div>
        <details>
          <summary>Read the words your agent gets</summary>
          <Code text={words} what="the words your agent gets" />
        </details>
      </div>
      <ul className="x-others" aria-label="Other ways to start">
        {OTHERS.map((other) => (
          <li key={other.go}>
            <a href={host.href(other.to)}>
              <span>{other.when} </span>
              <b>{other.go}</b>
            </a>
          </li>
        ))}
        <li>
          <a href={textOf(host)}>
            <span>Are you an agent? </span>
            <b>Read the site as text</b>
          </a>
        </li>
      </ul>
    </div>
  );
}
