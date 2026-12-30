// Sets the two readers beside each other, and both beside the exam's judge, on the kept screens of an exam.
//   node research/verifier/drawn/draw.mjs --exam <folder> --json > reports.json
//   node research/verifier/drawn/compare.mjs <folder> reports.json [--list]
// How a verdict is counted was fixed before the judge's answers were read: table 5 by what is reported on a phone, every
// other rule by what is reported on a desk. What the phone adds is printed apart.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [folder, file] = process.argv.slice(2), list = process.argv.includes("--list");
const verifier = join(dirname(fileURLToPath(import.meta.url)), "../target/release/verifier");
const drawn = JSON.parse(readFileSync(file, "utf8")).reports;
const word = (found) => (found.some((r) => r.sure) ? "broken" : found.length ? "may be" : "silent");
const tally = new Map(), lines = [], onlyPhone = new Map();
const SEEN_BY_CODE = (source) => !["table.md, rule 5", "skeleton.md, rule 1", "0.2.0-rules.md, rule 7, as drawn"].includes(source);
const id = (source) => source.replace(/\.md, rule /, ".");
const sources = ["button.1", "input.1", "input.2", "table.3", "card.3", "card.4", "markdown-editor.3", "chart.2", "input.5", "dialog.2", "segmented.3", "field-row.2", "avatar.3", "progress.1", "table.5", "skeleton.1"].map((s) => s.replace(/\.(\d+)$/, ".md, rule $1"));
for (const run of readdirSync(join(folder, "runs")).sort()) {
  const src = join(folder, "runs", run, "project/src");
  if (!existsSync(src)) continue;
  const code = JSON.parse(execFileSync(verifier, ["--json", src], { encoding: "utf8" })).reports;
  const text = readFileSync(join(folder, "runs", run, "answers.json"), "utf8");
  const answers = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)).answers;
  for (const source of sources) {
    const judge = answers.find((a) => a.id === id(source));
    const width = source === "table.md, rule 5" ? "phone" : "desk";
    const mine = drawn.filter((r) => r.screen === run && r.source === source);
    const a = SEEN_BY_CODE(source) ? word(code.filter((r) => r.source === source)) : "cannot", b = word(mine.filter((r) => r.camera === width));
    const key = `${id(source)}\tjudge ${judge?.answer ?? "not asked"}\tcode ${a}\tdrawn ${b}`;
    tally.set(key, (tally.get(key) ?? 0) + 1);
    if (width === "desk" && b === "silent" && mine.length) onlyPhone.set(id(source), [...(onlyPhone.get(id(source)) ?? []), run]);
    if (list && (a === "cannot" ? b !== "silent" || judge?.answer === "broken" : a !== b)) lines.push(`${run}  ${key}\n    judge: ${judge?.why ?? ""}\n${mine.map((r) => `    ${r.camera} ${r.state} ${r.sure ? "" : "(may be) "}${r.place}: ${r.message}`).join("\n")}`);
  }
  const height = (found) => (found.length ? "broken" : "silent");
  const key = `same height\tjudge not asked\tcode ${height(code.filter((r) => r.rule === "same-height"))}\tdrawn ${height(drawn.filter((r) => r.screen === run && r.rule === "same-height-drawn" && r.camera === "desk"))}`;
  tally.set(key, (tally.get(key) ?? 0) + 1);
}
for (const [key, n] of [...tally].sort((a, b) => a[0].localeCompare(b[0], "en", { numeric: true }))) console.log(String(n).padStart(3), key.replaceAll("\t", "  "));
if (onlyPhone.size) console.log("Only on a phone:", [...onlyPhone].map(([s, runs]) => `${s} in ${runs.join(", ")}`).join("; "));
if (list) console.log(`\n${lines.join("\n")}`);
