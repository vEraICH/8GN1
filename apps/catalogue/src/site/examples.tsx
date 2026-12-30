// Example Screens: whole screens that work, each with the words to ask for one like it, its parts and its code.
import * as React from "react";
import { Bookings } from "../examples/bookings";
import { NewBooking } from "../examples/new-booking";
import { Today } from "../examples/today";
import { ToasterProvider, TooltipProvider } from "../ui";
import type { Host } from "./chrome";
import { EXAMPLES, examplesLede, needsOf, partsOf } from "./examples-text";
import { useMore } from "./more";
import { Code } from "./shared";

const SCREENS = { bookings: Bookings, "new-booking": NewBooking, today: Today };

export function ExamplesPage({ host }: { host: Host }) {
  const screens = React.useRef<HTMLDivElement>(null);
  useMore(screens);
  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={host.href({ kind: "home" })}>
          8GN1
        </a>
        <h1 className="x-h1">Example Screens</h1>
        <p className="x-lede">{examplesLede}</p>
      </div>
      <div className="x-wrap x-screens" ref={screens}>
        <TooltipProvider>
          <ToasterProvider>
            {EXAMPLES.map((example) => {
              const Screen = SCREENS[example.id];
              return (
                <section key={example.id} aria-labelledby={`h-${example.id}`}>
                  <h2 id={`h-${example.id}`} className="x-sect">
                    {example.title}
                  </h2>
                  <p className="x-lede">{example.says}</p>
                  <div className="x-show-live">
                    <div>
                      <Screen />
                    </div>
                  </div>
                  <div className="x-screen-more">
                    <div>
                      <h3>What to look at</h3>
                      <ul>
                        {example.look.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3>Ask for one like it</h3>
                      <Code text={example.ask} what={`the words that ask for ${example.title.toLowerCase()}`} />
                    </div>
                  </div>
                  <p className="x-made">
                    <span>Made from</span>
                    {partsOf(example).map((entry) => (
                      <a key={entry.slug} href={host.href({ kind: "component", slug: entry.slug })}>
                        {entry.title}
                      </a>
                    ))}
                  </p>
                  <details className="x-codebox">
                    <summary>Show the code</summary>
                    {needsOf(example) ? <p className="x-needs">{needsOf(example)}</p> : null}
                    <Code lang="tsx" text={example.code.trim()} what={`the code of ${example.title.toLowerCase()}`} />
                  </details>
                </section>
              );
            })}
          </ToasterProvider>
        </TooltipProvider>
      </div>
    </main>
  );
}
