// What broken-drawn.tsx says must be reported, against what was reported about its pages by the rules below.
import { readFileSync } from "node:fs";
import { CAMERAS } from "./steps.mjs";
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
  const got = Object.fromEntries(Object.keys(want).map((name) => [name, [...new Set(reports.filter((r) => r.screen === `broken-drawn/${name}` && RULES.includes(r.rule)).map((r) => `${r.sure ? "FAULT" : "MAYBE"} ${r.rule} ${r.camera}`))].sort().join("; ")]));
  const wrong = Object.keys(want).filter((name) => want[name] !== got[name]).map((name) => `${name}: marked "${want[name]}", reported "${got[name]}"`);
  return { pages: Object.keys(want).length, wrong };
}

/** What a file of pages for the promises (`folder`) says must be reported, against every report of a promise about its pages
    that were `tried`. */
export function promiseMarks(file, folder, reports, tried) {
  const want = {};
  let open = [];
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const mark = /^\/\/ (FAULT|MAYBE) (\S+) (.*)$/.exec(line), page = /^export (?:const|function) (\w+)/.exec(line);
    if (mark) open.push(...mark[3].split(" ").map((camera) => `${mark[1]} ${mark[2]} ${camera}`));
    else if (page) (want[page[1]] = open.sort().join("; ")), (open = []);
  }
  const wrong = [];
  for (const name of tried) {
    const about = reports.filter((r) => r.screen === `${folder}/${name}` && /, promise \d+$/.test(r.source));
    const got = [...new Set(about.map((r) => `${r.sure ? "FAULT" : "MAYBE"} ${r.rule} ${r.camera}`))].sort().join("; ");
    if (want[name] !== got) wrong.push(`${name}: marked "${want[name]}", reported "${got}"${about.map((r) => `\n      ${r.camera} ${r.rule}: ${r.message}`).filter((line, i, all) => all.indexOf(line) === i).join("")}`);
  }
  return { pages: Object.keys(want).length, wrong };
}

/** What broken-walk.tsx says the walk must give, against what it gave. */
export function walkMarks(file, screens, said) {
  const want = {}, lines = readFileSync(file, "utf8").split("\n");
  let open = {};
  for (const line of lines) {
    const mark = /^\/\/ (desk|phone|low|large-text)([:!]) (.*)$/.exec(line), page = /^export (?:const|function) (\w+)/.exec(line);
    if (mark) ((open[mark[1]] ??= { frames: [], said: [] })[mark[2] === ":" ? "frames" : "said"]).push(mark[3]);
    else if (page) { want[page[1]] = open; open = {}; }
  }
  const wrong = [];
  for (const [name, cameras] of Object.entries(want)) {
    const screen = screens.find((s) => s.name === `broken-walk/${name}`);
    for (const [camera, marked] of Object.entries(cameras)) {
      // A scrolled frame ends with where everything stands; another with where the page stands, when that is not its top.
      const places = ({ at, window }) => (at ? ` [${Object.entries(at).map(([k, v]) => `${k.replaceAll('"', "")}=${v}`).join(" ")}]` : window?.x || window?.y ? ` @${window.x},${window.y}` : "");
      const frames = (screen?.states ?? []).filter((s) => s.camera === camera).map((s) => s.name + places(s));
      const got = said.filter((s) => s.screen === `broken-walk/${name}` && s.camera === camera).map((s) => `${s.what} · ${s.frame}${s.what === "could not press" ? ` (${s.more})` : ""}`);
      const differ = (a, b) => JSON.stringify(a) !== JSON.stringify(b);
      if (differ(marked.frames, frames)) wrong.push(`${name} · ${camera}: the frames are\n      ${frames.join("\n      ")}`);
      if (differ([...marked.said].sort(), got.sort())) wrong.push(`${name} · ${camera}: said "${got.join("; ")}", marked "${marked.said.join("; ")}"`);
    }
  }
  for (const name of Object.keys(want)) {
    const states = screens.find((s) => s.name === `broken-walk/${name}`)?.states ?? [];
    for (const why of [...keyFaults(states), ...frameFaults(states)]) wrong.push(`${name} · ${why}`);
  }
  return { pages: Object.keys(want).length, wrong };
}

/** A key stands for one element through one camera: what two openers bring never shares a key, and no key changes what it is. */
function keyFaults(states) {
  const faults = new Set();
  for (const camera of new Set(states.map((s) => s.camera))) {
    const tags = new Map(), bringers = new Map();
    const start = new Set(states.find((s) => s.camera === camera && s.frame === "rest").nodes.map((n) => n.key));
    for (const state of states.filter((s) => s.camera === camera)) {
      const opener = state.name.match(/^(?:open|deeper|closed again|still open|scrolled (?:open|deeper)) (.*?)(?: > |: |$)/)?.[1];
      for (const node of state.nodes) {
        const tag = node.tag ?? "text";
        if (tags.has(node.key) && tags.get(node.key) !== tag) faults.add(`${camera}: the key ${node.key} is a ${tags.get(node.key)} in one frame and a ${tag} in another`);
        tags.set(node.key, tag);
        if (start.has(node.key) || !opener) continue;
        if (bringers.has(node.key) && bringers.get(node.key) !== opener) faults.add(`${camera}: ${opener} and ${bringers.get(node.key)} bring elements with one key`);
        bringers.set(node.key, opener);
      }
    }
  }
  return [...faults];
}

/** What holds for every frame: its window has the camera's size and stands where the page was scrolled to, its boxes are
    measured from the page's top left, it comes from the frame that the README's table says, and its opener is in that frame. */
function frameFaults(states) {
  const faults = new Set();
  for (const camera of CAMERAS) {
    const before = [];
    for (const state of states.filter((s) => s.camera === camera.name)) {
      const fault = (why) => faults.add(`${camera.name}: ${state.name}: ${why}`);
      const { window, at, nodes } = state;
      if (window?.width !== camera.width || window?.height !== camera.height) fault(`the window is ${JSON.stringify(window)}`);
      else {
        if (at?.["the page"] !== undefined && window.y !== at["the page"]) fault(`the window stands at ${window.y}, the page at ${at["the page"]}`);
        if (at?.["the page sideways"] !== undefined && window.x !== at["the page sideways"]) fault(`the window stands at ${window.x} sideways, the page at ${at["the page sideways"]}`);
      }
      // The body stands at the top left of the page, wherever the page is scrolled to.
      if (nodes[0].box[0] !== 0 || nodes[0].box[1] !== 0) fault(`the body's box starts at ${nodes[0].box.slice(0, 2)}`);
      const scrolled = /^scrolled (.*): [^:]*, step \d$/.exec(state.name), rest = state.name.replace(/^(closed again|still open) /, "");
      const from = state.name === "rest" ? null
        : scrolled ? (before.at(-1)?.startsWith(`scrolled ${scrolled[1]}: `) ? before.at(-1) : scrolled[1])
        : state.name.startsWith("open ") ? "rest"
        : state.name.startsWith("deeper ") ? `open ${state.name.slice(7).split(" > ")[0]}`
        : rest.includes(" > ") ? `deeper ${rest}` : `open ${rest}`;
      if (state.from !== from) fault(`comes from ${state.from}, not ${from}`);
      // What was pressed is a node of the frame it came from, by its whole name.
      if (/^(open|deeper) /.test(state.name) && !states.some((s) => s.camera === camera.name && s.name === from && s.nodes.some((n) => n.name === state.opener))) fault(`its opener ${state.opener} is not in ${from}`);
      before.push(state.name);
    }
  }
  return [...faults];
}
