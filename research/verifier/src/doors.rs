//! Reports that do not count, and why. A door is a comment in the code: a rule is broken here on purpose. A known fault is a
//! line in `known.json`: a mistake that waits for its issue. Both are printed on every run, and one that nobody needs any
//! more is reported itself, so that none is forgotten.
use crate::read::File;
use crate::rules::{NAMES, Report};
use crate::tree::At;
use serde::Deserialize;

const DOOR: &str = "verify-disable-next-line";
const SOURCE: &str = "docs/conventions/verify.md";

/// A report that was let through, and the reason or the issue.
pub struct Let {
    pub report: Report,
    pub why: String,
}

#[derive(Deserialize)]
pub struct Known {
    /// From the root of the repository.
    file: String,
    /// The whole line the report points at, without the space around it.
    code: String,
    rule: String,
    issue: u32,
}

fn line(text: &str, offset: u32) -> usize {
    text[..offset as usize].matches('\n').count()
}

fn fault(at: At, message: String) -> Report {
    Report { rule: "door", source: SOURCE.to_string(), at, node: 0, message, sure: true }
}

/// Takes out what a door in the code lets through. What is wrong with a door becomes a report.
pub fn doors(files: &[File], reports: &mut Vec<Report>) -> Vec<Let> {
    let (mut out, mut faults) = (vec![], vec![]);
    for (i, file) in files.iter().enumerate() {
        for (start, end) in file.comments() {
            let Some(rest) = file.text[start as usize..end as usize].trim_start_matches(['/', '*', ' ']).strip_prefix(DOOR) else { continue };
            let at = At { file: i, offset: start };
            let (rules, reason) = rest.trim_end_matches(['/', '*', ' ', '\n']).split_once(" -- ").unwrap_or((rest.trim_end_matches(['/', '*', ' ', '\n']), ""));
            if reason.trim().is_empty() {
                faults.push(fault(at, format!("This door has no reason, so it stays shut. Write: {DOOR} <rule> -- <why>.")));
                continue;
            }
            for rule in rules.split(',').map(str::trim) {
                if !NAMES.contains(&rule) {
                    faults.push(fault(at, format!("There is no rule named \"{rule}\". The rules are: {}.", NAMES.join(", "))));
                    continue;
                }
                let next = line(file.text, end) + 1;
                let (through, stay): (Vec<Report>, Vec<Report>) =
                    std::mem::take(reports).into_iter().partition(|r| r.at.file == i && r.rule == rule && line(file.text, r.at.offset) == next);
                *reports = stay;
                if through.is_empty() {
                    faults.push(fault(at, format!("Nothing on the next line breaks {rule}. Take this door out.")));
                }
                out.extend(through.into_iter().map(|report| Let { report, why: reason.trim().to_string() }));
            }
        }
    }
    reports.extend(faults);
    out
}

/// Takes out the known faults. A known fault that is gone, in a file that was read, becomes a report.
pub fn known(files: &[File], reports: &mut Vec<Report>, list: &[Known]) -> Vec<Let> {
    let mut out = vec![];
    for known in list {
        let Some(i) = files.iter().position(|f| f.path.ends_with(&known.file)) else { continue };
        let text = files[i].text;
        let found = |r: &Report| r.at.file == i && r.rule == known.rule && text.lines().nth(line(text, r.at.offset)).is_some_and(|l| l.trim() == known.code);
        let (through, stay): (Vec<Report>, Vec<Report>) = std::mem::take(reports).into_iter().partition(found);
        *reports = stay;
        if through.is_empty() {
            reports.push(fault(
                At { file: i, offset: 0 },
                format!("The known fault #{} ({}) is not here any more. Take it out of research/verifier/known.json.", known.issue, known.rule),
            ));
        }
        out.extend(through.into_iter().map(|report| Let { report, why: format!("#{}", known.issue) }));
    }
    out
}
