// A page about something that is not out yet: what it will be, and what to use today.
import type { Host } from "./chrome";
import { Sections } from "./pages";
import { SOON, type Soon } from "./soon-text";

export function SoonPage({ page, host }: { page: Soon; host: Host }) {
  const { title, lede, words } = SOON[page];
  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={host.href({ kind: "home" })}>
          8GN1
        </a>
        <h1 className="x-h1">{title}</h1>
        <p className="x-soon">Coming soon</p>
        <p className="x-lede">{lede}</p>
      </div>
      <div className="x-wrap">
        <Sections>{words}</Sections>
      </div>
    </main>
  );
}
