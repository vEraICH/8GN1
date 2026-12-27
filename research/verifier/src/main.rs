//! Research trial for 8GN1, issues #188, #201 and #213. Reads screens written in TSX as trees and runs fourteen design rules over them.
//!
//!   cargo run --release --manifest-path research/verifier/Cargo.toml
//!
//! With no paths it checks 8GN1's own samples, the catalogue app, and files that break each rule on purpose.
//!   --bench          time each step (the best and the middle of many runs)
//!   --tree           print the trees instead of checking them
//!   --json           print the reports as JSON, one line for each set of files
//!   --closed         do not open up components written in the project, to see what that is worth
//!   --heights NAME   which set of heights in the table to use (default 0.1.1)
//!   --table FILE     another table
//!   --samples        the files given are samples, so the mark for a line-up counts
//!   --unmarked       read our own samples as they are, without the marks this trial adds (see lineups.json)
mod read;
mod rules;
mod table;
mod tree;

use oxc_allocator::Allocator;
use read::{File, Reader, parse, tidy};
use rules::{Check, RULES, Report};
use std::collections::{BTreeMap, HashSet};
use std::path::{Path, PathBuf};
use std::process::exit;
use std::time::{Duration, Instant};
use table::Table;
use tree::{At, Kind, Tree};

struct Options {
    bench: bool,
    tree: bool,
    json: bool,
    closed: bool,
    samples: bool,
    unmarked: bool,
    heights: String,
    table: PathBuf,
    paths: Vec<PathBuf>,
}

fn options() -> Options {
    let here = Path::new(env!("CARGO_MANIFEST_DIR"));
    let mut o =
        Options { bench: false, tree: false, json: false, closed: false, samples: false, unmarked: false, heights: "0.1.1".into(), table: here.join("table.json"), paths: vec![] };
    let mut args = std::env::args().skip(1);
    while let Some(a) = args.next() {
        let mut value = || args.next().unwrap_or_else(|| stop(&format!("{a} needs a value")));
        match a.as_str() {
            "--bench" => o.bench = true,
            "--tree" => o.tree = true,
            "--json" => o.json = true,
            "--closed" => o.closed = true,
            "--samples" => o.samples = true,
            "--unmarked" => o.unmarked = true,
            "--heights" => o.heights = value(),
            "--table" => o.table = value().into(),
            _ if a.starts_with("--") => stop(&format!("unknown option {a}")),
            _ => o.paths.push(a.into()),
        }
    }
    o
}

fn stop(message: &str) -> ! {
    eprintln!("verifier: {message}");
    exit(2)
}

/// Every TypeScript file under a path, in a fixed order.
fn sources(path: &Path, out: &mut Vec<PathBuf>) {
    if path.is_file() {
        out.push(path.to_path_buf());
        return;
    }
    let Ok(entries) = std::fs::read_dir(path) else { stop(&format!("cannot read {}", path.display())) };
    let mut entries: Vec<PathBuf> = entries.flatten().map(|e| e.path()).collect();
    entries.sort();
    for entry in entries {
        let name = entry.file_name().unwrap_or_default().to_string_lossy().to_string();
        if entry.is_dir() {
            if !name.starts_with('.') && !["node_modules", "dist", "target"].contains(&name.as_str()) {
                sources(&entry, out);
            }
        } else if (name.ends_with(".tsx") || name.ends_with(".ts")) && ![".d.ts", ".test.ts", ".test.tsx"].iter().any(|e| name.ends_with(e)) {
            out.push(entry);
        }
    }
}

struct Checked<'a> {
    files: &'a [File<'a>],
    trees: Vec<Tree>,
    reports: Vec<Report>,
    /// Parse, build, check.
    times: [Duration; 3],
    reader: Reader<'a>,
}

/// Reads the files' texts as trees and checks them. The time of each step comes back with the result.
fn check<'a>(allocator: &'a Allocator, texts: &[(PathBuf, String)], table: &'a Table, samples: bool, o: &Options) -> Checked<'a> {
    let start = Instant::now();
    // The files must outlive the reader, and the trial ends when it has printed: they are never freed.
    let files: &'a [File<'a>] = Vec::leak(texts.iter().map(|(path, text)| parse(allocator, path.clone(), text)).collect());
    let parsed = start.elapsed();
    let mut reader = Reader::new(files, table);
    reader.open_local = !o.closed;
    let trees = reader.screens(0..files.len());
    let built = start.elapsed();
    let mut reports: Vec<Report> = trees.iter().flat_map(|tree| Check { tree, table, heights: &o.heights, samples }.all()).collect();
    // A component drawn on several screens is reported once.
    reports.sort_by(|a, b| (a.at, a.rule, a.source, !a.sure).cmp(&(b.at, b.rule, b.source, !b.sure)));
    reports.dedup_by(|a, b| a.at == b.at && a.rule == b.rule && a.source == b.source);
    let checked = start.elapsed();
    Checked { files, trees, reports, times: [parsed, built - parsed, checked - built], reader }
}

/// Our samples as they would be with the mark in them: `lineups.json` names the samples, and the mark goes on the
/// outermost element of each. The package itself is not changed.
fn marked(mut texts: Vec<(PathBuf, String)>, marks: &[String], mark: &str) -> Vec<(PathBuf, String)> {
    for name in marks {
        let (component, sample) = name.split_once('/').unwrap_or_else(|| stop(&format!("lineups.json: {name} is not component/sample")));
        let found = texts.iter_mut().find(|(path, _)| path.ends_with(format!("{component}/{component}.samples.tsx"))).and_then(|(_, text)| {
            let start = text.find(&format!("export const {sample} = "))?;
            let tag = start + text[start..].find('<')? + 1;
            let end = tag + text[tag..].find(|c: char| !c.is_alphanumeric())?;
            text.insert_str(end, &format!(" {mark}"));
            Some(())
        });
        found.unwrap_or_else(|| stop(&format!("lineups.json: there is no sample {name}")));
    }
    texts
}

fn place(files: &[File], at: At, base: &Path) -> String {
    let file = &files[at.file];
    let before = &file.text[..at.offset as usize];
    let line = before.matches('\n').count() + 1;
    let column = before.len() - before.rfind('\n').map_or(0, |i| i + 1) + 1;
    format!("{}:{line}:{column}", file.path.strip_prefix(base).unwrap_or(&file.path).display())
}

fn main() {
    let o = options();
    let text = std::fs::read_to_string(&o.table).unwrap_or_else(|e| stop(&format!("{}: {e}", o.table.display())));
    let table: Table = serde_json::from_str(&text).unwrap_or_else(|e| stop(&format!("{}: {e}", o.table.display())));
    if !table.heights.contains_key(&o.heights) {
        stop(&format!("the table has no heights named {}", o.heights));
    }
    let root = tidy(&Path::new(env!("CARGO_MANIFEST_DIR")).join("../.."));
    let marks: Vec<String> = serde_json::from_str(include_str!("../lineups.json")).unwrap_or_else(|e| stop(&format!("lineups.json: {e}")));
    let sets: Vec<(String, Vec<PathBuf>)> = if o.paths.is_empty() {
        let mut samples = vec![];
        sources(&root.join("packages/ui/src/components"), &mut samples);
        samples.retain(|p| p.to_string_lossy().ends_with(".samples.tsx"));
        let mut app = vec![];
        sources(&root.join("apps/catalogue/src"), &mut app);
        vec![
            ("8GN1's samples".into(), samples),
            ("The catalogue app".into(), app),
            (
                "Broken on purpose".into(),
                vec![root.join("research/verifier/broken.tsx"), root.join("research/verifier/broken-page.tsx"), root.join("research/verifier/broken-six.tsx")],
            ),
        ]
    } else {
        let mut found = vec![];
        o.paths.iter().for_each(|p| sources(&tidy(&std::path::absolute(p).unwrap_or_else(|e| stop(&e.to_string()))), &mut found));
        vec![("The files given".into(), found)]
    };

    for (name, paths) in sets {
        let start = Instant::now();
        let texts: Vec<(PathBuf, String)> =
            paths.into_iter().map(|p| std::fs::read_to_string(&p).map(|t| (p.clone(), t)).unwrap_or_else(|e| stop(&format!("{}: {e}", p.display())))).collect();
        let read = start.elapsed();
        let own_samples = name == "8GN1's samples";
        let samples = own_samples || o.samples;
        let texts = if own_samples && !o.unmarked { marked(texts, &marks, &table.line_up) } else { texts };
        let allocator = Allocator::default();
        let Checked { files, trees, reports, times, reader } = check(&allocator, &texts, &table, samples, &o);
        let reached: HashSet<At> = trees.iter().flat_map(|t| &t.nodes).filter(|n| matches!(n.kind, Kind::Element { ours: true, .. })).map(|n| n.at).collect();
        let asked = trees.iter().map(|tree| Check { tree, table: &table, heights: &o.heights, samples }.asked()).fold([0; RULES], |a, b| std::array::from_fn(|i| a[i] + b[i]));
        let written = reader.written();
        let missed: Vec<_> = written.iter().filter(|(at, _)| !reached.contains(at)).collect();
        let ms = |d: Duration| format!("{:.2} ms", d.as_secs_f64() * 1000.0);

        if o.tree {
            for tree in &trees {
                println!("{} ({})", tree.name, place(files, tree.nodes[0].at, &root));
                print(tree, 0, 1);
            }
            continue;
        }
        if o.json {
            let list: Vec<_> = reports
                .iter()
                .map(|r| serde_json::json!({ "rule": r.rule, "source": r.source, "place": place(files, r.at, &root), "sure": r.sure, "message": r.message }))
                .collect();
            println!(
                "{}",
                serde_json::json!({ "set": name, "screens": trees.len(), "asked": asked, "written": written.len(), "missed": missed.iter().map(|(at, name)| format!("{name} {}", place(files, *at, &root))).collect::<Vec<_>>(), "reports": list })
            );
            continue;
        }
        let nodes = trees.iter().flat_map(|t| &t.nodes);
        let elements = nodes.clone().filter(|n| matches!(n.kind, Kind::Element { .. })).count();
        let ours = nodes.clone().filter(|n| matches!(n.kind, Kind::Element { ours: true, .. })).count();
        println!(
            "\n== {name}\n{} files, {} lines, {} screens, {elements} elements ({ours} from the library)",
            files.len(),
            texts.iter().map(|(_, t)| t.lines().count()).sum::<usize>(),
            trees.len()
        );
        println!("{} library elements are written in the code; {} of them are in no tree{}", written.len(), missed.len(), if missed.is_empty() { "" } else { ":" });
        missed.iter().for_each(|(at, name)| println!("    <{name}> {}", place(files, *at, &root)));
        println!(
            "to judge: {} lines with two controls or more, {} views with a main action, {} controls and fields that need a name, {} rows of values, {} actions in a card, {} card titles on a page, {} editors, {} charts on a page, {} lists to choose from, {} dialogs with an action, {} choices with a label, {} values in a row, {} avatars, {} bars",
            asked[0], asked[1], asked[2], asked[3], asked[4], asked[5], asked[6], asked[7], asked[8], asked[9], asked[10], asked[11], asked[12], asked[13]
        );
        let mut holes: BTreeMap<&str, usize> = BTreeMap::new();
        nodes.clone().for_each(|n| {
            if let Kind::Hole(why, _) = n.kind {
                *holes.entry(why).or_default() += 1
            }
        });
        if !holes.is_empty() {
            println!("not seen: {}", holes.iter().map(|(why, n)| format!("{n} × {why}")).collect::<Vec<_>>().join("; "));
        }
        let errors: usize = files.iter().map(|f| f.errors).sum();
        if errors > 0 {
            println!("{errors} syntax errors: what follows may miss things");
        }
        println!("read from disk {}, parse {}, build the trees {}, check the rules {}", ms(read), ms(times[0]), ms(times[1]), ms(times[2]));
        for r in &reports {
            println!("\n{}  {}{}\n    {} ({})", place(files, r.at, &root), r.rule, if r.sure { "" } else { " (may be)" }, r.message, r.source);
        }
        println!("\n{} reports", reports.len());
        if o.bench {
            let mut runs: Vec<[Duration; 3]> = (0..200).map(|_| check(&Allocator::default(), &texts, &table, samples, &o).times).collect();
            for (i, step) in ["parse", "build the trees", "check the rules"].iter().enumerate() {
                runs.sort_by_key(|r| r[i]);
                println!("{step}: middle of 200 runs {}, best {}", ms(runs[100][i]), ms(runs[0][i]));
            }
            runs.sort_by_key(|r| r.iter().sum::<Duration>());
            println!("all steps: middle {}, best {}", ms(runs[100].iter().sum()), ms(runs[0].iter().sum()));
        }
    }
}

fn print(tree: &Tree, id: usize, depth: usize) {
    for &c in &tree.nodes[id].children {
        let text = match &tree.nodes[c].kind {
            Kind::Element { tag, ours, props, open } => {
                let props: Vec<String> = props.iter().map(|(n, v)| format!("{n}={v:?}")).collect();
                format!("{}{tag} {}{}", if *ours { "● " } else { "" }, props.join(" "), if *open { " …" } else { "" })
            }
            other => format!("{other:?}"),
        };
        println!("{}{text}", "  ".repeat(depth));
        print(tree, c, depth + 1);
    }
}
