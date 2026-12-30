// The self-test of exam/compare.mjs, on a small hand-written app served twice. Run by exam/selftest.mjs.
import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SCREENS, checkOut, compare, listProblems } from "../compare.mjs";
import { EXAM, REPO } from "../lib.mjs";
import { serve } from "../pictures.mjs";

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
  says("a wait of nothing", (l) => (l.screens.list.steps = [{ wait: 0 }]), ['"wait"']);
  says("an unknown word in a target", (l) => (l.screens.list.steps = [{ fill: { role: "searchbox", name: "x", text: "a" } }]), ['"text" stands beside "fill"']);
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

  // The server of a built folder gives nothing from beside it.
  const site = join(work, "served", "site");
  mkdirSync(site, { recursive: true });
  writeFileSync(join(site, "index.html"), "the app");
  writeFileSync(join(work, "served", "beside.txt"), "not yours");
  symlinkSync(join(work, "served", "beside.txt"), join(site, "link.txt"));
  const server = await serve(site);
  const ask = async (path) => {
    const answer = await fetch(`http://127.0.0.1:${server.address().port}/${path}`);
    return `${answer.status} ${await answer.text()}`;
  };
  const got = [await ask("..%2fbeside.txt"), await ask("link.txt"), await ask("100%.json")];
  server.closeAllConnections();
  server.close();
  expect("compare: the server gives no file from beside the app, and a strange address does not end it", got.join() === "200 the app,200 the app,400 ", got.join());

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
    oldList: write("old", ["nothing found", "loading"], {
      // A mistake in an address: the app's own "not found" is what stands there.
      "one record": { address: "#/custmers/c1" },
      reports: { address: "#/" },
      // The reports once they are there, to hold the loading picture against.
      plans: { address: "#/reports" },
    }),
    newList: write("new", ["nothing found", "question before delete", "settings"], {
      "one record": { address: "#/blank" },
      // A loading state that holding the timers does not hold.
      loading: { address: "#/reports-frames" },
      reports: { address: "#/framed" },
      plans: { address: "#/slow" },
      // A phone goes another way. At the desk's width this step would find nothing.
      "drawer on a phone": { address: "#/", steps: [{ click: { role: "button", name: "no such button" } }], phoneSteps: [{ click: { role: "button", name: "menu" } }] },
      // Both are a picture of something else than the name says.
      list: { address: "#/customers/c1", steps: [{ click: { role: "button", name: "e" } }] },
      "pop-up": { address: "#/plans", steps: [{ click: { role: "heading", name: "plans" } }] },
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
  expect("compare: the loading screen is taken while it loads", at("loading", "desk", 0).words === "Reports" && !at("loading", "desk", 0).doubts.length, JSON.stringify(at("loading", "desk", 0)));
  expect("compare: a screen one build does not have is an empty frame", at("settings", "phone", 0).empty === "not there" && made.html.includes('<div class="empty">not there</div>') && all.includes("Settings: not there in 0.1.1"), all);
  expect("compare: a page that never settles is taken, and said", at("settings", "desk", 1).file !== undefined && all.includes("Settings, 0.2.0-rc.1: still changing when the picture was taken (both widths)"), all);
  expect("compare: an error in the browser is said", all.includes("The question before a contract is ended, 0.2.0-rc.1: 1 error in the browser (both widths)"), all);
  const problems = made.problems.join("\n");
  expect("compare: an address that shows nothing is said by name", at("one record", "phone", 1).empty === "shows nothing" && problems.includes("One customer, 0.2.0-rc.1, phone width: the address shows nothing"), problems);
  expect("compare: a step that finds nothing is said by name", at("form with faults", "phone", 1).empty?.startsWith("not reached") && /Edit a customer[^\n]*0\.2\.0-rc\.1[^\n]*step 1 found nothing[^\n]*no such button/.test(problems), problems);
  expect("compare: a step whose words fit several places is said", /All customers, 0\.2\.0-rc\.1, desk width: step 1 fits \d places/.test(problems), problems);
  expect("compare: a step that changed nothing is said", problems.includes("A pop-up, such as the one to change the plan, 0.2.0-rc.1, phone width: step 1 changed nothing"), problems);
  expect("compare: a loading screen that shows what has loaded is said", problems.includes("Reports while the numbers are on the way, 0.2.0-rc.1, desk width: looks the same as once loaded"), problems);
  expect("compare: the app's own page for a wrong address is said", problems.includes("One customer, 0.1.1, phone width: the same as at an address the app does not have"), problems);
  expect("compare: a page that says it is busy is waited for", at("plans", "phone", 1).words === "Arrived", at("plans", "phone", 1).words);
  expect("compare: and nothing else is wrong", made.problems.length === 12, problems);

  const pictures = (title) => made.html.split("<section").filter((part) => part.includes(`<h2>${SCREENS.records[title]}</h2>`)).map((part) => part.match(/base64,([^"]+)/)?.[1]);
  const [loading, there] = [pictures("loading"), pictures("plans")];
  expect("compare: and the picture of it is the loading one, not the loaded", loading.length === 2 && loading.every((picture, i) => picture && picture !== there[i]), "it is the picture of the loaded screen");

  // A page that goes on, as a page and inside its own frame: both as tall, and both say that they are cut.
  const sizes = (part) =>
    [...part.matchAll(/data:image\/jpeg;base64,([^"]+)/g)].map(([, data]) => {
      const bytes = Buffer.from(data, "base64");
      // The height and the width stand after the marker of the frame.
      for (let i = 2; i < bytes.length; i += 2 + bytes.readUInt16BE(i + 2)) if (bytes[i + 1] >= 0xc0 && bytes[i + 1] <= 0xc2) return `${bytes.readUInt16BE(i + 7)}x${bytes.readUInt16BE(i + 5)}`;
    });
  const long = made.html.split("<section").filter((part) => part.includes("<h2>Reports</h2>"));
  expect("compare: a long page is said to be cut, under both pictures", long.length === 2 && long.every((part) => part.match(/cut here, the screen goes on/g)?.length === 2), long.map((part) => part.match(/class="note">[^<]*/g)).join(" | "));
  expect("compare: a page that scrolls inside its frame is shown as far as one that does not", long.map((part) => sizes(part).join()).join(" ") === "780x3000,780x3000 1536x1350,1536x1350", long.map((part) => sizes(part).join()).join(" "));
  expect("compare: the first page says that pressing was not tried", made.html.includes("by pressing was not tried"));
  const under = [...made.html.matchAll(/<figcaption>([^<]*)<\/figcaption><(img|div class="empty">[^<]*)/g)].map((m) => `${m[1]} ${m[2]}`);
  const settings = made.html.split("<section").find((part) => part.includes("<h2>Settings</h2>"));
  expect("compare: each version's name stands over its own picture", /0\.1\.1<\/figcaption><div class="empty">not there.*0\.2\.0-rc\.1<\/figcaption><img/.test(settings), under.join(" | "));
  expect("compare: the drawer is taken on a phone only", at("drawer on a phone", "desk", 1) === undefined && at("drawer on a phone", "phone", 1).words?.includes("Reports"), JSON.stringify(at("drawer on a phone", "phone", 1)));
  const pdf = readFileSync(out);
  const pages = pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length;
  expect("compare: a PDF with a first page and a page for each pair", pdf.subarray(0, 5).toString() === "%PDF-" && made.pairs === Object.keys(SCREENS.records).length * 2 - 1 && (pages === made.pairs + 1 || pages === made.pairs + 2), `${pages} pages for ${made.pairs} pairs`);
  expect("compare: the first page names the app, the versions, the commit and the day", ["Records app: 0.1.1 beside 0.2.0-rc.1", "Commit 0123abc", "Made on 2027-02-03"].every((w) => made.html.includes(w)));
  expect("compare: no path of this computer is in it", !made.html.includes(work) && !pdf.includes(work) && !pdf.includes(REPO) && !made.html.includes("127.0.0.1"));

  const blank = build("blank", "<!doctype html><title>x</title><div id=root></div>");
  const none = join(work, "compare-none.pdf");
  const refusal = (more) => compare({ ...given, out: none, ...more }).then(() => "it was made", (error) => error.message);
  const same = await compare({ ...given, out: none, next: old }).then(() => "it was made", (error) => error.message);
  expect("compare: one folder as both builds is refused", same.includes("the same folder"), same);
  const starts = await refusal({ next: blank });
  expect("compare: a build that does not start is said by name, and no PDF is made", starts.includes("The new build (0.2.0-rc.1) does not start") && !existsSync(none), starts);
  const empty = await refusal({ old: join(work, "nothing-here") });
  expect("compare: and a folder with no build in it", empty.includes("The old build does not start") && empty.includes("index.html"), empty);
}
