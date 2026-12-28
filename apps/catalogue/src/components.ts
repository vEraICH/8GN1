import type { ReactNode } from "react";

// A component is in the catalogue as soon as its folder has both files:
//   <name>.samples.tsx   every named export is one sample
//   <name>.md            its instructions for agents
// Nothing here names a component.

type SampleModule = Record<string, () => ReactNode>;

const sampleModules = import.meta.glob<SampleModule>("../../../packages/ui/src/components/*/*.samples.tsx", { eager: true });
const sampleSources = import.meta.glob<string>("../../../packages/ui/src/components/*/*.samples.tsx", { eager: true, query: "?raw", import: "default" });
const instructionFiles = import.meta.glob<string>("../../../packages/ui/src/components/*/*.md", { eager: true, query: "?raw", import: "default" });

export interface Sample {
  name: string;
  /** The comment written above the sample in its file. */
  note: string;
  /** The sample as written in its file, without the comment above it. */
  code: string;
  render: () => ReactNode;
}

export interface Entry {
  /** Folder name, also used in the address: #button */
  slug: string;
  title: string;
  purpose: string;
  samples: Sample[];
  instructions: string;
}

const folderOf = (path: string) => path.split("/").at(-2)!;

/** Sample names in the order they are written, each with the comment above it and its own code. */
export function describe(source: string): { name: string; note: string; code: string }[] {
  const re = /(?:\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*)?export (?:const|function) (\w+)/g;
  const found = [...source.matchAll(re)];
  return found.map((m, i) => {
    const note = (m[1] ?? "").replace(/^\s*\*\s?/gm, "").replace(/`/g, "").replace(/\s+/g, " ").trim();
    const start = m.index + m[0].lastIndexOf("export ");
    const end = found[i + 1]?.index ?? source.length;
    return { name: m[2]!, note, code: source.slice(start, end).trim() };
  });
}

export const entries: Entry[] = Object.entries(sampleModules)
  .flatMap(([path, module]) => {
    const slug = folderOf(path);
    const mdPath = Object.keys(instructionFiles).find((p) => p.endsWith(`/${slug}/${slug}.md`));
    if (!mdPath) return [];
    // The marker comments are for the options generator, not the reader.
    const instructions = instructionFiles[mdPath]!.replace(/<!--.*?-->\n?/g, "");
    const title = /^# (.+)$/m.exec(instructions)?.[1] ?? slug;
    // Shown as plain text on the site, so the code marks around a name are dropped.
    const purpose = (/## Purpose\s+([^\n]+)/.exec(instructions)?.[1] ?? "").replace(/`/g, "");
    const samples = describe(sampleSources[path] ?? "")
      .filter((s) => typeof module[s.name] === "function")
      .map((s) => ({ ...s, render: module[s.name]! }));
    return [{ slug, title, purpose, samples, instructions }];
  })
  .sort((a, b) => a.title.localeCompare(b.title));
