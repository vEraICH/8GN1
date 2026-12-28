import type { ReactNode } from "react";
import { describe, type Sample } from "./components";

// A plug-in is on the site as soon as packages/plugin-<name> has a component with its samples and instructions,
// found as 8GN1's own components are (components.ts) and kept apart from them.
// Nothing here names a plug-in.

type SampleModule = Record<string, () => ReactNode>;

const manifests = import.meta.glob<{ plugin: string }>("../../../packages/plugin-*/manifest.json", { eager: true, import: "default" });
const sampleModules = import.meta.glob<SampleModule>("../../../packages/plugin-*/src/*/*.samples.tsx", { eager: true });
const sampleSources = import.meta.glob<string>("../../../packages/plugin-*/src/*/*.samples.tsx", { eager: true, query: "?raw", import: "default" });
const instructionFiles = import.meta.glob<string>("../../../packages/plugin-*/src/*/*.md", { eager: true, query: "?raw", import: "default" });

// Each plug-in's own stylesheet, after the theme, as a client loads it.
import.meta.glob("../../../packages/plugin-*/src/styles.css", { eager: true });

export interface PluginPart {
  title: string;
  purpose: string;
  samples: Sample[];
}

export interface Plugin {
  /** The package's name. */
  name: string;
  parts: PluginPart[];
}

export const plugins: Plugin[] = Object.entries(manifests)
  .map(([manifestPath, manifest]) => {
    const folder = manifestPath.slice(0, -"manifest.json".length);
    const parts = Object.entries(sampleModules)
      .filter(([path]) => path.startsWith(folder))
      .map(([path, module]) => {
        const instructions = instructionFiles[path.replace(/\.samples\.tsx$/, ".md")] ?? "";
        const samples = describe(sampleSources[path] ?? "")
          .filter((s) => typeof module[s.name] === "function")
          .map((s) => ({ ...s, render: module[s.name]! }));
        return {
          title: /^# (.+)$/m.exec(instructions)?.[1] ?? path.split("/").at(-2)!,
          purpose: (/## Purpose\s+([^\n]+)/.exec(instructions)?.[1] ?? "").replace(/`/g, ""),
          samples,
        };
      })
      .sort((a, b) => a.title.localeCompare(b.title));
    return { name: manifest.plugin, parts };
  })
  .sort((a, b) => a.name.localeCompare(b.name));
