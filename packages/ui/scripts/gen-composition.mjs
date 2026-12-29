#!/usr/bin/env node
// Writes the "Composition" tree in each block's recipe from the block's composition data, so the
// tree a person reads and the data the verifier reads cannot drift apart.
//
//   node scripts/gen-composition.mjs            rewrite every recipe that has the markers
//   node scripts/gen-composition.mjs --check    fail if any recipe is out of date
//
// In <name>.md the tree sits between these two lines:
//   <!-- composition:start -->
//   <!-- composition:end -->

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const blocksDir = join(root, "src/blocks");
const START = "<!-- composition:start -->";
const END = "<!-- composition:end -->";
const check = process.argv.includes("--check");

/** The lines of the tree, as [left, right] pairs: the part with its branches, then what it is for. */
function lines(parts, indent = "") {
  return parts.flatMap((part, i) => {
    const last = i === parts.length - 1;
    const withs = Object.entries(part.with ?? {}).map(([option, value]) => `${option} "${value}"`);
    const most = part.most ? [`at most ${part.most.count} ${part.most.called || "of these"} in all`] : [];
    const note = [part.role, part.count, ...withs, ...most].filter(Boolean).join(", ");
    return [[`${indent}${last ? "└── " : "├── "}${part.part}`, note], ...lines(part.inside ?? [], indent + (last ? "    " : "│   "))];
  });
}

export function tree(data) {
  const on = data.root ? [`on ${data.root.on === "Card" ? "a `Card`" : data.root.on}`, data.root.or && `or on ${data.root.or}`].filter(Boolean).join(", ").replace(/`/g, "") : "";
  // The name stands on a part inside the block, and the block is the component around it: one level more.
  const rows = data.root?.holds
    ? [[data.block, `on the ${data.root.on} that opens it`], [`└── ${data.root.holds}`, ""], ...lines(data.parts, "    ")]
    : [[data.block, on], ...lines(data.parts)];
  const width = Math.max(...rows.map(([left]) => left.length)) + 3;
  return ["```", ...rows.map(([left, right]) => (right ? left.padEnd(width) + right : left)), "```"].join("\n");
}

let stale = 0;
let seen = 0;
for (const dir of existsSync(blocksDir) ? readdirSync(blocksDir, { withFileTypes: true }) : []) {
  if (!dir.isDirectory()) continue;
  const md = join(blocksDir, dir.name, `${dir.name}.md`);
  const json = join(blocksDir, dir.name, `${dir.name}.composition.json`);
  if (!existsSync(md) || !existsSync(json)) continue;
  const text = readFileSync(md, "utf8");
  const from = text.indexOf(START);
  const to = text.indexOf(END);
  if (from < 0 || to < from) {
    console.error(`${dir.name}.md: no composition markers.`);
    stale++;
    continue;
  }
  seen++;
  const next = `${text.slice(0, from + START.length)}\n\n${tree(JSON.parse(readFileSync(json, "utf8")))}\n\n${text.slice(to)}`;
  if (next === text) continue;
  if (check) {
    console.error(`${dir.name}.md: the composition is out of date. Run: pnpm composition`);
    stale++;
  } else {
    writeFileSync(md, next);
    console.log(`${dir.name}.md: updated`);
  }
}
if (stale) process.exit(1);
console.log(`composition: ${seen} recipe${seen === 1 ? "" : "s"} ${check ? "up to date" : "checked"}.`);
