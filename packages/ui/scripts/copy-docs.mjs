#!/usr/bin/env node
// Copies each component's instructions file, and the index, into the built
// package, next to the component it describes. An agent working in a client
// project reads them from the installed package.

import { copyFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const from = join(root, "src/components");
const to = join(root, "dist/components");

let copied = 0;
const copy = (rel) => {
  mkdirSync(dirname(join(to, rel)), { recursive: true });
  copyFileSync(join(from, rel), join(to, rel));
  copied++;
};

// The index and the rules that hold for every component.
for (const f of ["index.md", "rules.md"]) if (existsSync(join(from, f))) copy(f);
for (const d of readdirSync(from, { withFileTypes: true })) {
  if (d.isDirectory() && existsSync(join(from, d.name, `${d.name}.md`))) copy(join(d.name, `${d.name}.md`));
}

// The blocks: each recipe, its example and its composition, as text. Nothing here is compiled or exported as code.
const blocksFrom = join(root, "src/blocks");
const blocksTo = join(root, "dist/blocks");
if (existsSync(blocksFrom)) {
  const put = (rel) => {
    mkdirSync(dirname(join(blocksTo, rel)), { recursive: true });
    copyFileSync(join(blocksFrom, rel), join(blocksTo, rel));
    copied++;
  };
  if (existsSync(join(blocksFrom, "index.md"))) put("index.md");
  for (const d of readdirSync(blocksFrom, { withFileTypes: true })) {
    if (!d.isDirectory()) continue;
    for (const end of [".md", ".example.tsx", ".composition.json"]) if (existsSync(join(blocksFrom, d.name, d.name + end))) put(join(d.name, d.name + end));
  }
}
console.log(`docs: ${copied} file${copied === 1 ? "" : "s"} copied into dist.`);
