// Which of the options a component writes does a rule need? Takes them away one at a time and counts the reports that change.
//   node research/verifier/drawn/draw.mjs --out read.json          (or with --exam)
//   node research/verifier/drawn/needed.mjs read.json [more.json]
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const verifier = join(dirname(fileURLToPath(import.meta.url)), "..");
const { components } = JSON.parse(readFileSync(join(verifier, "table.json"), "utf8"));
const temp = mkdtempSync(join(tmpdir(), "verifier-")), file = join(temp, "read.json");
process.on("exit", () => rmSync(temp, { recursive: true, force: true }));
const screens = process.argv.slice(2).flatMap((f) => JSON.parse(readFileSync(f, "utf8")));
function reports(skip) {
  writeFileSync(file, JSON.stringify(screens, (key, value) => (key === "names" && value ? value.map((n) => (n.name === skip?.name ? { ...n, options: { ...n.options, [skip.option]: undefined } } : n)) : value)));
  const out = JSON.parse(execFileSync(join(verifier, "target/release/verifier"), ["--drawn", file, "--json"], { encoding: "utf8", maxBuffer: 1 << 28 })).reports;
  const count = new Map();
  for (const r of out) { const key = [r.screen, r.state, r.camera, r.rule, r.place, r.sure, r.message].join("|"); count.set(key, (count.get(key) ?? 0) + 1); }
  return count;
}
const all = reports();
for (const [name, facts] of Object.entries(components)) for (const option of Object.keys(facts.writes ?? {})) {
  const some = reports({ name, option });
  const changed = [...new Set([...all.keys(), ...some.keys()])].reduce((n, k) => n + Math.abs((all.get(k) ?? 0) - (some.get(k) ?? 0)), 0);
  console.log(`${name} ${option}: ${changed} reports change`);
}
