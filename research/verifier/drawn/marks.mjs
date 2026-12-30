// What broken-drawn.tsx says must be reported, against what was reported about its pages by the rules below.
import { readFileSync } from "node:fs";
// The three checks for the drawn page, and three rules that hang on what the reader can see of a component.
const RULES = ["same-height-drawn", "table-on-a-phone", "placeholder-fits", "control-has-name", "value-has-label", "short-labels"];
export function marks(file, reports) {
  const want = {}, lines = readFileSync(file, "utf8").split("\n");
  let open = null;
  for (const line of lines) {
    const mark = /^\/\/ (FAULT|MAYBE|RIGHT)(?: (\S+) (.*))?$/.exec(line), page = /^export const (\w+)/.exec(line);
    if (mark) open = mark[1] === "RIGHT" ? [] : mark[3].split(" ").map((width) => `${mark[1]} ${mark[2]} ${width}`);
    else if (page) { want[page[1]] = (open ?? []).sort().join("; "); open = null; }
  }
  const got = Object.fromEntries(Object.keys(want).map((name) => [name, [...new Set(reports.filter((r) => r.screen === `broken-drawn/${name}` && RULES.includes(r.rule)).map((r) => `${r.sure ? "FAULT" : "MAYBE"} ${r.rule} ${r.width}`))].sort().join("; ")]));
  const wrong = Object.keys(want).filter((name) => want[name] !== got[name]).map((name) => `${name}: marked "${want[name]}", reported "${got[name]}"`);
  return { pages: Object.keys(want).length, wrong };
}
