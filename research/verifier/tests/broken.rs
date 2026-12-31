//! `broken.tsx`, `broken-page.tsx` and `broken-six.tsx` mark each fault on its line. The verifier must report those lines, those rules, and nothing else.
use std::collections::{BTreeMap, BTreeSet};
use std::process::Command;

fn reports(args: &[&str]) -> Vec<serde_json::Value> {
    let out = Command::new(env!("CARGO_BIN_EXE_verifier")).arg("--json").args(args).output().unwrap();
    assert!(out.status.success(), "{}", String::from_utf8_lossy(&out.stderr));
    let json: serde_json::Value = serde_json::from_slice(&out.stdout).unwrap();
    json["reports"].as_array().unwrap().clone()
}

fn line(report: &serde_json::Value) -> usize {
    report["place"].as_str().unwrap().rsplit(':').nth(1).unwrap().parse().unwrap()
}

fn found(args: &[&str]) -> BTreeSet<(usize, String)> {
    reports(args).iter().map(|r| (line(r), r["rule"].as_str().unwrap().to_string())).collect()
}

/// A line may hold more than one mark. The first lines of each file explain them.
fn marked(text: &str) -> BTreeSet<(usize, String)> {
    let marks = |l: &str| l.split("FAULT ").skip(1).filter_map(|m| Some(m.split_whitespace().next()?.to_string())).collect::<Vec<_>>();
    text.lines().enumerate().skip(3).flat_map(|(i, l)| marks(l).into_iter().map(move |m| (i + 1, m))).collect()
}

const FILE: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/broken.tsx");
const TABLE: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/table.json");

/// The Markdown plug-in, whose editor `broken-page.tsx` uses.
const PLUGIN: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../../packages/plugin-markdown");
const PAGE: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/broken-page.tsx");
const CONDITIONS: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/conditions.tsx");

const BLOCK: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/broken-block.tsx");
const EXAMPLES: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../../packages/ui/src/blocks");

/// A block that names itself is held to its composition: each planted fault, and silence on right blocks,
/// on what names no block, and on the blocks' own examples.
#[test]
fn a_named_block_is_held_to_its_composition() {
    let marked = marked(&std::fs::read_to_string(BLOCK).unwrap());
    assert_eq!(marked.len(), 8);
    assert!(marked.iter().all(|(_, rule)| rule == "block-composition"));
    let said = reports(&[BLOCK]);
    assert_eq!(said.iter().map(|r| (line(r), r["rule"].as_str().unwrap().to_string())).collect::<BTreeSet<_>>(), marked);
    assert!(said.iter().all(|r| r["sure"].as_bool().unwrap()));
    assert_eq!(found(&[EXAMPLES]), BTreeSet::new());
}

const SETTINGS: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/broken-settings.tsx");

/// Issue #481: a block whose name stands on the button that opens it is the menu around that button; a count across
/// kinds; never this kind of item; and a gear with its menu among the frame's actions is the frame's own.
#[test]
fn a_block_named_on_its_button_is_held_to_its_composition() {
    let text = std::fs::read_to_string(SETTINGS).unwrap();
    let mut marks = BTreeSet::new();
    for (i, l) in text.lines().enumerate().skip(3) {
        for (mark, sure) in [("FAULT ", true), ("MAYBE ", false)] {
            marks.extend(l.split(mark).skip(1).filter_map(|m| Some((i + 1, m.split_whitespace().next()?.to_string(), sure))));
        }
    }
    assert_eq!(marks.len(), 22);
    let out = Command::new(env!("CARGO_BIN_EXE_verifier")).args(["--json", SETTINGS]).output().unwrap();
    let run: serde_json::Value = serde_json::from_slice(&out.stdout).unwrap();
    let said: BTreeSet<_> = run["reports"].as_array().unwrap().iter().map(|r| (line(r), r["rule"].as_str().unwrap().to_string(), r["sure"].as_bool().unwrap())).collect();
    assert_eq!(said, marks);
}

const TILES: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/broken-tiles.tsx");

/// Issue #473: a row of one to four tiles, each a card with one part for its words, nothing to press in it, and at most
/// two placeholders while it waits.
#[test]
fn a_row_of_number_tiles_is_held_to_its_composition() {
    let text = std::fs::read_to_string(TILES).unwrap();
    let mut marks = BTreeSet::new();
    for (i, l) in text.lines().enumerate().skip(3) {
        for (mark, sure) in [("FAULT ", true), ("MAYBE ", false)] {
            marks.extend(l.split(mark).skip(1).filter_map(|m| Some((i + 1, m.split_whitespace().next()?.to_string(), sure))));
        }
    }
    assert_eq!(marks.len(), 9);
    let said: BTreeSet<_> = reports(&[TILES]).iter().map(|r| (line(r), r["rule"].as_str().unwrap().to_string(), r["sure"].as_bool().unwrap())).collect();
    assert_eq!(said, marks);
}

/// A mistake in a block's data is said. Unsaid, the rule it was about would never be asked again.
#[test]
fn a_mistake_in_a_composition_is_said() {
    let right = std::fs::read_to_string(format!("{EXAMPLES}/screen-settings/screen-settings.composition.json")).unwrap();
    let run = |name: &str, text: &str| {
        let blocks = std::env::temp_dir().join(format!("8gn1-mistake-{}-{name}", std::process::id()));
        std::fs::create_dir_all(blocks.join("screen-settings")).unwrap();
        std::fs::write(blocks.join("screen-settings/screen-settings.composition.json"), text).unwrap();
        let out = Command::new(env!("CARGO_BIN_EXE_verifier")).args(["--json", "--blocks", blocks.to_str().unwrap(), SETTINGS]).output().unwrap();
        std::fs::remove_dir_all(&blocks).unwrap();
        (out.status.code(), String::from_utf8_lossy(&out.stderr).to_string())
    };
    assert_eq!(run("none", &right).0, Some(0));
    for (name, from, to) in [
        ("kind-counted", "\"of\": [\"DropdownMenuSwitchItem\"", "\"of\": [\"DropdownMenuSwitch\""),
        ("no-count", "\"count\": 8, ", ""),
        ("no-on", "\"on\": \"Button\", ", ""),
        ("misspelt", "\"most\":", "\"moste\":"),
        ("never", "\"never\": [\"Button\"", "\"never\": [\"Buton\""),
        ("count", "\"0 to 6\"", "\"0-6\""),
        ("after", "\"after\": \"DropdownMenuSwitchItem\"", "\"after\": \"DropdownMenuItems\""),
        ("block", "\"block\": \"screen-settings\"", "\"block\": \"settings\""),
    ] {
        assert!(right.contains(from), "{name}");
        let (code, said) = run(name, &right.replacen(from, to, 1));
        assert_eq!(code, Some(2), "{name}: {said}");
        assert!(said.contains("composition.json"), "{name}: {said}");
    }
}

const INSIDE_ITSELF: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/inside-itself.tsx");
const MANY_CHOICES: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/many-choices.tsx");

/// Issue #436: a function that calls itself on every branch, and a choice made on a choice many times over, are read
/// with little memory, and the screen under them is still judged.
#[test]
fn code_that_doubles_at_every_step_is_read_with_little_memory() {
    for file in [INSIDE_ITSELF, MANY_CHOICES] {
        let run = "ulimit -v 400000; exec \"$0\" --json \"$1\"";
        let out = Command::new("sh").args(["-c", run, env!("CARGO_BIN_EXE_verifier"), file]).output().unwrap();
        assert!(out.status.success(), "{file}: {}", String::from_utf8_lossy(&out.stderr));
        let text = std::fs::read_to_string(file).unwrap();
        let mut marks = BTreeSet::new();
        for (i, l) in text.lines().enumerate().skip(3) {
            for (mark, sure) in [("FAULT ", true), ("MAYBE ", false)] {
                marks.extend(l.split(mark).skip(1).filter_map(|m| Some((i + 1, m.split_whitespace().next()?.to_string(), sure))));
            }
        }
        let said: BTreeSet<_> = reports(&[file]).iter().map(|r| (line(r), r["rule"].as_str().unwrap().to_string(), r["sure"].as_bool().unwrap())).collect();
        assert_eq!(said, marks, "{file}");
    }
}

const SIX: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/broken-six.tsx");
const REPAIRED: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/repaired-six.tsx");

/// The six rules of issue #213: each planted fault, whether it is certain, and silence on the repaired copies.
#[test]
fn the_six_rules_hold_on_planted_and_repaired_faults() {
    let text = std::fs::read_to_string(SIX).unwrap();
    let mut marks = BTreeSet::new();
    for (i, l) in text.lines().enumerate().skip(3) {
        for (mark, sure) in [("FAULT ", true), ("MAYBE ", false)] {
            marks.extend(l.split(mark).skip(1).filter_map(|m| Some((i + 1, m.split_whitespace().next()?.to_string(), sure))));
        }
    }
    assert_eq!(marks.len(), 44);
    let said: BTreeSet<_> = reports(&[SIX]).iter().map(|r| (line(r), r["rule"].as_str().unwrap().to_string(), r["sure"].as_bool().unwrap())).collect();
    assert_eq!(said, marks);
    assert_eq!(found(&[REPAIRED]), BTreeSet::new());
}

const GAPS: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/broken-gaps.tsx");
const GAPS_REPAIRED: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/repaired-gaps.tsx");

/// Issues #436 and #437: what was once let through is reported, as certain as marked, and what was once reported
/// wrongly is silent. The planted file takes the library under one name, `import * as UI`, so that is read too.
#[test]
fn the_older_gaps_stay_closed() {
    let text = std::fs::read_to_string(GAPS).unwrap();
    let mut marks = BTreeSet::new();
    for (i, l) in text.lines().enumerate().skip(3) {
        for (mark, sure) in [("FAULT ", true), ("MAYBE ", false)] {
            marks.extend(l.split(mark).skip(1).filter_map(|m| Some((i + 1, m.split_whitespace().next()?.to_string(), sure))));
        }
    }
    assert_eq!(marks.len(), 11);
    let said: BTreeSet<_> = reports(&[GAPS]).iter().map(|r| (line(r), r["rule"].as_str().unwrap().to_string(), r["sure"].as_bool().unwrap())).collect();
    assert_eq!(said, marks);
    assert_eq!(found(&[GAPS_REPAIRED]), BTreeSet::new());
    // The run counts what is written as `UI.Button` as a use of the library, and says so.
    let out = Command::new(env!("CARGO_BIN_EXE_verifier")).args(["--json", GAPS]).output().unwrap();
    let run: serde_json::Value = serde_json::from_slice(&out.stdout).unwrap();
    assert_eq!((run["written"].as_u64(), run["missed"].as_array().map(Vec::len)), (Some(29), Some(0)));
    // Another library under one name is not ours: `Theirs.Button` in the right file is not counted.
    let out = Command::new(env!("CARGO_BIN_EXE_verifier")).args(["--json", GAPS_REPAIRED]).output().unwrap();
    let run: serde_json::Value = serde_json::from_slice(&out.stdout).unwrap();
    assert_eq!(run["written"].as_u64(), Some(77));
}

const SHELL: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/broken-shell.tsx");
const SHELL_REPAIRED: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/repaired-shell.tsx");

/// The composition of a component with parts (#378): the shell and the breadcrumbs. Each planted fault, whether it is
/// certain, and silence on the right screens.
#[test]
fn a_component_is_held_to_its_composition() {
    let text = std::fs::read_to_string(SHELL).unwrap();
    let mut marks = BTreeSet::new();
    for (i, l) in text.lines().enumerate().skip(3) {
        for (mark, sure) in [("FAULT ", true), ("MAYBE ", false)] {
            marks.extend(l.split(mark).skip(1).filter_map(|m| Some((i + 1, m.split_whitespace().next()?.to_string(), sure))));
        }
    }
    assert_eq!(marks.len(), 41);
    let said: BTreeSet<_> = reports(&[SHELL]).iter().map(|r| (line(r), r["rule"].as_str().unwrap().to_string(), r["sure"].as_bool().unwrap())).collect();
    assert_eq!(said, marks);
    assert_eq!(found(&[SHELL_REPAIRED]), BTreeSet::new());
    // Two faults on one element are both said: a navigation with two current places and no brand.
    let at_nav_alone = text.lines().position(|l| l.contains("export const navAlone")).unwrap() + 2;
    assert_eq!(reports(&[SHELL]).iter().filter(|r| line(r) == at_nav_alone).count(), 2);
    // Each report names the file and rule of the component it is about, not where the rule was first written.
    let source_of = |starts: &str| reports(&[SHELL]).iter().find(|r| r["message"].as_str().unwrap().starts_with(starts)).map(|r| r["source"].as_str().unwrap().to_string());
    assert_eq!(source_of("<Shell> has no <ShellBar>").as_deref(), Some("shell.md, rules 1 and 2"));
    assert_eq!(source_of("<ShellNav> has no <ShellBrand>").as_deref(), Some("shell.md, rules 2 and 5"));
    assert_eq!(source_of("This <ShellNavItem> has no `icon`").as_deref(), Some("shell.md, rule 3"));
    assert_eq!(source_of("The label \"All the open projects\"").as_deref(), Some("shell.md, rule 4"));
    assert_eq!(source_of("A heading of level 1").as_deref(), Some("shell.md, rule 6"));
    assert_eq!(source_of("<ShellActions> has 4 <Button>").as_deref(), Some("shell.md, rules 7 and 8"));
    assert_eq!(source_of("A <SaveButton> stands directly inside").as_deref(), Some("shell.md, rules 7 and 8"));
    assert_eq!(source_of("<Breadcrumbs> has no current <Breadcrumb>").as_deref(), Some("breadcrumbs.md, rules 1 and 8"));
    assert_eq!(source_of("This is a second <Breadcrumbs>").as_deref(), Some("breadcrumbs.md, rules 1 and 8"));
}

#[test]
fn every_marked_fault_is_reported_and_nothing_else() {
    for (file, count) in [(FILE, 10), (PAGE, 5)] {
        let marked = marked(&std::fs::read_to_string(file).unwrap());
        assert_eq!(marked.len(), count);
        assert_eq!(found(&[file]), marked);
    }
}

/// Each line of `conditions.tsx` ends with what is true of it. What the verifier does not understand is held to as well,
/// so that the list in the report stays right.
#[test]
fn conditions_are_understood_as_marked() {
    let said: BTreeMap<usize, bool> = reports(&[CONDITIONS]).iter().map(|r| (line(r), r["sure"].as_bool().unwrap())).collect();
    let text = std::fs::read_to_string(CONDITIONS).unwrap();
    let mut seen = 0;
    for (i, l) in text.lines().enumerate().filter(|(_, l)| l.starts_with("export const")) {
        let expected = match l.rsplit("// ").next().unwrap() {
            "ONE" => None,
            "TWO" => Some(true),
            "MAYBE" | "WRONG" => Some(false),
            other => panic!("line {}: {other}", i + 1),
        };
        assert_eq!(said.get(&(i + 1)).copied(), expected, "{l}");
        seen += 1;
    }
    assert_eq!(seen, 39);
}

/// The mark for a line-up counts in a sample, only for the rules that compare things, and never on a screen.
#[test]
fn a_line_up_is_quiet_only_in_a_sample() {
    let to = std::path::Path::new(env!("CARGO_TARGET_TMPDIR")).join("lineup.tsx");
    let code = r#"import { Button, Input } from "@8gn1/ui";
export const sizes = () => <div data-sample-lineup className="flex"><Button size="sm">S</Button><Button size="lg">L</Button><Input /></div>;"#;
    std::fs::write(&to, code).unwrap();
    let to = to.to_string_lossy().to_string();
    let rules = |args: &[&str]| found(args).into_iter().map(|(_, rule)| rule).collect::<Vec<_>>();
    assert_eq!(rules(&["--samples", &to]), ["control-has-name"]);
    assert_eq!(rules(&[&to]), ["control-has-name", "one-main-action", "same-height"]);
}

/// The names come from the table and from a plug-in's manifest: with other names in them and in the code, the result is the same.
#[test]
fn no_component_name_is_built_in() {
    let other = |path: &str, name: &str| {
        let text = std::fs::read_to_string(path).unwrap();
        let text = text
            .replace("@8gn1/ui", "other-kit")
            .replace("@8gn1/plugin-markdown", "other-writer")
            .replace("Button", "Knob")
            .replace("Input", "Box")
            .replace("Field", "Caption")
            .replace("Dialog", "Sheet")
            .replace("Tabs", "Folders")
            .replace("Card", "Tile")
            .replace("Table", "Grid")
            .replace("MarkdownEditor", "Writer")
            .replace("Select", "Chooser")
            .replace("Avatar", "Face")
            .replace("Segmented", "Joined")
            .replace("InlineValue", "PlainValue")
            .replace("InlineDate", "PlainDate")
            .replace("Progress", "Meter")
            .replace("Workload", "Load");
        let to = std::path::Path::new(env!("CARGO_TARGET_TMPDIR")).join(name);
        std::fs::write(&to, text).unwrap();
        to.to_string_lossy().to_string()
    };
    let table = other(TABLE, "other.json");
    let plugin = std::path::Path::new(env!("CARGO_TARGET_TMPDIR")).join("other-plugin");
    std::fs::create_dir_all(&plugin).unwrap();
    for file in ["manifest.json", "planted.tsx"] {
        other(&format!("{PLUGIN}/{file}"), &format!("other-plugin/{file}"));
    }
    let plugin = plugin.to_string_lossy().to_string();
    for (from, to) in [(FILE, "other.tsx"), (PAGE, "other-page.tsx"), (SIX, "other-six.tsx")] {
        // 8GN1's blocks are made of 8GN1's components, so another library does not take them along.
        assert_eq!(found(&["--table", &table, "--blocks", &plugin, "--plugins", &plugin, &other(from, to)]), found(&[from]));
    }
}

/// The pages of `broken-drawn.tsx` as `drawn/draw.mjs` read them from a browser. The line above each page says what must be
/// reported about it. After a change to the pages or to the walker: `draw.mjs --out`, and keep the trial's own pages.
#[test]
fn the_drawn_checks_hold_on_pages_read_before() {
    const RULES: [&str; 6] = ["same-height-drawn", "table-on-a-phone", "placeholder-fits", "control-has-name", "value-has-label", "short-labels"];
    let mut want = BTreeSet::new();
    let mut open: Vec<(String, String, bool)> = vec![];
    let mut pages = 0;
    for l in include_str!("../broken-drawn.tsx").lines() {
        let words: Vec<&str> = l.split_whitespace().collect();
        if let ["//", mark @ ("FAULT" | "MAYBE" | "RIGHT"), rest @ ..] = &words[..] {
            open = rest.iter().skip(1).map(|w| (rest[0].to_string(), w.to_string(), *mark == "FAULT")).collect();
        } else if let ["export", "const", name, ..] = &words[..] {
            pages += 1;
            want.extend(open.drain(..).map(|(rule, width, sure)| (format!("broken-drawn/{name}"), rule, width, sure)));
        }
    }
    assert_eq!(pages, 33);
    let file = concat!(env!("CARGO_MANIFEST_DIR"), "/drawn/broken-drawn.json");
    let text = |r: &serde_json::Value, k: &str| r[k].as_str().unwrap().to_string();
    let said: BTreeSet<_> = reports(&["--drawn", file])
        .iter()
        .filter(|r| RULES.contains(&r["rule"].as_str().unwrap()))
        .map(|r| (text(r, "screen"), text(r, "rule"), text(r, "camera"), r["sure"].as_bool().unwrap()))
        .collect();
    assert_eq!(said, want);
}

/// The pages of a file of promise pages, as `drawn/draw.mjs` walked them. The lines above a page say everything a promise must
/// say about it, and no line means nothing. After a change to the pages or to the walk: `draw.mjs --only <file> --out`.
fn the_pages_keep_their_marks(folder: &str, source: &str, count: usize) -> Vec<serde_json::Value> {
    let mut want = BTreeSet::new();
    let mut open: Vec<(String, String, bool)> = vec![];
    let mut pages = 0;
    for l in source.lines() {
        let words: Vec<&str> = l.split_whitespace().collect();
        if let ["//", mark @ ("FAULT" | "MAYBE"), promise, cameras @ ..] = &words[..] {
            open.extend(cameras.iter().map(|c| (promise.to_string(), c.to_string(), *mark == "FAULT")));
        } else if let ["export", "const" | "function", name, ..] = &words[..] {
            pages += 1;
            let name = name.split('(').next().unwrap();
            want.extend(open.drain(..).map(|(promise, camera, sure)| (format!("{folder}/{name}"), promise, camera, sure)));
        }
    }
    assert_eq!(pages, count);
    let file = format!("{}/drawn/{folder}.json", env!("CARGO_MANIFEST_DIR"));
    let text = |r: &serde_json::Value, k: &str| r[k].as_str().unwrap().to_string();
    let all = reports(&["--drawn", &file]);
    let said: BTreeSet<_> =
        all.iter().filter(|r| text(r, "source").contains(", promise ")).map(|r| (text(r, "screen"), text(r, "rule"), text(r, "camera"), r["sure"].as_bool().unwrap())).collect();
    let (missed, extra): (Vec<_>, Vec<_>) = (want.difference(&said).collect(), said.difference(&want).collect());
    assert!(missed.is_empty() && extra.is_empty(), "not reported: {missed:?}\nreported and not marked: {extra:?}");
    all
}

/// What the reports about one page say, through one camera.
fn said_of<'a>(all: &'a [serde_json::Value], screen: &str, camera: &str) -> Vec<&'a str> {
    all.iter().filter(|r| r["screen"] == screen && r["camera"] == camera).map(|r| r["message"].as_str().unwrap()).collect()
}

#[test]
fn the_promises_hold_on_pages_walked_before() {
    let all = the_pages_keep_their_marks("broken-promises", include_str!("../broken-promises.tsx"), 122);
    assert_eq!(said_of(&all, "broken-promises/HeldAndAList", "desk").len(), 1, "a page that is held still is one fault, not one for each row");
    assert_eq!(said_of(&all, "broken-promises/HiddenInHidden", "desk").len(), 1, "what is inside a hidden part that is drawn is not said again");
}

#[test]
fn the_promises_across_a_step_hold_on_pages_walked_before() {
    let all = the_pages_keep_their_marks("broken-steps", include_str!("../broken-steps.tsx"), 122);
    assert_eq!(said_of(&all, "broken-steps/AMenuThatAPhoneLacks", "phone").len(), 1, "a button that is missing is said, and not each thing in its menu too");
    // What a component leaves out on purpose is silent, and what is missing beside it is not.
    for (page, camera, words) in [
        ("SomethingElseGoneBesideTheNumbers", "phone", "\"Export\""),
        ("PreviousGoneFromThePages", "phone", "\"Previous\""),
        ("PageNumbersThatADeskLacks", "desk", "\"Page "),
        ("SomethingElseGoneBesideTheFoldButton", "phone", "\"Export\""),
        ("AFoldButtonThatADeskLacks", "desk", "\"Fold the navigation\""),
    ] {
        let said = said_of(&all, &format!("broken-steps/{page}"), camera);
        assert!(!said.is_empty() && said.iter().all(|m| m.contains(words)), "{page}: {said:?}");
    }
    // With one part of a group open at a time, what else left or moved is still said.
    for (page, words) in [
        ("OnePartAndABannerThatLeaves", "harbour closes"),
        ("OnePartAndSomethingMoves", "Twelve berths"),
        ("OnePartAndANoticeInItsColumn", "harbour closes"),
        ("OnePartAndTheSpaceUnderIt", "Twelve berths"),
        ("SeveralPartsStayOpen", "High at noon"),
    ] {
        let said = said_of(&all, &format!("broken-steps/{page}"), "desk");
        assert!(said.iter().any(|m| m.contains(words)), "{page}: {said:?}");
    }
    let named = said_of(&all, "broken-steps/OneOfThemSaysNothing", "desk");
    assert!(named.len() == 1 && named[0].contains("What changes: ") && named[0].contains("Boats waiting") && !named[0].contains("12:00"), "{named:?}");
}

/// A fact in the table that silences promise 13 is weighed by its reason, so a table without one is not read.
#[test]
fn a_fact_that_silences_without_a_reason_is_refused() {
    let table = std::fs::read_to_string(TABLE).unwrap();
    let fact = r#""left_out": [{"on": "phone", "inside": "li", "because": "A phone has no room for a row of numbers. It says \"Page 2 of 9\" between the two buttons."}]"#;
    assert!(table.contains(fact));
    for (name, left_out, said) in [
        ("no-reason", r#""left_out": [{"on": "phone", "inside": "li"}]"#, "because"),
        ("empty-reason", r#""left_out": [{"on": "phone", "inside": "li", "because": " "}]"#, "has no reason"),
        ("no-part", r#""left_out": [{"on": "phone", "because": "A reason."}]"#, "names no part"),
        ("no-width", r#""left_out": [{"on": "Phone", "inside": "li", "because": "A reason."}]"#, "neither"),
        ("misspelt", r#""left_out": [{"on": "phone", "inside": "li", "word": "x", "because": "A reason."}]"#, "word"),
    ] {
        let to = std::path::Path::new(env!("CARGO_TARGET_TMPDIR")).join(format!("table-{name}.json"));
        std::fs::write(&to, table.replace(fact, left_out)).unwrap();
        let out = Command::new(env!("CARGO_BIN_EXE_verifier")).args(["--json", "--table", to.to_str().unwrap(), FILE]).output().unwrap();
        let text = String::from_utf8_lossy(&out.stderr);
        assert!(out.status.code() == Some(2) && text.contains(said), "{name}: {:?} {text}", out.status.code());
    }
}

/// A door lets one rule through on the next line, for a reason. Anything wrong with it is reported.
#[test]
fn a_door_needs_a_rule_a_reason_and_a_fault() {
    const DOORS: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/doors.tsx");
    let marked = marked(&std::fs::read_to_string(DOORS).unwrap());
    assert_eq!(marked.len(), 7);
    assert_eq!(found(&[DOORS]), marked);
}

/// Every rule can have a door: the names a door may use are the names the reports use.
#[test]
fn the_reports_use_the_names_a_door_knows() {
    let to = std::path::Path::new(env!("CARGO_TARGET_TMPDIR")).join("name.tsx");
    let used: BTreeSet<String> = [FILE, PAGE, SIX, BLOCK, SHELL].iter().flat_map(|f| found(&[f])).map(|(_, rule)| rule).collect();
    assert_eq!(used.len(), 15);
    for rule in used {
        std::fs::write(&to, format!("// verify-disable-next-line {rule} -- a test\nexport const None = () => <p />;")).unwrap();
        let said = reports(&[to.to_str().unwrap()]);
        assert!(said.len() == 1 && said[0]["message"].as_str().unwrap().starts_with("Nothing on the next line"), "{rule}: {said:?}");
    }
}

/// How the command ends: 1 for a certain report or a file it cannot read, 0 for "may be", 2 when there is nothing to check.
#[test]
fn a_certain_report_fails_the_run() {
    let folder = std::path::Path::new(env!("CARGO_TARGET_TMPDIR")).join("ends");
    std::fs::create_dir_all(folder.join("empty")).unwrap();
    let end = |name: &str, code: &str| {
        let to = folder.join(name);
        std::fs::write(&to, format!("import {{ Avatar, Select }} from \"@8gn1/ui\";\n{code}")).unwrap();
        Command::new(env!("CARGO_BIN_EXE_verifier")).arg(to).output().unwrap().status.code()
    };
    assert_eq!(end("fault.tsx", "export const A = () => <Avatar fallback=\"RS\" />;"), Some(1));
    assert_eq!(end("right.tsx", "export const A = () => <Avatar fallback=\"RS\" aria-label=\"Robin Stone\" />;"), Some(0));
    assert_eq!(
        end(
            "maybe.tsx",
            "export const A = ({ people }: { people: { id: string; name: string }[] }) => <Select aria-label=\"Owner\">{people.map((p) => <option key={p.id}>{p.name}</option>)}</Select>;"
        ),
        Some(0)
    );
    assert_eq!(end("torn.tsx", "export const A = () => <p"), Some(1));
    let empty = Command::new(env!("CARGO_BIN_EXE_verifier")).arg(folder.join("empty")).output().unwrap();
    assert_eq!(empty.status.code(), Some(2));
}
