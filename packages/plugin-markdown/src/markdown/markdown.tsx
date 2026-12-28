import * as React from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "../../lib/cn";
import { safeMarkdownUrl } from "./markdown-url";

/**
 * The ONE way the product shows markdown a person or an agent wrote — descriptions, comments, agent notes,
 * relay cards, a decision's why, the ship note. Safe by construction, not by sanitising afterwards:
 *   - no raw HTML (there is no `rehype-raw`): `<script>`, `<img onerror>`, `<svg>` in the text show up as literal text, never as elements;
 *   - images are not elements here at all (`disallowedElements`): nothing is fetched on a reader's behalf;
 *   - a link keeps only `http:`, `https:`, `mailto:` and `#anchors` (`urlTransform`); `javascript:`, `data:`, `vbscript:`, relative and
 *     protocol-relative links are dropped, so the text stays and the link goes;
 *   - every link opens in a new tab with `rel="noopener noreferrer nofollow"`;
 *   - styled with design tokens only. Over 100 kB it is not parsed at all: plain text, with a note.
 */
export const MARKDOWN_MAX_BYTES = 100 * 1024;

export { safeMarkdownUrl };

type Decorate = (text: string) => React.ReactNode;

/** Run `decorate` over the plain-text children of an element (and nowhere else): how a caller highlights `@mentions` without the renderer knowing
 *  what a mention is. Code is never decorated. */
const deco = (children: React.ReactNode, decorate: Decorate | undefined): React.ReactNode =>
  decorate ? React.Children.map(children, (c) => (typeof c === "string" ? decorate(c) : c)) : children;

const buildComponents = (decorate?: Decorate): Components => ({
  a: ({ href, children }) =>
    href && !href.startsWith("#") ? (
      <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="text-accent-text underline underline-offset-2 break-words">
        {children}
      </a>
    ) : href ? (
      <a href={href} className="text-accent-text underline underline-offset-2">
        {children}
      </a>
    ) : (
      <span>{children}</span>
    ),
  h1: ({ children }) => <h3 className="mt-3 text-base font-semibold text-foreground first:mt-0">{children}</h3>,
  h2: ({ children }) => <h4 className="mt-3 text-sm font-semibold text-foreground first:mt-0">{children}</h4>,
  h3: ({ children }) => <h5 className="mt-2 text-sm font-semibold text-foreground first:mt-0">{children}</h5>,
  h4: ({ children }) => <h6 className="mt-2 text-xs font-semibold uppercase tracking-wide text-muted first:mt-0">{children}</h6>,
  h5: ({ children }) => <h6 className="mt-2 text-xs font-semibold uppercase tracking-wide text-muted first:mt-0">{children}</h6>,
  h6: ({ children }) => <h6 className="mt-2 text-xs font-semibold uppercase tracking-wide text-muted first:mt-0">{children}</h6>,
  p: ({ children }) => <p className="text-foreground-2 break-words whitespace-pre-line">{deco(children, decorate)}</p>,
  ul: ({ children, className }) => (
    <ul className={cn("flex flex-col gap-0.5 pl-5", className?.includes("contains-task-list") ? "[list-style:none] pl-0" : "[list-style:disc]")}>{children}</ul>
  ),
  ol: ({ children }) => <ol className="flex flex-col gap-0.5 pl-5 [list-style:decimal]">{children}</ol>,
  li: ({ children, className }) => <li className={cn("break-words whitespace-pre-line", className?.includes("task-list-item") && "flex items-start gap-1.5")}>{deco(children, decorate)}</li>,
  input: ({ checked, type }) =>
    type === "checkbox" ? <input type="checkbox" checked={!!checked} readOnly disabled aria-label={checked ? "done" : "not done"} className="mt-1 accent-[var(--primary)]" /> : null,
  blockquote: ({ children }) => <blockquote className="border-l-2 border-border-strong pl-3 text-muted">{children}</blockquote>,
  hr: () => <hr className="border-border" />,
  strong: ({ children }) => <strong className="font-semibold text-foreground">{deco(children, decorate)}</strong>,
  em: ({ children }) => <em className="italic">{deco(children, decorate)}</em>,
  del: ({ children }) => <del className="text-muted">{children}</del>,
  code: ({ children, className }) =>
    className?.startsWith("language-") ? (
      <code className={cn("font-mono text-xs", className)}>{children}</code>
    ) : (
      <code className="rounded-[4px] bg-surface-2 px-1 py-0.5 font-mono text-[0.85em]">{children}</code>
    ),
  pre: ({ children }) => <pre className="overflow-x-auto rounded-md border border-border bg-surface-2 p-2.5 font-mono text-xs text-foreground">{children}</pre>,
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-xs">{children}</table>
    </div>
  ),
  th: ({ children, style }) => <th style={style} className="border border-border bg-surface-2 px-2 py-1 font-semibold text-foreground">{children}</th>,
  td: ({ children, style }) => <td style={style} className="border border-border px-2 py-1 text-foreground-2">{deco(children, decorate)}</td>,
});

export type MarkdownProps = {
  /** The markdown source. */
  children: string;
  className?: string;
  /** Applied to the plain text of paragraphs, list items, emphasis and table cells (never to code or link text), e.g. to highlight `@mentions`. */
  decorateText?: Decorate;
  "data-testid"?: string;
};

const PLAIN = buildComponents();

export function Markdown({ children, className, decorateText, "data-testid": testId }: MarkdownProps) {
  const components = React.useMemo(() => (decorateText ? buildComponents(decorateText) : PLAIN), [decorateText]);
  const base = cn("flex flex-col gap-2 text-sm text-foreground", className);
  if (new TextEncoder().encode(children).length > MARKDOWN_MAX_BYTES) {
    return (
      <div className={base} data-testid={testId}>
        <p className="text-xs text-muted">This text is too long to format ({Math.round(MARKDOWN_MAX_BYTES / 1024)} kB or more), so it is shown as plain text.</p>
        <pre className="whitespace-pre-wrap break-words font-sans text-sm text-foreground-2">{children}</pre>
      </div>
    );
  }
  return (
    <div className={base} data-testid={testId}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} disallowedElements={["img"]} urlTransform={safeMarkdownUrl} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
