// The words of the two pages that keep a record: what each release changed, and how far accessibility has got.
import accessibility from "../../../../ACCESSIBILITY.md?raw";
import words from "./words/releases.md?raw";

export const releasesLede = "What changed in each version of @8gn1/ui, and what to look at when you update.";

export interface Release {
  version: string;
  date: string;
  body: string;
}

/** Newest first, as written. The line under a version's heading is its date. */
export const releases: Release[] = words
  .split(/^## /m)
  .slice(1)
  .map((block) => {
    const [version = "", date = "", ...body] = block.split("\n");
    return { version: version.trim(), date: date.trim(), body: body.join("\n").trim() };
  });

export const UPDATE = "npm install @8gn1/ui@latest";
export const releaseUrl = (version: string) => `https://github.com/vEraICH/8GN1/releases/tag/v${version}`;

export const releasesText = [
  "## Update",
  "",
  "```sh",
  UPDATE,
  "```",
  "",
  ...releases.flatMap((r) => [`## ${r.version}`, "", `${r.date} · [On GitHub](${releaseUrl(r.version)})`, "", r.body, ""]),
].join("\n");

export const accessibilityLede = "What is built in, what is checked, and the gaps we know of.";

/** The repository's own statement, without its title: the page has that. */
export const accessibilityText = accessibility.replace(/^# .+\n+/, "");
