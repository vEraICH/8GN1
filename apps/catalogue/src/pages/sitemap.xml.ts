import { entries } from "../components";
import { SITE } from "../site/agent-files";
import { groups } from "../site/groups";

/** Every page file is in the list by itself, so a new page needs no line here. A frame holds one sample and is no page. */
const files = Object.keys(import.meta.glob("./**/*.astro"))
  .filter((file) => !file.includes("[") && file !== "./frame.astro")
  .map((file) => file.replace(/^\.\//, "").replace(/(index)?\.astro$/, (_, index) => (index ? "" : "/")));

export function GET() {
  const pages = [...files, ...entries.map((entry) => `components/${entry.slug}/`), ...groups.map((group) => `groups/${group.slug}/`)].sort();
  const xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...pages.map((page) => `  <url><loc>${SITE}${page}</loc></url>`), "</urlset>", ""].join("\n");
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
