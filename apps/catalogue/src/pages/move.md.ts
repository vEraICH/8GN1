// The page about moving as plain text, for an agent that fetches the address and wants the words only.
import { moveLede, moveText, plain } from "../site/start-text";

export function GET() {
  return new Response(plain("Moving to the 8GN1 package", moveLede, "https://8gn1.dev/move/", moveText), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
