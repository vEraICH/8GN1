//! What the verifier is told about a component library. Everything that names a component is in this table.
use serde::Deserialize;
use std::collections::HashMap;

#[derive(Deserialize)]
pub struct Table {
    /// Imports from these packages are the library's components.
    pub packages: Vec<String>,
    /// So are relative imports that lead into these folders (for code inside the library's own repository).
    pub source_folders: Vec<String>,
    /// Named sets of heights in pixels: set, component, value of its size option ("" when it has none).
    pub heights: HashMap<String, HashMap<String, HashMap<String, f64>>>,
    /// Attributes that name a control.
    pub names: Vec<String>,
    /// Facts about plain HTML elements.
    pub elements: HashMap<String, Facts>,
    pub components: HashMap<String, Facts>,
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct Facts {
    /// The instruction file.
    pub file: String,
    /// It is a control with a height; which option sets it.
    pub height: Option<OptionFact>,
    /// It takes the whole width it is given, so in plain text flow it stands on a line of its own.
    pub fills_line: bool,
    /// The option value that makes it a view's main action.
    pub main_action: Option<OptionFact>,
    /// It is a view of its own, open over the page.
    pub view: bool,
    /// It draws no box of its own: what is inside it stands where it stands.
    pub draws_nothing: bool,
    /// Beside others of its kind, only one is on screen at a time.
    pub one_at_a_time: bool,
    pub needs_name: bool,
    pub label: Option<LabelFact>,
    /// How it lays out what is inside it: "row" or "column".
    pub layout: Option<String>,
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct OptionFact {
    pub option: String,
    pub default: String,
    pub value: String,
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct LabelFact {
    /// The option holding the id of the control it names.
    #[serde(rename = "for")]
    pub target: String,
    /// The option holding the words. Empty when the words are its children.
    pub text: String,
    /// It also names a control placed inside it.
    pub wraps: bool,
}
