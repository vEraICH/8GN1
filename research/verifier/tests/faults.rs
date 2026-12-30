//! The old faults that the drawn-page verifier is proved on (`proof/old-faults.json`): thirteen of them, each with the
//! commit before its repair and the one after it. A shallow clone, as GitHub's workflow makes, does not have old commits.
//! There the test checks what it can and says what it could not.
use std::io::Write;
use std::process::Command;

const HERE: &str = env!("CARGO_MANIFEST_DIR");

fn git(args: &[&str]) -> Option<String> {
    let out = Command::new("git").arg("-C").arg(HERE).args(args).output().ok()?;
    out.status.success().then(|| String::from_utf8_lossy(&out.stdout).into_owned())
}

#[test]
fn every_old_fault_has_its_two_commits() {
    let file: serde_json::Value = serde_json::from_str(include_str!("../proof/old-faults.json")).unwrap();
    let faults = file["faults"].as_array().unwrap();
    assert_eq!(faults.len(), 13);
    let shallow = git(&["rev-parse", "--is-shallow-repository"]).is_none_or(|said| said.trim() != "false");
    let (mut ids, mut unread) = (std::collections::BTreeSet::new(), 0);
    let (mut said, mut commits) = (std::collections::BTreeSet::new(), std::collections::BTreeMap::new());
    for fault in faults {
        let text = |key: &str| fault[key].as_str().filter(|s| !s.is_empty()).unwrap_or_else(|| panic!("no {key}: {fault}"));
        let id = text("id");
        assert!(ids.insert(id), "{id} is there twice");
        for key in ["component", "situation", "camera", "frame", "fault"] {
            text(key);
        }
        assert!(["phone", "desk", "low", "large text"].contains(&text("camera")), "{id}");
        assert!(["rest", "open", "deeper", "closed again", "scrolled"].contains(&text("frame")), "{id}");
        assert!(fault["pr"].as_u64().is_some_and(|pr| id.starts_with(&format!("{pr}-"))), "{id}");
        let (before, after) = (text("before"), text("after"));
        assert!(said.insert(text("situation").to_string()), "{id} is another fault under a new name");
        assert_eq!(*commits.entry(text("id")[..3].to_string()).or_insert((before, after)), (before, after), "{id}: other commits than the pull request's other faults");
        assert_ne!(before, after, "{id}");
        let there = [before, after].map(|commit| {
            assert!(commit.len() == 40 && commit.bytes().all(|b| b.is_ascii_hexdigit()), "{id}: {commit} is not a full commit");
            let there = git(&["cat-file", "-e", &format!("{commit}^{{commit}}")]).is_some();
            if !shallow {
                assert!(git(&["merge-base", "--is-ancestor", commit, "HEAD"]).is_some(), "{id}: {commit} is not in the history");
            }
            there
        });
        if there != [true, true] {
            // Only a shallow clone comes this far without a commit: a full one has failed above.
            unread += 1;
            continue;
        }
        if !shallow {
            assert!(git(&["merge-base", "--is-ancestor", before, after]).is_some(), "{id}: the commit after does not follow the one before");
        }
        // The line that makes the fault is in the file before the repair, and not after it.
        let (path, line) = (fault["evidence"]["file"].as_str().unwrap(), fault["evidence"]["line"].as_str().unwrap());
        let holds = |commit: &str| git(&["show", &format!("{commit}:{path}")]).unwrap_or_else(|| panic!("{id}: no {path} at {commit}")).contains(line);
        assert!(holds(before), "{id}: {path} does not hold the line before the repair");
        assert!(!holds(after), "{id}: {path} still holds the line after the repair");
    }
    if shallow {
        // Written past the test runner's capture, so that it is seen when the test passes.
        writeln!(
            std::io::stderr(),
            "\nold faults: a shallow clone. Not checked: that the commits are in the history. For {unread} of the 13 faults a commit is not here, and their code was not read."
        )
        .unwrap();
    }
}
