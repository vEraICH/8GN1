// Builds a small app as a client builds one: 8GN1 and the Markdown plug-in from their packed packages and not from our sources, a new Vite app with
// its own settings, Tailwind as the instructions say. Nothing is fetched: the tools are the ones already installed, and
// the Vite of the app is the catalogue's, the newest in the repository, which is what a new app gets.
//
// Usage: node screenshots/built/build.mjs <empty folder>. The built page is written to <folder>/app/dist.
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readdirSync, realpathSync, symlinkSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const ui = resolve(here, "../..");
const catalogue = resolve(ui, "../../apps/catalogue");
const plugin = resolve(ui, "../plugin-markdown");

/** Where each tool of the app comes from. A client installs these; here they are linked. */
const TOOLS = {
  vite: catalogue,
  "@vitejs/plugin-react": catalogue,
  "@tailwindcss/vite": catalogue,
  tailwindcss: ui,
  react: ui,
  "react-dom": ui,
  clsx: ui,
  "tailwind-merge": ui,
  // What the Markdown plug-in stands on.
  "react-markdown": plugin,
  "remark-gfm": plugin,
  "@milkdown/kit": plugin,
};

/** Returns the folder of the built page. */
export function buildAsAClient(into) {
  // Without NODE_PATH: pnpm sets it for Playwright, and by it Tailwind and Vite would find what only this repository has
  // installed. A client's build stops there. And without a NODE_ENV of the person who runs it.
  const env = { ...process.env, NODE_PATH: undefined, NODE_ENV: undefined };
  const run = (command, args, cwd) => execFileSync(command, args, { cwd, env, stdio: "pipe", encoding: "utf8" });
  const app = join(into, "app");
  const packed = join(into, "packed");
  mkdirSync(packed, { recursive: true });
  cpSync(join(here, "app"), app, { recursive: true });

  // The packages as they would be published. Each is built from a copy: a build empties `dist` first, and another one that
  // runs, or whoever reads the package's own `dist` meanwhile, would find it empty. `-C`, so that it is the repository's
  // pnpm. The plug-in's copy stands beside the core's, as in the repository: its types are read from the core's sources.
  cpSync(resolve(ui, "../../tsconfig.base.json"), join(into, "repository/tsconfig.base.json"));
  for (const [folder, from] of [["ui", ui], ["plugin-markdown", plugin]]) {
    const copy = join(into, "repository/packages", folder);
    const left = ["dist", "node_modules", "screenshots", "test-results"].map((name) => join(from, name));
    cpSync(from, copy, { recursive: true, filter: (file) => !left.includes(file) });
    symlinkSync(join(from, "node_modules"), join(copy, "node_modules"), "junction");
    run("pnpm", ["-C", copy, "run", "build"], ui);
    const out = join(packed, folder);
    run("pnpm", ["-C", copy, "pack", "--pack-destination", out], ui);
    // One `@8gn1/ui` for the app and for the plug-in, as a client's install has it.
    const installed = join(app, "node_modules/@8gn1", folder);
    mkdirSync(installed, { recursive: true });
    run("tar", ["-xzf", join(out, readdirSync(out)[0]), "-C", installed, "--strip-components=1"], into);
  }

  for (const [name, from] of Object.entries(TOOLS)) {
    const link = join(app, "node_modules", name);
    mkdirSync(dirname(link), { recursive: true });
    symlinkSync(realpathSync(join(from, "node_modules", name)), link, "junction");
  }

  const vite = createRequire(join(app, "package.json")).resolve("vite/package.json");
  run(process.execPath, [join(dirname(vite), "bin/vite.js"), "build"], app);
  return join(app, "dist");
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(buildAsAClient(resolve(process.argv[2])));
