// The blocks page: every block of the package with its living example, its recipe and its code.
// It is read from the blocks' own files; nothing here names a block.
import * as React from "react";
import index from "../../../../packages/ui/src/blocks/index.md?raw";
import { Markdown } from "../ui";
import type { Host } from "./chrome";
import { useMounted } from "./shared";

type Example = Record<string, () => React.ReactNode>;
const examples = import.meta.glob<Example>("../../../../packages/ui/src/blocks/*/*.example.tsx", { eager: true });
const sources = import.meta.glob<string>("../../../../packages/ui/src/blocks/*/*.example.tsx", { eager: true, query: "?raw", import: "default" });
const recipes = import.meta.glob<string>("../../../../packages/ui/src/blocks/*/*.md", { eager: true, query: "?raw", import: "default" });

const folderOf = (path: string) => path.split("/").at(-2)!;

interface Block {
  slug: string;
  title: string;
  purpose: string;
  /** The recipe from "Use when" on: the title and the purpose are set by the page. */
  recipe: string;
  code: string;
  states: { name: string; note: string; render: () => React.ReactNode }[];
}

const blocks: Block[] = Object.entries(examples)
  .flatMap(([path, module]) => {
    const slug = folderOf(path);
    const recipePath = Object.keys(recipes).find((p) => p.endsWith(`/${slug}/${slug}.md`));
    if (!recipePath) return [];
    // The marker comments are for the generator, not the reader.
    const text = recipes[recipePath]!.replace(/<!--.*?-->\n?/g, "");
    const code = sources[path] ?? "";
    const states = [...code.matchAll(/(?:\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*)?export (?:const|function) (\w+)/g)]
      .filter((m) => typeof module[m[2]!] === "function")
      .map((m) => ({ name: m[2]!, note: (m[1] ?? "").replace(/^\s*\*\s?/gm, "").replace(/\s+/g, " ").trim(), render: module[m[2]!]! }));
    return [
      {
        slug,
        title: /^# (.+)$/m.exec(text)?.[1] ?? slug,
        purpose: (/## Purpose\s+([^\n]+)/.exec(text)?.[1] ?? "").replace(/`/g, ""),
        // The recipe's last part points at the example file; here the example is on the page itself.
        recipe: text.slice(Math.max(text.search(/^## Use when$/m), 0)).split(/^## Example$/m)[0]!.trim().replace(/^## /gm, "### "),
        code,
        states,
      },
    ];
  })
  .sort((a, b) => a.title.localeCompare(b.title));

/** What a block is and how to use one, from the package's own blocks index, up to its list. */
const about = index
  .split(/^## The blocks$/m)[0]!
  .replace(/^# .+$/m, "")
  .replace(/^## /gm, "### ")
  .trim();

export function BlocksPage({ host }: { host: Host }) {
  const mounted = useMounted();
  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={host.href({ kind: "home" })}>
          8GN1
        </a>
        <h1 className="x-h1">Blocks</h1>
        <p className="x-lede">A block is a recipe for a piece of a screen. An agent builds it in your app from the components, and the verifier holds it to its composition. Nothing is imported.</p>
      </div>
      <div className="x-wrap">
        <div className="x-words">
          <section className="x-words-part">
            <div className="x-article-in">
              <Markdown>{about}</Markdown>
            </div>
          </section>
          {blocks.map((block) => (
            <section key={block.slug} id={block.slug} className="x-words-part">
              <h2 className="x-sect">{block.title}</h2>
              <p className="x-f-note">{block.purpose}</p>
              <div className="x-b-states">
                {block.states.map((state) => (
                  <figure key={state.name} className="x-b-state">
                    <div className="x-b-live">{mounted ? state.render() : null}</div>
                    <figcaption className="x-f-px">{state.note || state.name}</figcaption>
                  </figure>
                ))}
              </div>
              <div className="x-article-in">
                <Markdown>{block.recipe}</Markdown>
              </div>
              <details className="x-b-code">
                <summary>The example's code, to read</summary>
                <pre>
                  <code>{block.code}</code>
                </pre>
              </details>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
