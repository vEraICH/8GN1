/**
 * The one rule for which URLs a markdown link may carry, kept in a module with no dependencies so the lazy-loaded rich editor can
 * use the SAME rule as the reader without pulling the markdown renderer into its chunk.
 */
const ALLOWED_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

/** The URL an element may carry, or "" (which drops the attribute). An absolute URL is parsed by the URL parser itself, so `java\nscript:` and
 *  `&#106;avascript:` forms cannot pass as something harmless-looking; a relative or protocol-relative URL is refused. */
export function safeMarkdownUrl(url: string): string {
  const u = url.trim();
  if (u.startsWith("#")) return u;
  try {
    return ALLOWED_PROTOCOLS.has(new URL(u).protocol) ? u : "";
  } catch {
    return "";
  }
}


/**
 * The URL the rich EDITOR may hold in a link: everything `safeMarkdownUrl` keeps, plus a RELATIVE reference written as it was (`docs/guide/x.md`, `/settings`).
 * The reader drops a relative link when it draws one (it shows the words only), but real descriptions carry them (ten of the seventy-four in the editor gate are
 * links to files in the repository), and an editor that turned them into plain text could not give those texts back unchanged. A relative reference cannot run
 * script. What is still refused, here as in the reader: any URL with a scheme other than http, https or mailto (`javascript:`, `data:`, `vbscript:`, `file:`,
 * `tel:`, and the forms the URL parser reads as those), and a protocol-relative one (`//host`, `\\host`), which names another site.
 */
export function editorLinkUrl(url: string): string {
  const safe = safeMarkdownUrl(url);
  if (safe !== "") return safe;
  const u = url.trim();
  if (u === "" || /^[\\/]{2}/.test(u) || u.startsWith("\\")) return "";
  try {
    new URL(u); // it has a scheme (and safeMarkdownUrl refused it)
    return "";
  } catch {
    return u; // no scheme: a relative reference, kept as written
  }
}
