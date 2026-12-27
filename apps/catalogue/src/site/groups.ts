// The groups, read from the package's component index. They are written there and nowhere else.
import index from "../../../../packages/ui/src/components/index.md?raw";
import { entries, type Entry } from "./shared";

export interface Group {
  /** As written in the index: "Layout and content". */
  name: string;
  /** For an address: "layout-and-content". */
  slug: string;
  entries: Entry[];
}

const listed = index
  .split(/^## (?:Blocks|Check your work)$/m)[0]!
  .split(/^## /m)
  .slice(1)
  .map((block) => ({
    name: block.split("\n")[0]!.trim(),
    slugs: [...block.matchAll(/\]\(([a-z-]+)\/\1\.md\)/g)].map((m) => m[1]!),
  }));

const placed = new Set(listed.flatMap((g) => g.slugs));
const rest = entries.filter((e) => !placed.has(e.slug));
const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** Every component, in its group. One that the index does not list is shown under "Other", never dropped. */
export const groups: Group[] = [
  ...listed.map((g) => ({ name: g.name, slug: slugOf(g.name), entries: g.slugs.map((s) => entries.find((e) => e.slug === s)).filter((e): e is Entry => Boolean(e)) })),
  ...(rest.length ? [{ name: "Other", slug: "other", entries: rest }] : []),
].filter((g) => g.entries.length > 0);

export const groupOf = (slug: string) => groups.find((g) => g.entries.some((e) => e.slug === slug));

/** Every component in the order of the groups: what "previous" and "next" follow. */
export const ordered: Entry[] = groups.flatMap((g) => g.entries);

/** The index's own text on checking your work, for the Get started page. */
export const checkYourWork = (index.split(/^## Check your work$/m)[1] ?? "").trim();
