import * as React from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@8gn1/ui";
import { listRoom, written } from "../written-text";
import { safeMarkdownUrl } from "./markdown-url";
import { ScrollStop } from "./scroll-stop";

/**
 * The ONE way the product shows markdown a person or an agent wrote — descriptions, comments, agent notes,
 * relay cards, a decision's why, the ship note. Safe by construction, not by sanitising afterwards:
 *   - no raw HTML (there is no `rehype-raw`): `<script>`, `<img onerror>`, `<svg>` in the text show up as literal text, never as elements;
 *   - images are not elements here at all (`disallowedElements`): nothing is fetched on a reader's behalf;
 *   - a link keeps only `http:`, `https:`, `mailto:` and `#anchors` (`urlTransform`); `javascript:`, `data:`, `vbscript:`, relative and
 *     protocol-relative links are dropped, so the text stays and the link goes;
 *   - every link opens in a new tab with `rel="noopener noreferrer nofollow"`;
 *   - styled with design tokens only. Over 100 kB it is not parsed at all: plain text, with a note;
 *   - a block of code or a table that is wider than the text scrolls sideways, and the keys reach it (`ScrollStop`).
 */
export const MARKDOWN_MAX_BYTES = 100 * 1024;

export { safeMarkdownUrl };

type Decorate = (text: string) => React.ReactNode;

/** Run `decorate` over the plain-text children of an element (and nowhere else): how a caller highlights `@mentions` without the renderer knowing
 *  what a mention is. Code is never decorated. */
const deco = (children: React.ReactNode, decorate: Decorate | undefined): React.ReactNode =>
  decorate ? React.Children.map(children, (c) => (typeof c === "string" ? decorate(c) : c)) : children;

type Hast = { type: string; tagName?: string; value?: string; children?: Hast[] };
const INLINE = new Set(["a", "br", "code", "del", "em", "input", "strong", "sup"]);
const isBlock = (node: Hast | undefined) => node === undefined || (node.type === "element" && !INLINE.has(node.tagName ?? ""));

const HOLDS_BLOCKS = new Set(["li", "blockquote"]);

/** A line break in the text is drawn as one, in a paragraph and in a list item. But the parser also puts a line break of its own between the
 *  blocks in a list item and in a quote inside one, and after a hard break. Drawn too, the first pushes the text off the line of its number
 *  and leaves an empty line under a nested list, and the second makes one break two. So the parser's own go, and the writer's stay.
 *  The space it puts between the box of a task and its text goes too: the box stands in the margin, and the text starts where the text of
 *  every other item does. */
const onlyTheWritersSpace = () => (tree: Hast) => {
  const walk = (node: Hast) => {
    if (!node.children) return;
    const all = node.children;
    node.children = all.filter((child, i) => {
      if (child.type !== "text") return true;
      if (child.value === " ") return all[i - 1]?.tagName !== "input";
      if (child.value !== "\n") return true;
      return !(all[i - 1]?.tagName === "br" || (HOLDS_BLOCKS.has(node.tagName ?? "") && (isBlock(all[i - 1]) || isBlock(all[i + 1]))));
    });
    node.children.forEach(walk);
  };
  walk(tree);
};

/** The names of the two boxes that may scroll, as a screen reader says them. */
type Names = { code: string; table: string };

const buildComponents = (names: Names, decorate?: Decorate): Components => ({
  a: ({ href, children }) =>
    href && !href.startsWith("#") ? (
      <a href={href} target="_blank" rel="noopener noreferrer nofollow" className={cn(written.a, "focus-ring")}>
        {children}
      </a>
    ) : href ? (
      <a href={href} className={cn(written.a, "focus-ring")}>
        {children}
      </a>
    ) : (
      <span>{children}</span>
    ),
  h1: ({ children }) => <h3 className={written.h1}>{children}</h3>,
  h2: ({ children }) => <h4 className={written.h2}>{children}</h4>,
  h3: ({ children }) => <h5 className={written.h3}>{children}</h5>,
  h4: ({ children }) => <h6 className={written.h4}>{children}</h6>,
  h5: ({ children }) => <h6 className={written.h4}>{children}</h6>,
  h6: ({ children }) => <h6 className={written.h4}>{children}</h6>,
  p: ({ children }) => <p className="whitespace-pre-line">{deco(children, decorate)}</p>,
  ul: ({ children }) => <ul className={written.ul}>{children}</ul>,
  ol: ({ children, node, start }) => (
    <ol start={start} className={written.ol} style={{ paddingInlineStart: listRoom(start ?? 1, node?.children.filter((child) => child.type === "element").length ?? 0) }}>
      {children}
    </ol>
  ),
  li: ({ children, className }) => <li className={cn(written.li, "whitespace-pre-line", className?.includes("task-list-item") && "list-none")}>{deco(children, decorate)}</li>,
  // The box of a task takes no room in the line: its width and the space after it are the margin before it.
  input: ({ checked, type }) =>
    type === "checkbox" ? <input type="checkbox" checked={!!checked} readOnly disabled aria-label={checked ? "done" : "not done"} className="-ms-5 me-1.5 size-3.5 align-middle accent-primary" /> : null,
  blockquote: ({ children }) => <blockquote className={written.blockquote}>{children}</blockquote>,
  hr: () => <hr className={written.hr} />,
  strong: ({ children }) => <strong className={written.strong}>{deco(children, decorate)}</strong>,
  em: ({ children }) => <em className="italic">{deco(children, decorate)}</em>,
  del: ({ children }) => <del className={written.del}>{children}</del>,
  code: ({ children, className }) => <code className={cn(written.code, className)}>{children}</code>,
  pre: ({ children }) => (
    <ScrollStop as="pre" name={names.code} className={cn(written.pre, "focus-ring-inside")}>
      {children}
    </ScrollStop>
  ),
  table: ({ children }) => (
    <ScrollStop as="div" name={names.table} className="overflow-x-auto focus-ring-inside">
      <table className={written.table}>{children}</table>
    </ScrollStop>
  ),
  th: ({ children, style }) => <th style={style} className={written.th}>{children}</th>,
  td: ({ children, style }) => <td style={style} className={written.td}>{deco(children, decorate)}</td>,
});

export type MarkdownProps = {
  /** The markdown source. */
  children: string;
  className?: string;
  /** Applied to the plain text of paragraphs, list items, emphasis and table cells (never to code or link text), e.g. to highlight `@mentions`. */
  decorateText?: Decorate;
  "data-testid"?: string;
  /** What a screen reader calls a block of code that scrolls sideways. */
  codeLabel?: string;
  /** What a screen reader calls a table that scrolls sideways. */
  tableLabel?: string;
};

export function Markdown({ children, className, decorateText, "data-testid": testId, codeLabel = "Code", tableLabel = "Table" }: MarkdownProps) {
  const components = React.useMemo(() => buildComponents({ code: codeLabel, table: tableLabel }, decorateText), [codeLabel, tableLabel, decorateText]);
  const base = cn(written.text, "break-words", className);
  if (new TextEncoder().encode(children).length > MARKDOWN_MAX_BYTES) {
    return (
      <div data-8gn1-markdown="" className={base} data-testid={testId}>
        <p className="text-small role-subtle">This text is too long to format ({Math.round(MARKDOWN_MAX_BYTES / 1024)} kB or more), so it is shown as plain text.</p>
        <pre className="whitespace-pre-wrap font-sans">{children}</pre>
      </div>
    );
  }
  return (
    <div data-8gn1-markdown="" className={base} data-testid={testId}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[onlyTheWritersSpace]} disallowedElements={["img"]} urlTransform={safeMarkdownUrl} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
