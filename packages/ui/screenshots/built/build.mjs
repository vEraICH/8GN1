// Builds a small app as a client builds one: 8GN1 from the packed package and not from our sources, a new Vite app with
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

  // The package as it would be published. Built from a copy: a build empties `dist` first, and another one that runs, or
  // whoever reads the package's own `dist` meanwhile, would find it empty. `-C`, so that it is the repository's pnpm.
  const copy = join(into, "repository/packages/ui");
  const left = ["dist", "node_modules", "screenshots", "test-results"].map((name) => join(ui, name));
  cpSync(ui, copy, { recursive: true, filter: (from) => !left.includes(from) });
  cpSync(resolve(ui, "../../tsconfig.base.json"), join(into, "repository/tsconfig.base.json"));
  symlinkSync(join(ui, "node_modules"), join(copy, "node_modules"), "junction");
  run("pnpm", ["-C", copy, "run", "build"], ui);
  run("pnpm", ["-C", copy, "pack", "--pack-destination", packed], ui);
  const installed = join(app, "node_modules/@8gn1/ui");
  mkdirSync(installed, { recursive: true });
  run("tar", ["-xzf", join(packed, readdirSync(packed)[0]), "-C", installed, "--strip-components=1"], into);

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
