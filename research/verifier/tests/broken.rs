//! `broken.tsx` marks each fault on its line. The verifier must report those lines, those rules, and nothing else.
use std::collections::BTreeSet;
use std::process::Command;

fn found(args: &[&str]) -> BTreeSet<(usize, String)> {
    let out = Command::new(env!("CARGO_BIN_EXE_verifier")).arg("--json").args(args).output().unwrap();
    assert!(out.status.success(), "{}", String::from_utf8_lossy(&out.stderr));
    let json: serde_json::Value = serde_json::from_slice(&out.stdout).unwrap();
    let reports = json["reports"].as_array().unwrap();
    reports.iter().map(|r| (r["place"].as_str().unwrap().rsplit(':').nth(1).unwrap().parse().unwrap(), r["rule"].as_str().unwrap().to_string())).collect()
}

fn marked(text: &str) -> BTreeSet<(usize, String)> {
    let mark = |l: &str| Some(l.split_once("FAULT ")?.1.split_whitespace().next()?.to_string());
    text.lines().enumerate().skip(3).filter_map(|(i, l)| Some((i + 1, mark(l)?))).collect()
}

const FILE: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/broken.tsx");
const TABLE: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/table.json");

#[test]
fn every_marked_fault_is_reported_and_nothing_else() {
    let marked = marked(&std::fs::read_to_string(FILE).unwrap());
    assert_eq!(marked.len(), 9);
    assert_eq!(found(&[FILE]), marked);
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
            .replace("Tabs", "Folders");
        let to = std::path::Path::new(env!("CARGO_TARGET_TMPDIR")).join(name);
        std::fs::write(&to, text).unwrap();
        to.to_string_lossy().to_string()
    };
    let (file, table) = (other(FILE, "other.tsx"), other(TABLE, "other.json"));
    assert_eq!(found(&["--table", &table, &file]), found(&[FILE]));
}
