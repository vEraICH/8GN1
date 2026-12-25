// The Get started page as plain text, for an agent that fetches the address and wants the words only.
import { startText } from "../site/start-text";

export function GET() {
  const body = `# Get started with 8GN1\n\nFour steps, from an empty project to an agent that checks its own work. A fifth part is for a project that already has these components.\n\nThe page with its layout: https://veraich.github.io/8GN1/start/\n${startText}\n`;
  return new Response(body, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
