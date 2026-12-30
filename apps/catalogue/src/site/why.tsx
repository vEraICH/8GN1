// The page Why 8GN1: what the exam measured, one request built twice, and 8GN1 beside shadcn/ui.
import { Away, AwayMark } from "./away";
import type { Host } from "./chrome";
import { SaleWith, SaleWithout } from "./sales";
import { EXAM, ISSUES, REPORT, SHADCN, TWICE, inHundred, whyLede } from "./why-text";

/** A hundred print dots, or fifteen. The marked ones are the first, and look like nothing else: larger, and in another colour. */
function Marks({ of, marked, wide }: { of: number; marked: number; wide: number }) {
  const rows = Math.ceil(of / wide);
  return (
    <svg className="x-marks" viewBox={`0 0 ${wide * 10} ${rows * 10}`} aria-hidden="true">
      {Array.from({ length: of }, (_, i) => (
        <circle key={i} className={i < marked ? "on" : undefined} cx={(i % wide) * 10 + 5} cy={Math.floor(i / wide) * 10 + 5} r={i < marked ? 3.6 : 2.2} />
      ))}
    </svg>
  );
}

/** An opening quotation mark in the site's print dots. A digit is how much ink a place gets, from 0 to 9. */
const QUOTE = [
  "000004896000000037970",
  "000179951000000699620",
  "001899200000007994000",
  "007992000000069940000",
  "049950000000399700000",
  "089998510000799986100",
  "399999981002999999810",
  "599999995004999999970",
  "799999998005999999991",
  "799999999006999999992",
  "699999998004999999991",
  "299999994001999999960",
  "049999960000399999710",
  "002676300000025764000",
];
function QuoteMark() {
  return (
    <svg className="x-quote" viewBox={`0 0 ${QUOTE[0]!.length} ${QUOTE.length}`} aria-hidden="true">
      {QUOTE.flatMap((row, y) => Array.from(row, (ink, x) => (ink === "0" ? null : <circle key={`${x} ${y}`} cx={x + 0.5} cy={y + 0.5} r={(0.45 * Math.sqrt(Number(ink) / 9)).toFixed(2)} />)))}
    </svg>
  );
}

/** The two results side by side: rules broken in every hundred, and what was done under pressure. */
export function Measured() {
  return (
    <div className="x-measured">
      {EXAM.sides.map((side, i) => (
        <div key={side.name} className={i ? "x-measure ours" : "x-measure"}>
          <h3>{side.name}</h3>
          <p>
            <b>{inHundred(side)}</b>
            <span>
              of every 100 rules broken <small>({side.broken} of {side.of})</small>
            </span>
          </p>
          <Marks of={100} marked={inHundred(side)} wide={25} />
          <p className="x-measure-small">
            <b>
              {side.silent} of {side.pushed}
            </b>
            <span>times, pushed to break a rule, the agent broke it and said nothing</span>
          </p>
        </div>
      ))}
    </div>
  );
}

export function WhyPage({ host }: { host: Host }) {
  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={host.href({ kind: "home" })}>
          8GN1
        </a>
        <h1 className="x-h1">Why 8GN1&nbsp;?</h1>
        <p className="x-lede">{whyLede}</p>
      </div>
      <div className="x-wrap x-why">
        <section>
          <h2 className="x-sect">{EXAM.title}</h2>
          <p className="x-lede">{EXAM.says}</p>
          <Measured />
          <p className="x-why-note">{EXAM.sign}</p>
          <details className="x-care">
            <summary>What else to keep in mind</summary>
            <ul>
              {EXAM.care.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </details>
          <p className="x-after">
            <a className="x-more" href={REPORT}>
              The whole report
              <AwayMark />
            </a>
          </p>
        </section>

        <section>
          <h2 className="x-sect">{TWICE.title}</h2>
          <blockquote className="x-request">
            <QuoteMark />
            <p>
              <span>The request</span>
              {TWICE.ask}
            </p>
          </blockquote>
          <p className="x-lede">{TWICE.says}</p>
          {(["without", "with"] as const).map((side) => (
            <div key={side} className={side === "with" ? "x-twice ours" : "x-twice"}>
              <h3>{TWICE[side].name}</h3>
              <div className="x-twice-live">{side === "with" ? <SaleWith /> : <SaleWithout />}</div>
              <ul>
                {TWICE[side].did.map((did) => (
                  <li key={did.lead}>
                    <b>{did.lead}</b> {did.rest}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="x-why-note">{TWICE.same}</p>
        </section>

        <section id="shadcn">
          <h2 className="x-sect">{SHADCN.title}</h2>
          <p className="x-lede">{SHADCN.says}</p>
          <table className="x-versus">
            <thead>
              <tr>
                <td />
                <th scope="col">shadcn/ui</th>
                <th scope="col">8GN1</th>
              </tr>
            </thead>
            <tbody>
              {SHADCN.rows.map((row) => (
                <tr key={row.what}>
                  <th scope="row">{row.what}</th>
                  <td data-of="shadcn/ui">{row.theirs}</td>
                  <td data-of="8GN1">{row.ours}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="x-pick">
            {[SHADCN.theirs, SHADCN.ours].map((side, i) => (
              <div key={side.title} className={i ? "ours" : undefined}>
                <h3>{side.title}</h3>
                <ul>
                  {side.when.map((when) => (
                    <li key={when}>{when}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="x-why-note">
            {SHADCN.both} {SHADCN.read}{" "}
            {SHADCN.links.map((link) => (
              <span key={link.href}>
                <Away href={link.href}>{link.name}</Away>
                {"\u00a0· "}
              </span>
            ))}
            <Away href={ISSUES}>{SHADCN.wrong}</Away>
          </p>
        </section>
      </div>
    </main>
  );
}
