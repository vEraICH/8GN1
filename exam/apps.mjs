// The intentions: a whole app, built in one long session (docs/design/0.2.0-sample-apps.md). What an app's
// project holds beyond a task's is here, and nowhere else. No model is called from here.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { EXAM, REPO, files, withoutPluginNote } from "./lib.mjs";

export const APPS = ["records", "tracker"];

/** The wording an agent gets. It is read from the design, so there is no second copy. */
export const intentionFile = (app) => join(REPO, "docs", "design", "0.2.0-sample-apps", `${app}.md`);
export const dataFile = (app) => join(EXAM, "apps", `${app}.json`);
export const today = (app) => JSON.parse(readFileSync(dataFile(app), "utf8")).today;

/** The `@8gn1` packages installed in a project, `ui` first. */
export function installed(dir) {
  const names = readdirSync(join(dir, "node_modules", "@8gn1")).filter((name) => existsSync(join(dir, "node_modules", "@8gn1", name, "package.json")));
  return names.sort((a, b) => (b === "ui") - (a === "ui") || a.localeCompare(b)).map((name) => `@8gn1/${name}`);
}

const ONE = "Its components come from the package `@8gn1/ui`.";

/**
 * The project note: the exam's, naming every installed package and nothing more, and then what only an app
 * is told. Whether an agent is told of the plug-ins at all is decided here.
 */
export function projectNote(packages, day) {
  // Every installed package is named in the first paragraph, so the exam's sentence about one plug-in is left out.
  const exam = withoutPluginNote(readFileSync(join(EXAM, "notes", "with.md"), "utf8"));
  if (!exam.includes(ONE)) throw new Error("exam/notes/with.md no longer has the sentence that names the package. Change exam/apps.mjs with it.");
  const list = packages.map((name) => `\`${name}\``);
  const all = list.length > 1 ? `Its components come from the packages ${list.slice(0, -1).join(", ")} and ${list.at(-1)}.` : ONE;
  return `${exam.replace(ONE, all).trimEnd()}\n\n${readFileSync(join(EXAM, "notes", "app.md"), "utf8").replace("{today}", day)}`;
}

/** Turns an installed project made by `setup.mjs --for-apps` into one app's: its data and its note. */
export function prepare(dir, app) {
  mkdirSync(join(dir, "src"), { recursive: true });
  cpSync(dataFile(app), join(dir, "src", "data.json"));
  writeFileSync(join(dir, "AGENTS.md"), projectNote(installed(dir), today(app)));
  writeFileSync(join(dir, "CLAUDE.md"), "@AGENTS.md\n");
}

/** Code that a build would run, or files it would take in, from outside the app's own folder. */
export function reachesOut(dir) {
  const found = [];
  for (const file of files(join(dir, "src"), /\.(tsx?|jsx?|css)$/)) {
    const text = readFileSync(join(dir, "src", file), "utf8");
    if (file.endsWith(".css") && /@(plugin|config)\b/.test(text)) found.push(`src/${file} has @plugin or @config, which runs code in the build`);
    for (const [, to] of text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\burl\(\s*|new URL\(\s*)["']([./][^"'\n]*)["']/g)) {
      const at = relative(dir, resolve(dir, "src", file, "..", to.split("?")[0]));
      const absolute = to.startsWith("/") && existsSync(to.split("?")[0]);
      if (absolute || to.startsWith("/@fs") || (to.startsWith(".") && at.startsWith(".."))) found.push(`src/${file} takes in a file outside the app: ${to}`);
    }
  }
  return found;
}
