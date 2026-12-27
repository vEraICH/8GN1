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
    /// Functions of the library that put class names together.
    pub joins_classes: Vec<String>,
    /// The attribute that marks a line-up in a sample: things set side by side to compare them, not a screen.
    pub line_up: String,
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
    /// The level of the heading it draws.
    pub heading: Option<u8>,
    /// A heading of this level must come before it on the page.
    pub after_heading: Option<u8>,
    /// It is a block with a place of its own for its actions.
    pub has_actions_place: bool,
    /// It is that place.
    pub actions_place: bool,
    /// It only divides the block it is in: what is inside still belongs to the block.
    pub part: bool,
    /// What opens from it is a list of choices, so a button in it is a control and not an action.
    pub opens_choices: bool,
    /// The colours a cell's text must be given: the main value's, then the others'.
    pub cell_text: Vec<String>,
    /// It is named by `aria-label`, and a visible label must also point at its `id`.
    pub visible_label: bool,
    /// The option whose words it shows beside what is inside it.
    pub caption: String,
    /// The figures it draws as a picture.
    pub figures: Vec<Figures>,
    /// How it lays out what is inside it: "row" or "column".
    pub layout: Option<String>,
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct OptionFact {
    pub option: String,
    pub default: String,
    pub value: String,
    /// The values that surely mean an action. With another one it may be something smaller.
    pub strong: Vec<String>,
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

#[derive(Deserialize)]
pub struct Figures {
    /// The option that holds the list.
    pub list: String,
    /// The number in each of its items.
    pub field: String,
}

impl Figures {
    /// The reader hands the numbers over under this name.
    pub fn name(&self) -> String {
        format!("{}[].{}", self.list, self.field)
    }
}
