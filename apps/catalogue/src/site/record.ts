// The words of the two pages that keep a record: what each release changed, and how far accessibility has got.
import accessibility from "../../../../ACCESSIBILITY.md?raw";
import words from "./words/releases.md?raw";

export const releasesLede = "What changed in each version of @8gn1/ui, and what to look at when you update.";

export interface Release {
  version: string;
  date: string;
  /** How far along the release is, such as "Pre-alpha". A stable one says nothing. */
  stage?: string;
  body: string;
}

/** Newest first, as written. The line under a version's heading is its date and, after a dot, its stage. */
export const releases: Release[] = words
  .split(/^## /m)
  .slice(1)
  .map((block) => {
    const [version = "", line = "", ...body] = block.split("\n");
    const [date = "", stage] = line.split(" · ").map((part) => part.trim());
    return { version: version.trim(), date, stage, body: body.join("\n").trim() };
  });

/** The newest version that is out. */
export const newest = releases[0]!.version;

/** What a stage asks of a reader, whichever it is. */
export const STAGE_MEANS = "Names, options and how components look can still change before v1.0.";

/** The bar at the top of the first page, and a line in llms.txt: the stage of the newest release. A release without a
    stage takes both away. */
export const early = releases[0]!.stage ? { label: releases[0]!.stage, says: STAGE_MEANS, more: "Each release says what to check" } : undefined;

export const UPDATE = "npm install @8gn1/ui@latest";
export const releaseUrl = (version: string) => `https://github.com/vEraICH/8GN1/releases/tag/v${version}`;

export const releasesText = [
  "## Update",
  "",
  "```sh",
  UPDATE,
  "```",
  "",
  ...(early ? [`${early.label}: ${early.says}`, ""] : []),
  ...releases.flatMap((r) => [`## ${r.version}`, "", `${r.date}${r.stage ? ` · ${r.stage}` : ""} · [On GitHub](${releaseUrl(r.version)})`, "", r.body, ""]),
].join("\n");

export const accessibilityLede = "What is built in, what is checked, and the gaps we know of.";

/** The repository's own statement, without its title: the page has that. */
export const accessibilityText = accessibility.replace(/^# .+\n+/, "");
