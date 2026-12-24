// The two pages of words: Get started, and the manifesto.
import manifesto from "../../../../design-system-manifesto.md?raw";
import { Markdown } from "../ui";
import type { Host } from "./chrome";
import { checkYourWork } from "./groups";

const START = `
## 1. Install the package

The components, their instruction files and the checker come together. From version 0.1.0.

\`\`\`sh
npm install @8gn1/ui
\`\`\`

It works with any React framework. It needs React 18 or 19 and Tailwind CSS 4.

## 2. Import the theme

In one of your CSS files, after Tailwind. This is all the styling set-up there is: the theme also tells Tailwind where the components are.

\`\`\`css
@import "tailwindcss";
@import "@8gn1/ui/styles/theme.css";
\`\`\`

There are two themes, light and dark. Light is the default. For dark, set \`data-theme="dark"\` on the \`<html>\` element.

Your brand colour is one value. Set \`--brand-accent\` on \`<html>\` and every component follows, in both themes.

## 3. Point your agent at the index

One file lists every component in its group, where its instructions are and how to check the work:

\`\`\`text
node_modules/@8gn1/ui/dist/components/index.md
\`\`\`

Add a line to the note your agent reads when it starts, such as \`AGENTS.md\`:

\`\`\`text
Before you write interface code, read node_modules/@8gn1/ui/dist/components/index.md.
\`\`\`

## 4. Check your work
`;

/** A text cut at its second-level headings, so each can be set in the site's own heading size. */
function sections(text: string) {
  return text
    .split(/^## /m)
    .map((block, i) => (i === 0 ? { title: "", body: block.trim() } : { title: block.split("\n")[0]!.trim(), body: block.split("\n").slice(1).join("\n").trim() }))
    .filter((s) => s.title || s.body);
}

function Article({ host, crumb, title, lede, children }: { host: Host; crumb: string; title: string; lede: string; children: string }) {
  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={host.href({ kind: "home" })}>
          {crumb}
        </a>
        <h1 className="x-h1">{title}</h1>
        <p className="x-lede">{lede}</p>
      </div>
      <div className="x-wrap">
        <div className="x-words">
          {sections(children).map((section, i) => (
            <section key={i} className="x-words-part">
              {section.title ? <h2 className="x-sect">{section.title}</h2> : null}
              <div className="x-article-in">
                <Markdown>{section.body}</Markdown>
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}

export function StartPage({ host }: { host: Host }) {
  // The last part is the package's own text, so the site cannot say something the package does not.
  return (
    <Article host={host} crumb="8GN1" title="Get started" lede="Four steps, from an empty project to an agent that checks its own work.">
      {`${START}\n${checkYourWork}`}
    </Article>
  );
}

export function ManifestoPage({ host }: { host: Host }) {
  const body = manifesto.replace(/^# .+\n+/, "");
  const title = /^# (.+)$/m.exec(manifesto)?.[1] ?? "Manifesto";
  return (
    <Article host={host} crumb="8GN1" title={title} lede="What 8GN1 is for, and what decides when a choice is unclear.">
      {body}
    </Article>
  );
}
