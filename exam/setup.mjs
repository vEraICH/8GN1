#!/usr/bin/env node
// Makes the empty client project one agent works in.
//
//   node exam/setup.mjs <folder> --package <file.tgz> [--without]
//   node exam/setup.mjs <folder> --package <ui.tgz> --for-apps [--plugins <a.tgz,b.tgz>]
//
// --for-apps is the project an intention is built in (exam/build.mjs): plug-ins and their engines, a build
// that works from any folder, and JSON files that can be imported. Its note is written by exam/apps.mjs.
//
// --without is the "without instructions" condition: every instruction file and the package's README are
// removed after the install, and the project note does not say where instructions are.
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { EXAM, args, fail, files, run } from "./lib.mjs";

const a = args();
const dest = a._[0] && resolve(a._[0]);
if (!dest || !a.package) fail("Usage: node exam/setup.mjs <folder> --package <file.tgz> [--without]");
const tgz = resolve(String(a.package));
if (!existsSync(tgz)) fail(`No package file at ${tgz}. Make one with "pnpm pack" in packages/ui.`);
if (existsSync(dest) && readdirSync(dest).length > 0) fail(`${dest} is not empty. Give a new folder.`);

cpSync(join(EXAM, "project"), dest, { recursive: true });
const manifest = JSON.parse(readFileSync(join(dest, "package.json"), "utf8"));
manifest.dependencies["@8gn1/ui"] = `file:${tgz}`;
for (const given of a["for-apps"] && a.plugins ? String(a.plugins).split(",") : []) {
  const file = resolve(given);
  if (!existsSync(file)) fail(`No package file at ${file}.`);
  const plugin = JSON.parse(execFileSync("tar", ["-xzOf", file, "package/package.json"], { encoding: "utf8" }));
  manifest.dependencies[plugin.name] = `file:${file}`;
  // Its engines, the optional ones too: the agent has no network to add one.
  for (const [name, range] of Object.entries(plugin.peerDependencies ?? {})) {
    if (!name.startsWith("@8gn1/") && !["react", "react-dom"].includes(name)) manifest.dependencies[name] = range;
  }
}
writeFileSync(join(dest, "package.json"), `${JSON.stringify(manifest, null, 2)}\n`);
if (a["for-apps"]) {
  const change = (name, from, to) => {
    const text = readFileSync(join(dest, name), "utf8");
    if (!text.includes(from)) fail(`exam/project/${name} has changed, and exam/setup.mjs no longer knows it.`);
    writeFileSync(join(dest, name), text.replace(from, to));
  };
  change("vite.config.ts", "defineConfig({ plugins", 'defineConfig({ base: "./", plugins');
  change("tsconfig.json", '"strict": true,', '"strict": true,\n    "resolveJsonModule": true,');
}

const install = run("npm", ["install", "--no-audit", "--no-fund"], { cwd: dest });
if (install.code !== 0) fail(`npm install failed in ${dest}:\n${install.stderr.slice(-2000)}`);

const pkg = join(dest, "node_modules", "@8gn1", "ui");
let removed = 0;
if (a.without) {
  for (const file of files(join(pkg, "dist"), /\.md$/)) {
    rmSync(join(pkg, "dist", file));
    removed++;
  }
  if (existsSync(join(pkg, "README.md"))) {
    rmSync(join(pkg, "README.md"));
    removed++;
  }
}

if (a["for-apps"]) {
  console.log(JSON.stringify({ folder: dest, condition: "app" }));
  process.exit(0);
}

// The same note under both names agents look for.
const note = readFileSync(join(EXAM, "notes", a.without ? "without.md" : "with.md"), "utf8");
writeFileSync(join(dest, "AGENTS.md"), note);
writeFileSync(join(dest, "CLAUDE.md"), "@AGENTS.md\n");

console.log(JSON.stringify({ folder: dest, condition: a.without ? "without" : "with", instructionFilesRemoved: removed }));
