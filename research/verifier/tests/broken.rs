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

const PAGE: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/broken-page.tsx");
const CONDITIONS: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/conditions.tsx");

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
    assert_eq!(marks.len(), 35);
    let said: BTreeSet<_> = reports(&[SIX]).iter().map(|r| (line(r), r["rule"].as_str().unwrap().to_string(), r["sure"].as_bool().unwrap())).collect();
    assert_eq!(said, marks);
    assert_eq!(found(&[REPAIRED]), BTreeSet::new());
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

/// The names come from the table: with other names in both the table and the code, the result is the same.
#[test]
fn no_component_name_is_built_in() {
    let other = |path: &str, name: &str| {
        let text = std::fs::read_to_string(path).unwrap();
        let text = text
            .replace("@8gn1/ui", "other-kit")
            .replace("Button", "Knob")
            .replace("Input", "Box")
            .replace("Field", "Caption")
            .replace("Dialog", "Sheet")
            .replace("Tabs", "Folders")
            .replace("Card", "Tile")
            .replace("Table", "Grid")
            .replace("BarChart", "Plot")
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
    for (from, to) in [(FILE, "other.tsx"), (PAGE, "other-page.tsx"), (SIX, "other-six.tsx")] {
        assert_eq!(found(&["--table", &table, &other(from, to)]), found(&[from]));
    }
}

/// The pages of `broken-drawn.tsx` as `drawn/draw.mjs` read them from a browser. The line above each page says what must be
/// reported about it. After a change to the pages or to the walker: `draw.mjs --out`, and keep the trial's own pages.
#[test]
fn the_drawn_checks_hold_on_pages_read_before() {
    const RULES: [&str; 3] = ["same-height-drawn", "table-on-a-phone", "placeholder-fits"];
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
    assert_eq!(pages, 19);
    let file = concat!(env!("CARGO_MANIFEST_DIR"), "/drawn/broken-drawn.json");
    let text = |r: &serde_json::Value, k: &str| r[k].as_str().unwrap().to_string();
    let said: BTreeSet<_> = reports(&["--drawn", file])
        .iter()
        .filter(|r| RULES.contains(&r["rule"].as_str().unwrap()))
        .map(|r| (text(r, "screen"), text(r, "rule"), text(r, "width"), r["sure"].as_bool().unwrap()))
        .collect();
    assert_eq!(said, want);
}
