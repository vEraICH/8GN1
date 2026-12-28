// `pnpm verify`: the verifier on 8GN1's own samples and the catalogue, then on each plug-in's samples.
// With paths or options of your own it checks only those, as before.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const verify = (args) => spawnSync(process.execPath, [join(root, "research/verifier/verify.mjs"), ...args], { stdio: "inherit" }).status ?? 2;

const given = process.argv.slice(2);
let status = verify(given);
if (given.length === 0) {
  const samples = readdirSync(join(root, "packages"))
    .filter((name) => name.startsWith("plugin-"))
    .flatMap((name) => {
      const src = join(root, "packages", name, "src");
      if (!existsSync(src)) return [];
      return readdirSync(src, { recursive: true })
        .filter((file) => file.endsWith(".samples.tsx"))
        .map((file) => relative(process.cwd(), join(src, file)));
    })
    .sort();
  if (samples.length) status = Math.max(status, verify(samples));
}
process.exit(status);
