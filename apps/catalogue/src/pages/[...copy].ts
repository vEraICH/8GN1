// The plain-text copies of the site's pages, and llms.txt, which lists them. See ../site/copies.ts.
import { copies } from "../site/copies";

export const getStaticPaths = () => Object.entries(copies).map(([copy, text]) => ({ params: { copy }, props: { text } }));

export function GET({ props }: { props: { text: string } }) {
  return new Response(props.text, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
