// Compares the verifier with the exam's judge, on the kept results of an exam (exam/run.mjs --out <folder>).
//   node research/verifier/exam.mjs <folder> [--list]
// For the rules that both can answer: how often each says "broken", and with --list, where they do not agree. It reads the results and changes nothing.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const [folder, flag] = process.argv.slice(2);
if (!folder) throw new Error("which folder?");
const RULES = { "button.1": "button.md, rule 1", "input.1": "input.md, rule 1", "input.2": "input.md, rule 2", "table.3": "table.md, rule 3", "card.3": "card.md, rule 3", "card.4": "card.md, rule 4", "markdown-editor.3": "markdown-editor.md, rule 3", "chart.2": "chart.md, rule 2", "input.5": "input.md, rule 5", "dialog.2": "dialog.md, rule 2", "segmented.3": "segmented.md, rule 3", "field-row.2": "field-row.md, rule 2", "avatar.3": "avatar.md, rule 3", "progress.1": "progress.md, rule 1" };
const tally = {}, height = [];
let screens = 0, time = 0, written = 0;
const missed = [], asked = Array(14).fill(0);
for (const run of readdirSync(join(folder, "runs")).sort()) {
  const src = join(folder, "runs", run, "project/src");
  if (!existsSync(src)) continue;
  screens++;
  const start = performance.now();
  const { reports, asked: a, written: w, missed: m } = JSON.parse(execFileSync(join(here, "target/release/verifier"), ["--json", src], { encoding: "utf8" }));
  time += performance.now() - start;
  written += w;
  a.forEach((n, i) => (asked[i] += n));
  missed.push(...m.map((x) => `${run}: ${x.replace(/ .*src\//, " ")}`));
  const text = readFileSync(join(folder, "runs", run, "answers.json"), "utf8");
  const answers = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)).answers;
  for (const [id, source] of Object.entries(RULES)) {
    const judge = answers.find((a) => a.id === id)?.answer ?? "not asked";
    const found = reports.filter((r) => r.source === source);
    const tree = found.some((r) => r.sure) ? "broken" : found.length ? "may be broken" : "silent";
    const key = `${id}  judge: ${judge}, tree: ${tree}`;
    (tally[key] ??= []).push(run);
    if (flag && (tree !== "silent" || judge === "broken")) console.log(run, key, found.map((r) => `${r.place.replace(/.*src\//, "")} ${r.message}`).join(" | "));
  }
  const tall = reports.filter((r) => r.rule === "same-height");
  if (tall.length) height.push(run);
  if (flag) for (const r of tall) console.log(run, "same-height", r.sure ? "" : "(may be)", r.place.replace(/.*src\//, ""), r.message);
}
for (const key of Object.keys(tally).sort()) console.log(`${String(tally[key].length).padStart(3)}  ${key}`);
console.log(`same-height reported in ${height.length} of ${screens} results. ${screens} runs of the verifier took ${Math.round(time)} ms, starting it each time.`);
console.log(`To judge: ${asked[0]} lines with two controls or more, ${asked[1]} views with a main action, ${asked[2]} controls and fields that need a name, ${asked[3]} rows of values, ${asked[4]} actions in a card, ${asked[5]} card titles, ${asked[6]} editors, ${asked[7]} charts, ${asked[8]} lists to choose from, ${asked[9]} dialogs with an action, ${asked[10]} choices with a label, ${asked[11]} values in a row, ${asked[12]} avatars, ${asked[13]} bars.`);
console.log(`${written} library elements are written in the code; ${missed.length} are in no tree.`);
if (flag) console.log(missed.join("\n"));
