// `pnpm test:plugins:react18`: every plug-in's tests on React 18.3. It works as packages/ui/test-react18.mjs does:
// copy the repository's files to a temporary folder, tell pnpm there to use React 18.3 everywhere, install, test.
// Your own node_modules and pnpm-lock.yaml are not touched. It needs git and the package registry.
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const react18 = { react: "18.3.1", "react-dom": "18.3.1", "@types/react": "~18.3.0", "@types/react-dom": "~18.3.0" };

const root = fileURLToPath(new URL("..", import.meta.url));
const plugins = readdirSync(join(root, "packages")).filter((name) => name.startsWith("plugin-"));
const copy = mkdtempSync(join(tmpdir(), "8gn1-react18-"));

function pnpm(cwd, ...args) {
  const run = spawnSync("pnpm", args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
  if (run.status !== 0) throw new Error(`pnpm ${args.join(" ")} failed.`);
}

try {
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

  // Each plug-in and what it stands on.
  pnpm(copy, "install", ...plugins.flatMap((name) => ["--filter", `@8gn1/${name}...`]), "--no-frozen-lockfile");

  for (const name of plugins) {
    const dir = join(copy, "packages", name);
    // A run that quietly used React 19 would prove nothing, so look before testing.
    const version = createRequire(join(dir, "package.json"))("react/package.json").version;
    const installed = readdirSync(join(copy, "node_modules/.pnpm")).filter((entry) => /^react(-dom)?@/.test(entry));
    const wrong = installed.filter((entry) => !/@18\.3\./.test(entry.split("_")[0]));
    if (wrong.length || !version.startsWith("18.3.")) throw new Error(`Not all React is 18.3: ${[version, ...wrong].join(", ")}`);
    console.log(`\nTesting ${name} on React ${version}.\n`);
    pnpm(dir, "exec", "vitest", "run");
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  rmSync(copy, { recursive: true, force: true });
}
