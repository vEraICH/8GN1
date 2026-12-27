//! A plug-in opens itself to the verifier (docs/decisions/0009-a-plug-in-opens-itself.md). Its author ships a manifest:
//! the plug-in's outside, the landmarks inside it, the versions it was proven with, and where its planted faults are.
//! Nothing here knows a plug-in or a third party by name.
use crate::table::{Facts, Table};
use serde::Deserialize;
use std::collections::{BTreeSet, HashMap};
use std::path::{Path, PathBuf};

/// The format this verifier reads.
pub const FORMAT: u32 = 1;

/// What a landmark can be. Rules are written against these, never against a library.
pub const ROLES: [&str; 6] = ["mark", "axis-label", "value-label", "legend-entry", "title", "data-table"];

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Manifest {
    pub format: u32,
    /// The plug-in's package. Imports from it are components the verifier knows.
    pub plugin: String,
    /// The versions its landmarks and planted faults were tested on, by package: from this one, up to but not that one.
    #[serde(default)]
    pub proven: HashMap<String, Proven>,
    /// Its outside: facts about its components, as the table has them for native ones.
    #[serde(default)]
    pub components: HashMap<String, Facts>,
    #[serde(default)]
    pub landmarks: Vec<Landmark>,
    /// The file of planted faults, beside the manifest. Without one the plug-in is unproven.
    pub proof: Option<String>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Proven {
    pub from: String,
    pub below: String,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Landmark {
    /// The attribute the plug-in's own code writes on the element.
    pub name: Option<String>,
    /// Or the third party's own address for it, where the plug-in cannot write a name. Such a landmark is fragile.
    pub address: Option<String>,
    pub role: String,
}

impl Landmark {
    pub fn fragile(&self) -> bool {
        self.name.is_none()
    }
}

pub struct Plugin {
    pub manifest: Manifest,
    pub file: PathBuf,
}

/// What a version check found for one package.
pub enum Installed {
    Proven(String),
    NotProven(String),
    Missing,
}

fn number(version: &str) -> Option<[u64; 3]> {
    let mut parts = version.split(['-', '+']).next()?.split('.').map(|p| p.parse::<u64>().ok());
    Some([parts.next()??, parts.next().unwrap_or(Some(0))?, parts.next().unwrap_or(Some(0))?])
}

impl Plugin {
    /// Reads a manifest. What is wrong with it is said, never guessed around.
    pub fn read(file: &Path) -> Result<Plugin, String> {
        let text = std::fs::read_to_string(file).map_err(|e| format!("{}: {e}", file.display()))?;
        let manifest: Manifest = serde_json::from_str(&text).map_err(|e| format!("{}: {e}", file.display()))?;
        let wrong = |what: String| Err(format!("{}: {what}", file.display()));
        if manifest.format != FORMAT {
            return wrong(format!("it is written in format {}, and this verifier reads format {FORMAT}", manifest.format));
        }
        for l in &manifest.landmarks {
            if !ROLES.contains(&l.role.as_str()) {
                return wrong(format!("a landmark has the role \"{}\". The roles are: {}", l.role, ROLES.join(", ")));
            }
            if l.name.is_some() == l.address.is_some() {
                return wrong("a landmark has either a name the plug-in writes, or the third party's address, not both and not neither".into());
            }
        }
        for (package, p) in &manifest.proven {
            match (number(&p.from), number(&p.below)) {
                (Some(from), Some(below)) if from < below => {}
                _ => return wrong(format!("the proven versions of {package} must be two versions, the first below the second")),
            }
        }
        Ok(Plugin { manifest, file: file.to_path_buf() })
    }

    pub fn dir(&self) -> &Path {
        self.file.parent().unwrap_or(Path::new("."))
    }

    pub fn proof(&self) -> Option<PathBuf> {
        self.manifest.proof.as_ref().map(|p| self.dir().join(p))
    }

    /// The version of a package as it is installed for this plug-in: the nearest `node_modules` going up from the manifest.
    fn installed(&self, package: &str) -> Option<String> {
        #[derive(Deserialize)]
        struct Package {
            version: String,
        }
        self.dir().ancestors().find_map(|dir| {
            let text = std::fs::read_to_string(dir.join("node_modules").join(package).join("package.json")).ok()?;
            Some(serde_json::from_str::<Package>(&text).ok()?.version)
        })
    }

    /// For each package the manifest names, whether what is installed is among the versions it was proven with.
    pub fn versions(&self) -> Vec<(&str, &Proven, Installed)> {
        let mut out: Vec<_> = self
            .manifest
            .proven
            .iter()
            .map(|(package, proven)| {
                let found = match self.installed(package) {
                    None => Installed::Missing,
                    Some(v) => match (number(&v), number(&proven.from), number(&proven.below)) {
                        (Some(n), Some(from), Some(below)) if from <= n && n < below => Installed::Proven(v),
                        _ => Installed::NotProven(v),
                    },
                };
                (package.as_str(), proven, found)
            })
            .collect();
        out.sort_by_key(|(package, ..)| *package);
        out
    }
}

/// The manifests under these paths: a manifest itself, a folder that holds one, or a folder of such folders.
pub fn find(paths: &[PathBuf]) -> Result<Vec<Plugin>, String> {
    let mut files = vec![];
    for path in paths {
        if path.is_file() {
            files.push(path.clone());
        } else if path.join("manifest.json").is_file() {
            files.push(path.join("manifest.json"));
        } else if let Ok(entries) = std::fs::read_dir(path) {
            let mut inside: Vec<PathBuf> = entries.flatten().map(|e| e.path().join("manifest.json")).filter(|f| f.is_file()).collect();
            inside.sort();
            files.extend(inside);
        }
    }
    files.iter().map(|f| Plugin::read(f)).collect()
}

/// Adds each plug-in's outside to the table, so that its components are read and judged as native ones are.
pub fn open(table: &mut Table, plugins: &[Plugin]) -> Result<(), String> {
    for plugin in plugins {
        let m = &plugin.manifest;
        if table.packages.contains(&m.plugin) {
            return Err(format!("{}: the package {} is already known", plugin.file.display(), m.plugin));
        }
        table.packages.push(m.plugin.clone());
        for name in m.components.keys() {
            if table.components.contains_key(name) {
                return Err(format!("{}: a component named {name} is already known. A plug-in's names are its own.", plugin.file.display()));
            }
        }
    }
    for plugin in plugins {
        let text = std::fs::read_to_string(&plugin.file).map_err(|e| e.to_string())?;
        // Read once more to own the facts: a manifest is small.
        let again: Manifest = serde_json::from_str(&text).map_err(|e| e.to_string())?;
        table.components.extend(again.components);
    }
    Ok(())
}

/// The marks in a file of planted faults: the line, the rule, and whether the report must be certain.
/// `FAULT rule` and `MAYBE rule`, anywhere on a line after the first three, as in the verifier's own files.
pub fn marks(text: &str) -> BTreeSet<(usize, String, bool)> {
    let mut out = BTreeSet::new();
    for (i, line) in text.lines().enumerate().skip(3) {
        for (mark, sure) in [("FAULT ", true), ("MAYBE ", false)] {
            out.extend(line.split(mark).skip(1).filter_map(|m| Some((i + 1, m.split_whitespace().next()?.to_string(), sure))));
        }
    }
    out
}
