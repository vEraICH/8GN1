//! The verifier: reads screens written in TSX as trees and runs fourteen design rules over them. `pnpm verify` runs it, see
//! docs/conventions/verify.md.
//!
//!   cargo run --release --manifest-path research/verifier/Cargo.toml -- [paths]
//!
//! With no paths it checks 8GN1's own samples and the catalogue app. It ends with 1 when a report is certain, and with 2
//! when it could not do its work. With --json, --tree or --drawn it only prints.
//!   --bench          also say what was read and asked, and time each step (the best and the middle of many runs)
//!   --tree           print the trees instead of checking them
//!   --json           print the reports as JSON, one line for each set of files
//!   --closed         do not open up components written in the project, to see what that is worth
//!   --heights NAME   which set of heights in the table to use (default 0.1.1)
//!   --table FILE     another table
//!   --samples        the files given are samples, so the mark for a line-up counts. A file named *.samples.tsx always is
//!   --drawn FILE     check drawn pages that were read by drawn/draw.mjs, instead of code
//!   --plugins PATH   a plug-in's manifest, its folder, or a folder of plug-ins (default packages/, where a plug-in is a
//!                    folder with a manifest.json). May be given more than once
//!   --no-plugins     read no plug-in's manifest
mod doors;
mod drawn;
mod plugins;
mod promises;
mod read;
mod rules;
mod table;
mod tree;

use doors::{Known, Let};
use oxc_allocator::Allocator;
use plugins::{Installed, Plugin};
use read::{File, Reader, parse, tidy};
use rules::{Check, RULES, Report};
use std::collections::{BTreeMap, BTreeSet, HashSet};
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
    drawn: Option<PathBuf>,
    heights: String,
    table: PathBuf,
    blocks: PathBuf,
    plugins: Vec<PathBuf>,
    no_plugins: bool,
    paths: Vec<PathBuf>,
}

fn options() -> Options {
    let here = Path::new(env!("CARGO_MANIFEST_DIR"));
    let mut o = Options {
        bench: false,
        tree: false,
        json: false,
        closed: false,
        samples: false,
        drawn: None,
        heights: "0.1.1".into(),
        table: here.join("table.json"),
        blocks: here.join("../../packages/ui/src/blocks"),
        plugins: vec![],
        no_plugins: false,
        paths: vec![],
    };
    let mut args = std::env::args().skip(1);
    while let Some(a) = args.next() {
        let mut value = || args.next().unwrap_or_else(|| stop(&format!("{a} needs a value")));
        match a.as_str() {
            "--bench" => o.bench = true,
            "--tree" => o.tree = true,
            "--json" => o.json = true,
            "--closed" => o.closed = true,
            "--samples" => o.samples = true,
            "--drawn" => o.drawn = Some(value().into()),
            "--heights" => o.heights = value(),
            "--table" => o.table = value().into(),
            "--blocks" => o.blocks = value().into(),
            "--plugins" => o.plugins.push(value().into()),
            "--no-plugins" => o.no_plugins = true,
            _ if a.starts_with("--") => stop(&format!("unknown option {a}")),
            _ => o.paths.push(a.into()),
        }
    }
    if o.plugins.is_empty() {
        o.plugins.push(here.join("../../packages"));
    }
    if o.no_plugins {
        o.plugins.clear();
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
    doors: Vec<Let>,
    known: Vec<Let>,
    /// Parse, build, check.
    times: [Duration; 3],
    reader: Reader<'a>,
}

/// Reads the files' texts as trees and checks them. The time of each step comes back with the result.
fn check<'a>(allocator: &'a Allocator, texts: &[(PathBuf, String)], table: &'a Table, known: &[Known], o: &Options) -> Checked<'a> {
    let start = Instant::now();
    // The files must outlive the reader, and the trial ends when it has printed: they are never freed.
    let files: &'a [File<'a>] = Vec::leak(texts.iter().map(|(path, text)| parse(allocator, path.clone(), text)).collect());
    let parsed = start.elapsed();
    let mut reader = Reader::new(files, table);
    reader.open_local = !o.closed;
    let trees = reader.screens(0..files.len());
    let built = start.elapsed();
    let mut reports: Vec<Report> = trees.iter().flat_map(|tree| Check { tree, table, heights: &o.heights, samples: is_sample(files, tree, o) }.all()).collect();
    // A component drawn on several screens is reported once.
    reports.sort_by(|a, b| (a.at, a.rule, &a.source, !a.sure, &a.message).cmp(&(b.at, b.rule, &b.source, !b.sure, &b.message)));
    reports.dedup_by(|a, b| a.at == b.at && a.rule == b.rule && a.source == b.source && (a.rule != "component-composition" || a.message == b.message));
    let doors = doors::doors(files, &mut reports);
    let known = doors::known(files, &mut reports, known);
    let checked = start.elapsed();
    Checked { files, trees, reports, doors, known, times: [parsed, built - parsed, checked - built], reader }
}

/// Runs a plug-in's planted faults through the verifier, with nothing but the table and the manifests to go by.
/// Each fault must be reported on its line, certain or not as marked, and nothing else may be reported.
fn prove(plugin: &Plugin, table: &Table, o: &Options) -> Result<usize, String> {
    let Some(file) = plugin.proof() else { return Err("it ships no planted faults".into()) };
    let text = std::fs::read_to_string(&file).map_err(|e| format!("{}: {e}", file.display()))?;
    let marked = plugins::marks(&text);
    if !marked.iter().any(|(_, _, sure)| *sure) {
        return Err(format!("{} marks no fault", file.display()));
    }
    let allocator = Allocator::default();
    let texts = vec![(file.clone(), text.clone())];
    let Checked { files, reports, .. } = check(&allocator, &texts, table, &[], o);
    let line = |at: At| files[at.file].text[..at.offset as usize].matches('\n').count() + 1;
    let said: BTreeSet<(usize, String, bool)> = reports.iter().map(|r| (line(r.at), r.rule.to_string(), r.sure)).collect();
    if said == marked {
        return Ok(marked.len());
    }
    let list =
        |set: Vec<&(usize, String, bool)>| set.iter().map(|(l, rule, sure)| format!("line {l} {rule}{}", if *sure { "" } else { " (may be)" })).collect::<Vec<_>>().join(", ");
    let (missed, extra): (Vec<_>, Vec<_>) = (marked.difference(&said).collect(), said.difference(&marked).collect());
    let mut what = vec![];
    if !missed.is_empty() {
        what.push(format!("not reported: {}", list(missed)));
    }
    if !extra.is_empty() {
        what.push(format!("reported and not marked: {}", list(extra)));
    }
    Err(format!("its planted faults do not hold in {}: {}", file.display(), what.join("; ")))
}

/// What the verifier can say about each plug-in: how much of it was opened, on which versions, and whether it is proven.
/// The second value counts what must fail the run: a proof that does not hold.
fn plugin_lines(plugins: &[Plugin], table: &Table, o: &Options) -> (Vec<String>, usize) {
    let (mut out, mut failed) = (vec![], 0);
    for plugin in plugins {
        let m = &plugin.manifest;
        let fragile = m.landmarks.iter().filter(|l| l.fragile()).count();
        let s = |n: usize| if n == 1 { "" } else { "s" };
        out.push(format!(
            "{}: outside opened, {} component{}; {} landmark{} listed{}, measured on the drawn page from 0.3.0",
            m.plugin,
            m.components.len(),
            s(m.components.len()),
            m.landmarks.len(),
            s(m.landmarks.len()),
            if fragile > 0 { format!(", {fragile} of them fragile") } else { String::new() }
        ));
        match prove(plugin, table, o) {
            Ok(n) => out.push(format!("    proven: {n} planted fault{} reported, and nothing else", s(n))),
            Err(why) if plugin.proof().is_none() => out.push(format!("    UNPROVEN: {why}. Its manifest is a claim nobody tested")),
            Err(why) => {
                failed += 1;
                out.push(format!("    THE PROOF FAILS: {why}"));
            }
        }
        for (package, proven, found) in plugin.versions() {
            out.push(match found {
                Installed::Proven(v) => format!("    {package} {v}: among the versions it was proven with ({} up to {})", proven.from, proven.below),
                Installed::NotProven(v) => {
                    format!("    {package} {v} IS NOT A PROVEN VERSION: proven from {} up to {}. It is still checked; landmarks may be missing", proven.from, proven.below)
                }
                Installed::Missing => format!("    {package} is not installed here, so its version was not compared (proven from {} up to {})", proven.from, proven.below),
            });
        }
    }
    (out, failed)
}

fn is_sample(files: &[File], tree: &Tree, o: &Options) -> bool {
    o.samples || files[tree.nodes[0].at.file].path.to_string_lossy().ends_with(".samples.tsx")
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
    let mut table: Table = serde_json::from_str(&text).unwrap_or_else(|e| stop(&format!("{}: {e}", o.table.display())));
    // Each block's composition lies beside its recipe: <blocks>/<name>/<name>.composition.json.
    for dir in std::fs::read_dir(&o.blocks).into_iter().flatten().flatten().filter(|d| d.path().is_dir()) {
        let name = dir.file_name().to_string_lossy().to_string();
        let file = dir.path().join(format!("{name}.composition.json"));
        if let Ok(text) = std::fs::read_to_string(&file) {
            table.blocks.insert(name, serde_json::from_str(&text).unwrap_or_else(|e| stop(&format!("{}: {e}", file.display()))));
        }
    }
    // Each plug-in's manifest opens its outside to the same rules.
    let plugins = plugins::find(&o.plugins).unwrap_or_else(|e| stop(&e));
    plugins::open(&mut table, &plugins).unwrap_or_else(|e| stop(&e));
    if let Some(mistake) = table.mistake() {
        stop(&format!("the table: {mistake}"));
    }
    for (name, block) in &table.blocks {
        if let Some(mistake) = block.mistake(name, &table.components) {
            stop(&format!("{name}.composition.json: {mistake}"));
        }
    }
    if !table.heights.contains_key(&o.heights) {
        stop(&format!("the table has no heights named {}", o.heights));
    }
    if let Some(file) = &o.drawn {
        return drawn_pages(file, &table, &o);
    }
    let root = tidy(&Path::new(env!("CARGO_MANIFEST_DIR")).join("../.."));
    let known: Vec<Known> = serde_json::from_str(include_str!("../known.json")).unwrap_or_else(|e| stop(&format!("known.json: {e}")));
    let sets: Vec<(String, Vec<PathBuf>)> = if o.paths.is_empty() {
        let mut samples = vec![];
        sources(&root.join("packages/ui/src/components"), &mut samples);
        samples.retain(|p| p.to_string_lossy().ends_with(".samples.tsx"));
        // The blocks' examples are held to their own recipes.
        let mut examples = vec![];
        sources(&root.join("packages/ui/src/blocks"), &mut examples);
        samples.extend(examples.into_iter().filter(|p| p.to_string_lossy().ends_with(".example.tsx")));
        let mut app = vec![];
        sources(&root.join("apps/catalogue/src"), &mut app);
        vec![("8GN1's samples".into(), samples), ("The catalogue app".into(), app)]
    } else {
        let mut found = vec![];
        o.paths.iter().for_each(|p| sources(&tidy(&std::path::absolute(p).unwrap_or_else(|e| stop(&e.to_string()))), &mut found));
        vec![("The files given".into(), found)]
    };

    let (mut certain, mut maybe, mut let_through, mut waiting, mut unread) = (0, 0, 0, 0, 0);
    for (name, paths) in sets {
        if paths.is_empty() {
            stop(&format!("{name}: there is no .ts or .tsx file, so nothing was checked"));
        }
        let start = Instant::now();
        let texts: Vec<(PathBuf, String)> =
            paths.into_iter().map(|p| std::fs::read_to_string(&p).map(|t| (p.clone(), t)).unwrap_or_else(|e| stop(&format!("{}: {e}", p.display())))).collect();
        let read = start.elapsed();
        let allocator = Allocator::default();
        let Checked { files, trees, reports, doors, known: faults, times, reader } = check(&allocator, &texts, &table, &known, &o);
        let reached: HashSet<At> = trees.iter().flat_map(|t| &t.nodes).filter(|n| matches!(n.kind, Kind::Element { ours: true, .. })).map(|n| n.at).collect();
        let asked = trees
            .iter()
            .map(|tree| Check { tree, table: &table, heights: &o.heights, samples: is_sample(files, tree, &o) }.asked())
            .fold([0; RULES], |a, b| std::array::from_fn(|i| a[i] + b[i]));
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
                serde_json::json!({ "set": name, "screens": trees.len(), "asked": asked, "written": written.len(), "missed": missed.iter().map(|(at, name)| format!("{name} {}", place(files, *at, &root))).collect::<Vec<_>>(), "reports": list, "plugins": plugin_lines(&plugins, &table, &o).0, "doors": doors.iter().chain(&faults).map(|d| serde_json::json!({ "rule": d.report.rule, "place": place(files, d.report.at, &root), "why": d.why })).collect::<Vec<_>>() })
            );
            continue;
        }
        let nodes = trees.iter().flat_map(|t| &t.nodes);
        let elements = nodes.clone().filter(|n| matches!(n.kind, Kind::Element { .. })).count();
        let ours = nodes.clone().filter(|n| matches!(n.kind, Kind::Element { ours: true, .. })).count();
        println!(
            "\n== {name}\n{} files, {} lines, {} screens, {} uses of the library",
            files.len(),
            texts.iter().map(|(_, t)| t.lines().count()).sum::<usize>(),
            trees.len(),
            written.len()
        );
        if !missed.is_empty() {
            println!("The reader did not reach {} of these uses, so nothing was checked there:", missed.len());
            missed.iter().for_each(|(at, name)| println!("    <{name}> {}", place(files, *at, &root)));
        }
        let strangers: BTreeSet<&str> = nodes
            .clone()
            .filter_map(|n| if let Kind::Element { tag, ours: true, .. } = &n.kind { Some(tag.as_str()) } else { None })
            .filter(|t| !table.components.contains_key(*t))
            .collect();
        if !strangers.is_empty() {
            println!("The verifier knows nothing about these, so add them to research/verifier/table.json: {}", strangers.into_iter().collect::<Vec<_>>().join(", "));
        }
        if o.bench {
            println!("{elements} elements on all screens, {ours} from the library");
            println!(
                "to judge: {} lines with two controls or more, {} views with a main action, {} controls and fields that need a name, {} rows of values, {} actions in a card, {} card titles on a page, {} editors, {} charts on a page, {} lists to choose from, {} dialogs with an action, {} choices with a label, {} values in a row, {} avatars, {} bars",
                asked[0], asked[1], asked[2], asked[3], asked[4], asked[5], asked[6], asked[7], asked[8], asked[9], asked[10], asked[11], asked[12], asked[13]
            );
        }
        let mut holes: BTreeMap<&str, usize> = BTreeMap::new();
        nodes.clone().for_each(|n| {
            if let Kind::Hole(why, _) = n.kind {
                *holes.entry(why).or_default() += 1
            }
        });
        if o.bench && !holes.is_empty() {
            println!("not seen: {}", holes.iter().map(|(why, n)| format!("{n} × {why}")).collect::<Vec<_>>().join("; "));
        }
        let errors: usize = files.iter().map(|f| f.errors).sum();
        if errors > 0 {
            println!("{errors} syntax errors: these files were not read to the end");
            unread += errors;
        }
        if o.bench {
            println!("read from disk {}, parse {}, build the trees {}, check the rules {}", ms(read), ms(times[0]), ms(times[1]), ms(times[2]));
        }
        for r in &reports {
            println!("\n{}  {}{}\n    {} ({})", place(files, r.at, &root), r.rule, if r.sure { "" } else { " (may be)" }, r.message, r.source);
        }
        for (list, what) in [(&faults, "known fault"), (&doors, "door")] {
            list.iter().for_each(|d| println!("\n{}  {} ({what}: {})", place(files, d.report.at, &root), d.report.rule, d.why));
        }
        certain += reports.iter().filter(|r| r.sure).count();
        maybe += reports.iter().filter(|r| !r.sure).count();
        let_through += doors.len();
        waiting += faults.len();
        if o.bench {
            let mut runs: Vec<[Duration; 3]> = (0..200).map(|_| check(&Allocator::default(), &texts, &table, &known, &o).times).collect();
            for (i, step) in ["parse", "build the trees", "check the rules"].iter().enumerate() {
                runs.sort_by_key(|r| r[i]);
                println!("{step}: middle of 200 runs {}, best {}", ms(runs[100][i]), ms(runs[0][i]));
            }
            runs.sort_by_key(|r| r.iter().sum::<Duration>());
            println!("all steps: middle {}, best {}", ms(runs[100].iter().sum()), ms(runs[0].iter().sum()));
        }
    }
    if o.json || o.tree {
        return;
    }
    let (lines, broken) = plugin_lines(&plugins, &table, &o);
    if !lines.is_empty() {
        println!("\n== Plug-ins");
        lines.iter().for_each(|l| println!("{l}"));
    }
    println!("\n{certain} certain, {maybe} may be, {let_through} behind a door, {waiting} known.");
    if certain + unread + broken > 0 {
        println!("Failed. What to do about a report: docs/conventions/verify.md");
        exit(1);
    }
}

/// The same rules on pages read by the second reader, and the three checks that need a drawn page.
fn drawn_pages(file: &Path, table: &Table, o: &Options) {
    let text = std::fs::read_to_string(file).unwrap_or_else(|e| stop(&format!("{}: {e}", file.display())));
    let screens: Vec<drawn::Screen> = serde_json::from_str(&text).unwrap_or_else(|e| stop(&format!("{}: {e}", file.display())));
    let start = Instant::now();
    let (mut lines, mut asked, mut new) = (vec![], [0; RULES], [0; 3]);
    let mut count = 0;
    for screen in &screens {
        let trees: Vec<Tree> = screen.states.iter().enumerate().map(|(i, s)| drawn::tree(screen, s, i, table)).collect();
        let checks: Vec<Check> = trees.iter().map(|tree| Check { tree, table, heights: &o.heights, samples: screen.sample }).collect();
        if o.tree {
            for (tree, state) in trees.iter().zip(&screen.states) {
                println!("{} {} {}", screen.name, state.name, state.camera);
                print(tree, 0, 1);
            }
            continue;
        }
        let find = |name: &str, camera: &str| screen.states.iter().position(|s| s.name == name && s.camera == camera).map(|i| &checks[i]);
        // The same element with the same fault in another state of the page is said once.
        let mut said: HashSet<(u32, String, &str, &str)> = HashSet::new();
        for (check, state) in checks.iter().zip(&screen.states) {
            for found in promises::frame(state, &table.line_up, screen.sample) {
                let node = found.node.map(|i| &state.nodes[i]);
                let rule = promises::NAMES[found.promise - 1];
                let source = format!("0.2.0-drawn-verifier.md, promise {}", found.promise);
                if said.insert((node.map_or(0, |n| n.key), source.clone(), &state.camera, rule)) {
                    lines.push(serde_json::json!({ "screen": screen.name, "state": state.name, "camera": state.camera, "rule": rule, "source": source, "sure": found.sure, "message": found.message, "place": node.map_or("the page", |n| &n.path) }));
                }
            }
            count += check.tree.nodes.len();
            // The first rule guesses heights from a table. Here they are known.
            // A drawn page does not carry the options a composition asks about (`icon`, `current`), so that rule is not asked here.
            let mut all: Vec<Report> = check.all().into_iter().filter(|r| r.rule != "same-height" && r.rule != "component-composition").collect();
            let first = state.name == screen.states[0].name || state.name == "start";
            if first && state.camera == "desk" {
                check.asked().iter().zip(&mut asked).for_each(|(a, sum)| *sum += a);
            }
            let mut add = |found: (Vec<Report>, usize), at: usize| {
                all.extend(found.0);
                new[at] += found.1;
            };
            add(check.same_height_as_drawn(), 0);
            if state.camera == "phone"
                && let Some(desk) = find(&state.name, "desk")
            {
                add(check.table_on_a_phone(desk), 1);
            }
            if state.name == "loading"
                && let Some(later) = find("start", &state.camera)
            {
                add(check.placeholder_fits(later), 2);
            }
            for r in all {
                let node = check.tree.nodes[r.node].drawn.as_ref();
                if said.insert((node.map_or(0, |d| d.key), r.source.clone(), &state.camera, r.rule)) {
                    lines.push(serde_json::json!({ "screen": screen.name, "state": state.name, "camera": state.camera, "rule": r.rule, "source": r.source, "sure": r.sure, "message": r.message, "place": node.map_or("the page", |d| &d.path) }));
                }
            }
        }
        for found in promises::screen(screen, table) {
            let state = &screen.states[found.state];
            let rule = promises::NAMES[found.promise - 1];
            let source = format!("0.2.0-drawn-verifier.md, promise {}", found.promise);
            if said.insert((found.key, source.clone(), &state.camera, rule)) {
                lines.push(serde_json::json!({ "screen": screen.name, "state": state.name, "camera": state.camera, "rule": rule, "source": source, "sure": false, "message": found.message, "place": found.path }));
            }
        }
    }
    let took = start.elapsed();
    if o.tree {
        return;
    }
    if o.json {
        println!("{}", serde_json::json!({ "screens": screens.len(), "asked": asked, "drawn": new, "nodes": count, "ms": took.as_secs_f64() * 1000.0, "reports": lines }));
        return;
    }
    for r in &lines {
        let word = |k: &str| r[k].as_str().unwrap_or_default().to_string();
        println!(
            "\n{} ({}, {})  {}{}\n    {}\n    {} ({})",
            word("screen"),
            word("state"),
            word("camera"),
            word("rule"),
            if r["sure"] == true { "" } else { " (may be)" },
            word("place"),
            word("message"),
            word("source")
        );
    }
    println!("\n{} reports on {} screens, {count} nodes. The rules took {:.2} ms.", lines.len(), screens.len(), took.as_secs_f64() * 1000.0);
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
