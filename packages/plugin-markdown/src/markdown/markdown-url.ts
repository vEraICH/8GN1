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

/** A host with a port, as `example.com:8080`: the URL parser would read what stands before the colon as a scheme. A dot
 *  or `localhost` tells it from `javascript:1`. */
const HOST_AND_PORT = /^(localhost|[^/:?#@]+\.[^/:?#@]+):\d+([/?#]|$)/i;
/** A folder, as in `docs/guide/x.md`: no dot and no port, so it names no site. */
const FOLDER = /^(?!localhost\/)[^/.:?#@\\]+\//i;
const EMAIL = /^[^\s@/:?#\\]+@[^\s@/:?#\\]+\.[^\s@/:?#\\]+$/;

/**
 * The address a link gets from what a person TYPED in the rich editor's panel, or "" when it cannot be used. `example.com`
 * gets `https://` and an e-mail address `mailto:`; an address with a scheme, or one that begins with `/`, `#`, `.` or a folder
 * (`docs/x.md`), is taken as typed. What may be stored is `editorLinkUrl`'s to say, asked after the addition. Before it: a space or a control
 * character inside refuses the address, and so does a whole address that the URL parser cannot read.
 */
export function typedLinkUrl(typed: string): string {
  const u = typed.trim();
  // eslint-disable-next-line no-control-regex -- the URL parser takes these out, and `java<tab>script:` would pass as words
  if (u === "" || /[\s\u0000-\u001f\u007f]/.test(u)) return "";
  if (/^[/#.\\]/.test(u) || FOLDER.test(u)) return editorLinkUrl(u); // a place beside the text, or one that is refused
  const scheme = /^[a-z][a-z0-9+.-]*:/i.test(u) && !HOST_AND_PORT.test(u);
  const whole = scheme ? u : `${EMAIL.test(u) ? "mailto:" : "https://"}${u}`;
  // `editorLinkUrl` keeps what the URL parser cannot read, as a relative reference. A whole address has to be read.
  return safeMarkdownUrl(whole) === "" ? "" : editorLinkUrl(whole);
}
