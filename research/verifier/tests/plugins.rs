//! A plug-in opens itself with a manifest (docs/decisions/0009-a-plug-in-opens-itself.md). `plugin-fixture` is a plug-in
//! made up for these tests: the verifier knows nothing of it but what its manifest says.
use std::path::{Path, PathBuf};
use std::process::{Command, Output};

const HERE: &str = env!("CARGO_MANIFEST_DIR");

fn run(args: &[&str]) -> Output {
    Command::new(env!("CARGO_BIN_EXE_verifier")).args(args).output().unwrap()
}
fn said(out: &Output) -> String {
    format!("{}{}", String::from_utf8_lossy(&out.stdout), String::from_utf8_lossy(&out.stderr))
}
fn fixture(rest: &str) -> String {
    format!("{HERE}/plugin-fixture/{rest}")
}

/// A copy of the fixture in a folder of its own, with the third party installed beside it in the version given.
fn installed(name: &str, version: Option<&str>) -> PathBuf {
    let dir = std::env::temp_dir().join(format!("8gn1-plugin-{name}-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    for file in ["manifest.json", "planted.tsx"] {
        std::fs::copy(fixture(file), dir.join(file)).unwrap();
    }
    if let Some(version) = version {
        let package = dir.join("node_modules/thirdparty-gauge");
        std::fs::create_dir_all(&package).unwrap();
        std::fs::write(package.join("package.json"), format!(r#"{{"name":"thirdparty-gauge","version":"{version}"}}"#)).unwrap();
    }
    dir
}
fn with(dir: &Path) -> Output {
    run(&["--plugins", dir.to_str().unwrap(), dir.join("planted.tsx").to_str().unwrap()])
}

#[test]
fn a_manifest_opens_the_outside_of_a_plug_in() {
    let planted = fixture("planted.tsx");
    // Without the manifest the verifier knows nothing of the plug-in's component, and is silent.
    let closed = run(&["--no-plugins", &planted]);
    assert!(closed.status.success());
    assert!(said(&closed).contains("0 certain"), "{}", said(&closed));
    // With it, the planted fault is reported, on its line.
    let open = run(&["--plugins", &fixture(""), &planted]);
    let text = said(&open);
    assert_eq!(open.status.code(), Some(1), "{text}");
    assert!(text.contains("planted.tsx:7:") && text.contains("bar-has-name"), "{text}");
    assert!(text.contains("1 certain"), "{text}");
}

#[test]
fn the_report_says_how_much_of_a_plug_in_was_opened_and_that_it_is_proven() {
    let text = said(&run(&["--plugins", &fixture(""), &fixture("planted.tsx")]));
    assert!(text.contains("== Plug-ins"), "{text}");
    assert!(text.contains("@fixture/plugin-gauge: outside opened, 1 component; 3 landmarks listed, 1 of them fragile"), "{text}");
    assert!(text.contains("proven: 1 planted fault reported, and nothing else"), "{text}");
}

#[test]
fn an_installed_version_is_compared_with_the_versions_it_was_proven_with() {
    let proven = said(&with(&installed("proven", Some("2.4.1"))));
    assert!(proven.contains("thirdparty-gauge 2.4.1: among the versions it was proven with (2.0.0 up to 3.0.0)"), "{proven}");
    // Allowed, perhaps, but nobody tested it: still checked, and said loudly.
    let newer = with(&installed("newer", Some("3.1.0")));
    let text = said(&newer);
    assert!(text.contains("thirdparty-gauge 3.1.0 IS NOT A PROVEN VERSION: proven from 2.0.0 up to 3.0.0"), "{text}");
    assert!(text.contains("bar-has-name"), "{text}");
    // The end of the range is left out; a version made before release still counts by its numbers.
    assert!(said(&with(&installed("edge", Some("3.0.0")))).contains("IS NOT A PROVEN VERSION"));
    assert!(said(&with(&installed("pre", Some("2.9.0-beta.1")))).contains("among the versions"));
    let missing = said(&with(&installed("missing", None)));
    assert!(missing.contains("thirdparty-gauge is not installed here, so its version was not compared"), "{missing}");
}

#[test]
fn a_plug_in_without_planted_faults_is_unproven_and_says_so() {
    let out = run(&["--plugins", &fixture("cases/unproven"), &fixture("planted.tsx")]);
    let text = said(&out);
    assert!(text.contains("UNPROVEN: it ships no planted faults"), "{text}");
    // It is still opened and checked.
    assert!(text.contains("bar-has-name"), "{text}");
}

#[test]
fn a_proof_that_does_not_hold_fails_the_run() {
    // This manifest does not say that the component needs a name, so the planted fault is not reported.
    let out = run(&["--plugins", &fixture("cases/false-proof"), &fixture("planted.tsx")]);
    let text = said(&out);
    assert_eq!(out.status.code(), Some(1), "{text}");
    assert!(text.contains("THE PROOF FAILS") && text.contains("not reported: line 7 bar-has-name"), "{text}");
}

#[test]
fn a_manifest_that_is_wrong_stops_the_run_and_says_why() {
    for (case, why) in [
        ("bad-role", "a landmark has the role \"needle\""),
        ("bad-landmark", "either a name the plug-in writes, or the third party's address"),
        ("newer-format", "written in format 2, and this verifier reads format 1"),
        ("name-taken", "a component named Button is already known"),
        ("bad-versions", "the first below the second"),
    ] {
        let out = run(&["--plugins", &fixture(&format!("cases/{case}")), &fixture("planted.tsx")]);
        assert_eq!(out.status.code(), Some(2), "{case}: {}", said(&out));
        assert!(said(&out).contains(why), "{case}: {}", said(&out));
    }
}
