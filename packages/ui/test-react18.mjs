// `pnpm test:react18`: the package's tests on React 18.3, the oldest React it says it supports.
//
// The repository is installed with React 19, and that must not change. So this copies the repository's
// files to a temporary folder, tells pnpm there to use React 18.3 everywhere, installs, and runs the
// tests. Everything is then on one React, the libraries we build on included. Your own node_modules and
// pnpm-lock.yaml are not touched. It needs git and the package registry.
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const react18 = {
  react: "18.3.1",
  "react-dom": "18.3.1",
  "@types/react": "~18.3.0",
  "@types/react-dom": "~18.3.0",
};

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const copy = mkdtempSync(join(tmpdir(), "8gn1-react18-"));

function pnpm(cwd, ...args) {
  const run = spawnSync("pnpm", args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
  if (run.status !== 0) throw new Error(`pnpm ${args.join(" ")} failed.`);
}

try {
  // What git tracks, plus new files that are not ignored: the code as it is now, committed or not.
  const list = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: root });
  for (const file of list.toString().split("\0")) {
    if (!file || !existsSync(join(root, file))) continue;
    mkdirSync(dirname(join(copy, file)), { recursive: true });
    copyFileSync(join(root, file), join(copy, file));
  }

  const manifest = join(copy, "package.json");
  const json = JSON.parse(readFileSync(manifest, "utf8"));
  json.pnpm = { ...json.pnpm, overrides: { ...json.pnpm?.overrides, ...react18 } };
  writeFileSync(manifest, JSON.stringify(json, null, 2));

  pnpm(copy, "install", "--filter", "@8gn1/ui", "--no-frozen-lockfile");

  // A run that quietly used React 19 would prove nothing, so look before testing.
  const installed = readdirSync(join(copy, "node_modules/.pnpm")).filter((name) => /^react(-dom)?@/.test(name));
  const wrong = installed.filter((name) => !/@18\.3\./.test(name.split("_")[0]));
  const ui = createRequire(join(copy, "packages/ui/package.json"));
  const version = ui("react/package.json").version;
  if (wrong.length || !version.startsWith("18.3.")) {
    throw new Error(`Not all React is 18.3: ${[version, ...wrong].join(", ")}`);
  }
  console.log(`\nTesting on React ${version}.\n`);

  pnpm(join(copy, "packages/ui"), "exec", "vitest", "run", ...process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  rmSync(copy, { recursive: true, force: true });
}
