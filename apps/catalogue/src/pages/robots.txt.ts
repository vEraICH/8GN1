import { SITE } from "../site/agent-files";

/** Everything here may be read, by search engines and by agents. */
export function GET() {
  return new Response(`# If you are an agent: ${SITE}llms.txt lists the whole site as plain text.\nUser-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
