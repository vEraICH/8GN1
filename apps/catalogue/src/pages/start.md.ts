// Get started as plain text, for an agent that fetches the address and wants the words only.
import { plain, startLede, startText } from "../site/start-text";

export function GET() {
  return new Response(plain("Get started with 8GN1", startLede, "https://veraich.github.io/8GN1/start/", startText), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
