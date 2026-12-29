// The Rule Book: the package's rules for every screen, each part with one right and one wrong way side by side,
// then every component's own rules. All the words are the package's; only the drawings and their captions are here.
import * as React from "react";
import rules from "../../../../packages/ui/src/components/rules.md?raw";
import { Button, Input } from "../ui";
import type { Host } from "./chrome";
import { groups } from "./groups";
import { Coloured, Words } from "./shared";

export const rulesLede = "What is true on every screen, whoever builds it. An agent reads the same text in the package.";

const parts = rules
  .split(/^## /m)
  .slice(1)
  .map((block) => {
    const [title = "", ...body] = block.split("\n");
    return { title: title.trim(), id: `rule-${title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, body: body.join("\n").trim() };
  });

interface Way {
  draw: React.ReactNode;
  code: string;
  says: string;
}

const Fees = ({ mono }: { mono?: boolean }) => (
  <dl className={mono ? "x-fees mono" : "x-fees"}>
    {[
      ["Grey Heron", "420.00"],
      ["Little Wren", "1,180.00"],
      ["Tern", "95.50"],
    ].map(([boat, fee]) => (
      <div key={boat}>
        <dt>{boat}</dt>
        <dd>{fee}</dd>
      </div>
    ))}
  </dl>
);

const Halves = ({ wrong }: { wrong?: boolean }) => (
  <div className={wrong ? "x-halves wrong" : "x-halves"}>
    {["light", "dark"].map((theme) => (
      <div key={theme} className={theme}>
        <p>
          <b>North quay 4</b>
          Free from noon
        </p>
      </div>
    ))}
  </div>
);

/** By the heading of the part in rules.md. A part without one here shows its words alone. */
const WAYS: Record<string, { right: Way; wrong: Way }> = {
  "Sizes count from 15 pixels": {
    right: {
      draw: (
        <div className="x-two-fields">
          <Input aria-label="Boat" placeholder="Boat" />
          <Input aria-label="Berth" placeholder="Berth" />
        </div>
      ),
      code: `<Input className="w-64" />`,
      says: "Both fields take a step, so they end on one line.",
    },
    wrong: {
      draw: (
        <div className="x-two-fields wrong">
          <Input aria-label="Boat" placeholder="Boat" />
          <Input aria-label="Berth" placeholder="Berth" />
        </div>
      ),
      code: `<Input className="w-[256px]" />`,
      says: "The second is a size written by hand. It misses the line, and the checker reports it.",
    },
  },
  "Colour says what something is": {
    right: {
      draw: (
        <ul className="x-states">
          <li>
            Grey Heron <span>In harbour</span>
          </li>
          <li>
            Tern <b>Overdue</b>
          </li>
        </ul>
      ),
      code: `<span className="text-danger">Overdue</span>`,
      says: "The state has its own colour, and a word beside it.",
    },
    wrong: {
      draw: (
        <ul className="x-states">
          <li>
            Grey Heron <i />
          </li>
          <li>
            Tern <i className="late" />
          </li>
        </ul>
      ),
      code: `<i className="size-2 rounded-full bg-primary" />`,
      says: "The brand's accent stands in for a state, and nothing says what a dot means.",
    },
  },
  "The theme's names": {
    right: {
      draw: (
        <p className="x-levels">
          <b>Little Wren</b>
          <span>South quay 1</span>
          <small>Changed at 09:20</small>
        </p>
      ),
      code: `text-foreground\ntext-foreground-2\ntext-muted`,
      says: "Three levels of text, each one a name. They stay readable in both themes.",
    },
    wrong: {
      draw: (
        <p className="x-levels wrong">
          <b>Little Wren</b>
          <span>South quay 1</span>
          <small>Changed at 09:20</small>
        </p>
      ),
      code: `text-gray-900\ntext-gray-400\ntext-gray-300`,
      says: "Greys from Tailwind's palette. Some are lost in the light theme, the others in the dark one.",
    },
  },
  Type: {
    right: { draw: <Fees />, code: `<TableCell className="text-right tabular-nums">`, says: "The normal face, with figures of one width. They line up." },
    wrong: { draw: <Fees mono />, code: `<TableCell className="font-mono">`, says: "A second face on the screen, for numbers that did not need one." },
  },
  "Light and dark": {
    right: { draw: <Halves />, code: `<div className="bg-surface text-foreground">`, says: "Written once. Both themes follow." },
    wrong: { draw: <Halves wrong />, code: `<div className="bg-white text-black dark:bg-black">`, says: "Written twice, and one of the two forgot the text." },
  },
  "Build from the components": {
    right: {
      draw: (
        <div className="x-own-row">
          <Input aria-label="Name of the boat" placeholder="Name of the boat" />
          <Button type="button">Book</Button>
        </div>
      ),
      code: `<Input />\n<Button>Book</Button>`,
      says: "They were drawn to stand side by side.",
    },
    wrong: {
      draw: (
        <div className="x-own-row wrong">
          <Input aria-label="Name of the boat" placeholder="Name of the boat" />
          <span>Book</span>
        </div>
      ),
      code: `<Input />\n<button className="px-5 py-2">Book</button>`,
      says: "Nearly right is not right: its height, its corners and its focus ring are its own.",
    },
  },
};

function Side({ way, wrong }: { way: Way; wrong?: boolean }) {
  return (
    <figure className="x-way" data-wrong={wrong || undefined}>
      {/* A picture of the rule, not there to be used: the caption says what it shows. */}
      <div className="x-way-draw" inert aria-hidden="true">
        {way.draw}
      </div>
      <figcaption>
        <b>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={wrong ? "M7 7l10 10M17 7L7 17" : "M6 12.5l4 4L18 8"} />
          </svg>
          {wrong ? "Wrong" : "Right"}
        </b>
        <p>{way.says}</p>
        <Coloured text={way.code} lang={way.code.startsWith("<") ? "tsx" : undefined} />
      </figcaption>
    </figure>
  );
}

/** The rules in a component's own file, as written there. */
const own = (instructions: string) => (instructions.split(/^## Rules\s*$/m)[1] ?? "").split(/^## /m)[0]!.trim();

const go = (id: string) => (e: React.MouseEvent) => (e.preventDefault(), document.getElementById(id)?.scrollIntoView());

const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const numeral = (i: number) => NUMERALS[i] ?? String(i + 1);
const pageOfGroup = (i: number) => parts.length + 1 + i;

/** The place a line of the contents leads to, and the page number printed there. */
function Line({ to, page, children }: { to: string; page: number; children: React.ReactNode }) {
  return (
    <a href={`#${to}`} onClick={go(to)}>
      <span>{children}</span>
      <i aria-hidden="true" />
      <b>
        <span className="sr-only">page </span>
        {page}
      </b>
    </a>
  );
}

/** The contents, set as in a book: a numeral for each rule, then dots that lead to its page. */
function Contents() {
  return (
    <nav id="contents" className="x-panel x-contents" aria-labelledby="h-contents">
      <h2 id="h-contents">Contents</h2>
      <div>
        <ol>
          {parts.map((part, i) => (
            <li key={part.id}>
              <em>{numeral(i)}</em>
              <Line to={part.id} page={i + 1}>
                {part.title}
              </Line>
            </li>
          ))}
        </ol>
        <ol>
          <li>
            <em>{numeral(parts.length)}</em>
            <Line to="rules-of-each" page={pageOfGroup(0)}>
              Each component&apos;s own rules
            </Line>
            <ul>
              {groups.map((group, i) => (
                <li key={group.slug}>
                  <Line to={`own-${group.slug}`} page={pageOfGroup(i)}>
                    {group.name}
                  </Line>
                </li>
              ))}
            </ul>
          </li>
        </ol>
      </div>
    </nav>
  );
}

/** The foot of a page of the book: its number, and the way back to the contents. */
const Foot = ({ page }: { page: number }) => (
  <p className="x-folio">
    <a href="#contents" onClick={go("contents")}>
      Contents
    </a>
    <span>{page}</span>
  </p>
);

export function RulesPage({ host }: { host: Host }) {
  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={host.href({ kind: "home" })}>
          8GN1
        </a>
        <h1 className="x-h1">Rule Book</h1>
        <p className="x-lede">{rulesLede}</p>
      </div>
      <div className="x-wrap">
        <Contents />
      </div>
      <div className="x-wrap x-book">
        {parts.map((part, i) => (
          <section key={part.id} id={part.id} aria-labelledby={`h-${part.id}`}>
            <h2 id={`h-${part.id}`} className="x-sect">
              <span className="x-numeral">{numeral(i)}</span> {part.title}
            </h2>
            {WAYS[part.title] ? (
              <div className="x-ways">
                <Side way={WAYS[part.title]!.right} />
                <Side way={WAYS[part.title]!.wrong} wrong />
              </div>
            ) : null}
            <div className="x-book-words">
              <Words>{part.body}</Words>
            </div>
            <Foot page={i + 1} />
          </section>
        ))}
        <section id="rules-of-each" aria-labelledby="h-rules-of-each">
          <h2 id="h-rules-of-each" className="x-sect">
            <span className="x-numeral">{numeral(parts.length)}</span> Each component&apos;s own rules
          </h2>
          <p className="x-lede">On top of these, a component has rules of its own. The checker names them by number, so a message leads straight to one. Open a component to read its rules.</p>
          {groups.map((group, i) => (
            <div key={group.slug} id={`own-${group.slug}`} className="x-book-group">
              <h3>
                {group.name} <small>page {pageOfGroup(i)}</small>
              </h3>
              <div>
                {group.entries.map((entry) => {
                  const text = own(entry.instructions);
                  return text ? (
                    <details key={entry.slug}>
                      <summary>{entry.title}</summary>
                      <Words>{text}</Words>
                      <a className="x-more" href={host.href({ kind: "component", slug: entry.slug })}>
                        See {entry.title}
                      </a>
                    </details>
                  ) : null;
                })}
              </div>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
