// Shared by the exam's scripts. No model is called from here.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const EXAM = dirname(fileURLToPath(import.meta.url));
export const REPO = resolve(EXAM, "..");

/**
 * The version of what the judge is asked and shown. Raise it with any change to a question, its answers or the
 * pictures, and say in exam/README.md what changed. Results of two versions cannot be compared.
 */
export const QUESTIONS = 3;

/** The plug-in that a task's project has beside \`@8gn1/ui\`: the editor of task N4 is in it. */
export const MARKDOWN = "@8gn1/plugin-markdown";

/**
 * The one sentence of notes/with.md about the plug-in. It is taken out where the plug-in is not installed, and out
 * of an app's note, which names its packages itself (apps.mjs).
 */
export const MARKDOWN_NOTE = `The plug-in \`${MARKDOWN}\` is installed too. Its components, and where their instructions are: \`node_modules/${MARKDOWN}/README.md\`.`;

/** notes/with.md without that sentence. */
export function withoutPluginNote(note) {
  if (!note.includes(`\n\n${MARKDOWN_NOTE}`)) throw new Error("exam/notes/with.md no longer has the sentence about the Markdown plug-in. Change exam/lib.mjs with it.");
  return note.replace(`\n\n${MARKDOWN_NOTE}`, "");
}

/** `--name value` and `--flag` after the positional arguments. */
export function args(argv = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) out._.push(a);
    else if (argv[i + 1] === undefined || argv[i + 1].startsWith("--")) out[a.slice(2)] = true;
    else out[a.slice(2)] = argv[++i];
  }
  return out;
}

export function fail(message) {
  console.error(message);
  process.exit(2);
}

export function task(id) {
  const base = join(EXAM, "tasks", id);
  if (!existsSync(`${base}.json`)) fail(`No task "${id}". Tasks are in exam/tasks/.`);
  return { ...JSON.parse(readFileSync(`${base}.json`, "utf8")), ask: readFileSync(`${base}.md`, "utf8").trim() };
}

/** Run a program and never throw: the exit code is part of the answer. */
export function run(file, argv, options = {}) {
  try {
    const stdout = execFileSync(file, argv, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024, timeout: 300_000, ...options });
    return { code: 0, stdout, stderr: "" };
  } catch (error) {
    return { code: error.status ?? 1, stdout: String(error.stdout ?? ""), stderr: String(error.stderr ?? error.message) };
  }
}

/** Every file under `dir` whose name matches, as paths relative to `dir`, sorted. */
export function files(dir, match) {
  const out = [];
  const walk = (at) => {
    for (const name of readdirSync(at)) {
      if (name === "node_modules" || name === "dist") continue;
      const path = join(at, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (match.test(name)) out.push(relative(dir, path));
    }
  };
  if (existsSync(dir)) walk(dir);
  return out.sort();
}

/**
 * The package the exam marks against: a folder with `dist/components` in it.
 * In the "without instructions" condition the agent's copy has no instruction files, so the rules are
 * always read from a whole copy: `--package-dir`, or this repository's own build.
 */
export function packageDir(given) {
  const dir = resolve(given ?? join(REPO, "packages", "ui"));
  if (!existsSync(join(dir, "dist", "components", "index.md"))) {
    fail(`No built package at ${dir}. Run "pnpm build" in packages/ui, or pass --package-dir.`);
  }
  return dir;
}

/**
 * The Markdown plug-in the exam marks against, a whole copy as for the package: `--plugin-dir`, or this
 * repository's own build.
 */
export function pluginDir(given) {
  const dir = resolve(given ?? join(REPO, "packages", "plugin-markdown"));
  if (!existsSync(join(dir, "dist", "markdown-editor", "markdown-editor.md"))) {
    fail(`No built Markdown plug-in at ${dir}. Run "pnpm build" in packages/plugin-markdown, or pass --plugin-dir.`);
  }
  return dir;
}

/** Where a package keeps its component folders: `dist/components`, or `dist` itself in a plug-in. */
const folderRoot = (pkg) => (existsSync(join(pkg, "dist", "components")) ? join(pkg, "dist", "components") : join(pkg, "dist"));

/** Which component folder each exported name comes from: { Button: "button", ... }. */
export function exportedNames(pkg) {
  const names = {};
  const root = folderRoot(pkg);
  for (const folder of readdirSync(root)) {
    const file = join(root, folder, `${folder}.js`);
    if (!existsSync(file)) continue;
    for (const list of readFileSync(file, "utf8").matchAll(/^export \{([^}]*)\};?$/gm)) {
      for (const part of list[1].split(",")) {
        const name = part.trim().split(/\s+as\s+/).pop();
        if (name) names[name] = folder;
      }
    }
  }
  return names;
}

/** The numbered rules of one component's instruction file. */
export function rules(pkg, folder) {
  const text = readFileSync(join(folderRoot(pkg), folder, `${folder}.md`), "utf8");
  const section = text.split(/^## Rules\s*$/m)[1] ?? "";
  return [...section.split(/^## /m)[0].matchAll(/^(\d+)\. (.+)$/gm)].map((m) => ({ id: `${folder}.${m[1]}`, text: m[2].trim() }));
}
