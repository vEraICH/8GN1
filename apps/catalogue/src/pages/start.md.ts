// Get Started as plain text, for an agent that fetches the address and wants the words only.
import { plain, startLede, startText } from "../site/start-text";

export function GET() {
  return new Response(plain("Get Started with 8GN1", startLede, "https://8gn1.dev/start/", startText), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
