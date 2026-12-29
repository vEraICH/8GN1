// The self-test of exam/compare.mjs, on a small hand-written app served twice. Run by exam/selftest.mjs.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SCREENS, checkOut, compare, listProblems } from "../compare.mjs";
import { EXAM, REPO } from "../lib.mjs";

export async function testCompare({ work, expect }) {
  const stand = join(EXAM, "selftest", "compare");
  const list = (name) => JSON.parse(readFileSync(join(stand, `${name}.json`), "utf8"));
  expect("compare: the two lists written by hand are in order", !listProblems(list("old")).length && !listProblems(list("new"), { commit: true }).length, listProblems(list("new"), { commit: true }).join());

  const wrong = (change) => {
    const made = list("new");
    change(made);
    return listProblems(made, { commit: true }).join("\n");
  };
  const says = (name, change, words) => expect(`compare, a list with ${name}: said`, words.every((w) => wrong(change).includes(w)), wrong(change) || "nothing was said");
  says("a name that is not the intention's", (l) => (l.screens.lists = "not there"), ['"lists" is not a screen of the intention']);
  says("a screen left out", (l) => delete l.screens.settings, ['screen "settings": has no entry', '"not there"']);
  says("an address that does not start with #", (l) => (l.screens.list.address = "/customers"), ['screen "list": "address"']);
  says("a step of no known kind", (l) => (l.screens.list.steps = [{ tap: {} }]), ['screen "list": step 1 has one of']);
  says("a step with no words to find", (l) => (l.screens.list.steps = [{ click: { role: "button" } }]), ['"click" is { "role"']);
  says("words that are no pattern", (l) => (l.screens.list.phoneSteps = [{ click: { role: "button", name: "Add (" } }]), ["phone step 1", "is not one"]);
  says("no commit on the new build", (l) => delete l.commit, ['"commit"']);
  says("a path as its version", (l) => (l.version = "/home/me/0.2.0"), ['"version"']);

  const refused = (out) => {
    try {
      checkOut(out);
      return false;
    } catch (error) {
      return error.message.includes("clone");
    }
  };
  expect("compare: the PDF is not written inside the repository", refused(join(REPO, "exam", "new-folder", "a.pdf")));
  // A second clone, or a worktree, is known by its own package.json.
  const clone = join(work, "clone");
  mkdirSync(clone);
  writeFileSync(join(clone, "package.json"), '{ "name": "8gn1" }');
  expect("compare: nor inside another clone", refused(join(clone, "a.pdf")) && !refused(join(work, "a.pdf")));

  const html = readFileSync(join(stand, "app.html"), "utf8");
  const build = (name, text) => {
    const dir = join(work, "compare-builds", name);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "index.html"), text);
    return dir;
  };
  const old = build("old", html);
  const next = build("new", html.replace('data-build="old"', 'data-build="new"'));
  // Few screens, so that this stays short: every screen left out takes no time.
  const write = (name, keep, more = {}) => {
    const made = list(name);
    for (const screen of Object.keys(made.screens)) if (!keep.includes(screen)) made.screens[screen] = "not there";
    Object.assign(made.screens, more);
    const file = join(work, `compare-${name}.json`);
    writeFileSync(file, JSON.stringify(made));
    return file;
  };
  const out = join(work, "compare.pdf");
  const given = {
    old,
    next,
    out,
    day: "2027-02-03",
    oldList: write("old", ["nothing found", "loading"]),
    newList: write("new", ["nothing found", "loading", "question before delete", "settings", "drawer on a phone"], {
      "one record": { address: "#/nowhere" },
      "form with faults": { address: "#/settings", steps: [{ click: { role: "button", name: "no such button" } }] },
    }),
    // The stand-in's numbers come after 300 ms, so only holding its timers keeps the loading state.
    quiet: 450,
    longest: 1500,
    patience: 300,
    answer: 20_000,
  };
  const made = await compare(given);
  const at = (screen, width, build) => made.screens.find((s) => s.title === SCREENS.records[screen]).widths[width]?.[build];
  const all = JSON.stringify(made.findings);

  expect("compare: a step is taken before the picture", at("nothing found", "phone", 0).words.includes("No customer matches"), at("nothing found", "phone", 0).words);
  expect("compare: the loading screen is taken while it loads", at("loading", "desk", 1).words === "Reports", at("loading", "desk", 1).words);
  expect("compare: a screen one build does not have is an empty frame", at("settings", "phone", 0).empty === "not there" && made.html.includes('<div class="empty">not there</div>') && all.includes("Settings: not there in 0.1.1"), all);
  expect("compare: a page that never settles is taken, and said", at("settings", "desk", 1).file !== undefined && all.includes("Settings, 0.2.0-rc.1: still changing when the picture was taken (both widths)"), all);
  expect("compare: an error in the browser is said", all.includes("The question before a contract is ended, 0.2.0-rc.1: 1 error in the browser (both widths)"), all);
  const problems = made.problems.join("\n");
  expect("compare: an address that shows nothing is said by name", at("one record", "phone", 1).empty === "shows nothing" && problems.includes("One customer, 0.2.0-rc.1, phone width: the address shows nothing"), problems);
  expect("compare: a step that finds nothing is said by name", at("form with faults", "phone", 1).empty?.startsWith("not reached") && /Edit a customer[^\n]*0\.2\.0-rc\.1[^\n]*step 1 found nothing[^\n]*no such button/.test(problems), problems);
  expect("compare: and nothing else is wrong", made.problems.length === 4, problems);
  expect("compare: the drawer is taken on a phone only", at("drawer on a phone", "desk", 1) === undefined && at("drawer on a phone", "phone", 1).words.includes("Reports"), JSON.stringify(at("drawer on a phone", "phone", 1)));
  const pdf = readFileSync(out);
  const pages = pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length;
  expect("compare: a PDF with a first page and a page for each pair", pdf.subarray(0, 5).toString() === "%PDF-" && made.pairs === 9 * 2 - 1 && (pages === made.pairs + 1 || pages === made.pairs + 2), `${pages} pages for ${made.pairs} pairs`);
  expect("compare: the first page names the app, the versions, the commit and the day", ["Records app: 0.1.1 beside 0.2.0-rc.1", "Commit 0123abc", "Made on 2027-02-03"].every((w) => made.html.includes(w)));
  expect("compare: no path of this computer is in it", !made.html.includes(work) && !pdf.includes(work) && !pdf.includes(REPO) && !made.html.includes("127.0.0.1"));

  const blank = build("blank", "<!doctype html><title>x</title><div id=root></div>");
  const none = join(work, "compare-none.pdf");
  const refusal = (more) => compare({ ...given, out: none, ...more }).then(() => "it was made", (error) => error.message);
  const starts = await refusal({ next: blank });
  expect("compare: a build that does not start is said by name, and no PDF is made", starts.includes("The new build (0.2.0-rc.1) does not start") && !existsSync(none), starts);
  const empty = await refusal({ old: join(work, "nothing-here") });
  expect("compare: and a folder with no build in it", empty.includes("The old build does not start") && empty.includes("index.html"), empty);
}
