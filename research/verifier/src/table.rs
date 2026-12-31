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
    /// The attribute that names a block: a piece of a screen built from a recipe.
    #[serde(default)]
    pub block: String,
    /// What each block is composed of, by its name. Read from the blocks' own files, not from the table.
    #[serde(skip)]
    pub blocks: HashMap<String, Composition>,
    /// Attributes that name a control.
    pub names: Vec<String>,
    /// The words of an action that only closes.
    pub cancel_words: Vec<String>,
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
    /// Where it opens: "beside" what opened it, or "over" the page. Asked of a drawn page (promise 9).
    pub opens: Option<String>,
    /// Another element may stand beside it in place of what opened it.
    pub anchor: bool,
    /// What it draws shows by pointing or by the focus, such as a tooltip.
    pub by_pointing: bool,
    /// It is a message: it comes and goes on its own, and Escape is not asked to take it away.
    pub passing: bool,
    /// What it leaves out at one width on purpose, in every app (promise 13).
    pub left_out: Vec<LeftOut>,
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
    /// It offers a list of choices, drawn as this element.
    pub choices: Option<Choices>,
    /// Its actions are in order, the main one last.
    pub main_last: bool,
    /// It has a part inside it where the main action goes last.
    pub has_main_last: bool,
    /// What is in it closes the view it is in.
    pub closes: bool,
    /// The most words its label may have.
    pub label_words: Option<usize>,
    /// Stands beside a label and is not part of it, such as a count: its words are not counted with the label's.
    #[serde(default)]
    pub beside_label: bool,
    /// Holds people's names, such as the account at the foot of a navigation. A label too long here may be a name
    /// somebody has, so it is a "may be".
    #[serde(default)]
    pub holds_names: bool,
    /// Its caption is not tied to the value inside it, so the value's own name must say both.
    pub names_value: bool,
    /// The caption, and what follows from it, holds only when this option has this value. Otherwise it always holds.
    pub caption_when: Option<OptionFact>,
    /// It shows a value and is pressed or edited in place.
    pub value: bool,
    /// It is such a value, and fills its line, only when this option has this value.
    pub value_when: Option<OptionFact>,
    /// The option that names it for a screen reader, when that is not `aria-label`.
    pub named_by: String,
    /// It says its own value to a screen reader, beside its name.
    pub says_value: bool,
    /// It stands for one person or thing that also has a name.
    pub picture: Option<Picture>,
    /// The options whose elements it draws beside what is inside it, such as an icon before its words.
    pub draws_beside: Vec<String>,
    /// The options whose elements it hides from a screen reader itself, as most parts do with an icon.
    pub hides: Vec<String>,
    /// It is one row of several, about one thing.
    pub row: bool,
    /// It shows an amount as a bar.
    pub bar: Option<Bar>,
    /// Everything drawn inside it is its own work. A caller hands it values, never elements.
    pub whole: bool,
    /// It is a table, and these are its cells.
    pub table: bool,
    pub cell: bool,
    /// It stands where something else will come.
    pub placeholder: bool,
    /// How it lays out what is inside it: "row" or "column".
    pub layout: Option<String>,
    /// The parts that stand inside it: which, how many, in what order. The same form as a block's composition.
    pub composition: Vec<Part>,
    /// There is one of it on a screen.
    pub alone: bool,
    /// Options it must be given, each perhaps only in some place.
    pub wants: Vec<Want>,
    /// No heading of this level stands inside it.
    pub no_heading: Option<u8>,
    /// Only these components stand directly inside it; anything else may not be treated as they are.
    pub holds_only: Vec<String>,
    /// What becomes of anything else that stands there, said to the person.
    pub holds_note: String,
    /// One more thing that may stand directly inside it and is its own there: this component, when it holds what its
    /// `inside` names, such as a menu opened by an icon-only button. What is in it is not counted with the rest.
    pub holds_also: Option<Part>,
    /// Where a rule about it is written, when that is not where the rule was first written: rule name to "file, rule n".
    pub sources: HashMap<String, String>,
}

/// A part of a component that one width does not show, on purpose. Which part is said by `inside`, `named_by`, or both.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct LeftOut {
    /// The camera that lacks it: "phone" or "desk".
    pub on: String,
    /// It stands in an element with this tag, inside the component: "li".
    #[serde(default)]
    pub inside: String,
    /// It stands directly in the component's own element, and its name is what this option says, which `seen_at` reads from
    /// the page: an app may have its own words for it.
    #[serde(default)]
    pub named_by: String,
    /// Why the component does it. A fact without one is refused.
    pub because: String,
}

impl Table {
    /// What is wrong with a fact that would silence a promise: without its reason nobody can weigh it, and without a part it
    /// would silence the whole component.
    pub fn mistake(&self) -> Option<String> {
        self.components.iter().find_map(|(name, facts)| {
            facts.left_out.iter().find_map(|l| {
                let wrong = if l.because.trim().is_empty() {
                    "has no reason"
                } else if !matches!(l.on.as_str(), "phone" | "desk") {
                    "is on neither \"phone\" nor \"desk\""
                } else if l.inside.is_empty() && l.named_by.is_empty() {
                    "names no part: give `inside` or `named_by`"
                } else {
                    return None;
                };
                Some(format!("what \"{name}\" leaves out {wrong}"))
            })
        })
    }
}

/// An option a component must be given.
#[derive(Deserialize, Default)]
#[serde(default)]
pub struct Want {
    pub option: String,
    /// Only when it stands inside this component, with this option at this value.
    pub inside: Option<Inside>,
    /// Not when it stands inside one of these.
    pub not_inside: Vec<String>,
    /// What goes wrong without it, said to the person.
    pub because: String,
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct Inside {
    pub part: String,
    pub option: String,
    pub default: String,
    pub value: String,
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct OptionFact {
    pub option: String,
    pub default: String,
    pub value: String,
    /// The values that surely mean an action. With another one it may be something smaller.
    pub strong: Vec<String>,
    /// The value for an action that should stand back.
    pub quiet: String,
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct Choices {
    pub element: String,
    pub most: usize,
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct Picture {
    /// The option with the letters shown in its place.
    pub letters: String,
    /// The option with the picture's text, which is only read when there is a picture.
    pub text: String,
    /// The option with the address of the picture.
    pub source: String,
}

#[derive(Deserialize, Default)]
#[serde(default)]
pub struct Bar {
    /// The option that names it.
    pub name: String,
    /// It has a name when none is given.
    pub has_default: bool,
    /// The name is only read together with a `role`.
    pub needs_role: bool,
    /// A number beside it will do instead of a name.
    pub number_beside: bool,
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

/// What a block is composed of: the data file beside its recipe.
#[derive(Deserialize, Default)]
#[serde(default, deny_unknown_fields)]
pub struct Composition {
    pub block: String,
    pub root: Root,
    pub parts: Vec<Part>,
}

impl Composition {
    /// What is wrong with the file itself. A name that is not there or a misspelt count would leave its rule unasked, and
    /// nobody would hear of it.
    pub fn mistake(&self, name: &str, known: &HashMap<String, Facts>) -> Option<String> {
        fn walk(parts: &[Part], known: &HashMap<String, Facts>) -> Option<String> {
            let count = |c: &str| {
                matches!(c, "" | "one" | "optional" | "one or more")
                    || c.split_once(" to ").is_some_and(|(a, b)| matches!((a.parse::<usize>(), b.parse::<usize>()), (Ok(a), Ok(b)) if a <= b))
            };
            parts.iter().find_map(|p| {
                let named = std::iter::once(&p.part).chain(p.most.iter().flat_map(|m| &m.of)).chain(p.never.iter().map(|n| match n {
                    Never::Tag(tag) => tag,
                    Never::Part(part) => &part.part,
                }));
                if let Some(stranger) = named.into_iter().find(|n| !known.contains_key(*n)) {
                    return Some(format!("in \"{}\", there is no component named \"{stranger}\"", p.part));
                }
                if !count(&p.count) {
                    return Some(format!("the count of \"{}\" is \"{}\". It is \"one\", \"optional\", \"one or more\" or \"2 to 5\"", p.part, p.count));
                }
                if let Some(after) = p.after.as_ref().filter(|a| !parts.iter().any(|p| p.part == **a)) {
                    return Some(format!("\"{}\" comes after \"{after}\", which is no part beside it", p.part));
                }
                walk(&p.inside, known)
            })
        }
        if self.block != name {
            return Some(format!("it is in the folder \"{name}\" and calls itself \"{}\"", self.block));
        }
        if !self.root.holds.is_empty() && !(known.contains_key(&self.root.holds) && known.contains_key(&self.root.on)) {
            return Some("`root.holds` and `root.on` must both name a component".into());
        }
        walk(&self.parts, known)
    }
}

/// Where a block's name stands.
#[derive(Deserialize, Default)]
#[serde(default, deny_unknown_fields)]
pub struct Root {
    /// The component the name stands on. Held to only when `holds` is given.
    pub on: String,
    /// Where else it may stand. For a person: the recipe prints it.
    #[serde(rename = "or")]
    pub _or: String,
    /// The name stands on a part inside the block, and the block is this component around it. For a block whose outer
    /// component draws no element of its own, such as a menu: the name stands on the button that opens it.
    pub holds: String,
}

/// What is never inside a part: a component, or a component with these option values.
#[derive(Deserialize)]
#[serde(untagged)]
pub enum Never {
    Tag(String),
    Part(Box<Part>),
}

/// When a part that may be left out is asked for after all, and why.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Asked {
    /// The option values of the whole that ask for it: `{"size": "lg"}`.
    pub when: HashMap<String, String>,
    /// What goes wrong without it. The report's second sentence.
    pub because: String,
    /// What to do. The report's last sentence.
    pub then: String,
    /// It never stands in one of these components of ours. So a value there that only the running app knows, such as
    /// `{record.title}` in a title, does not hide it. HTML elements for text need no naming: the verifier knows them.
    #[serde(default)]
    pub never_in: Vec<String>,
}

/// A count across several kinds of part: at most so many of these, together.
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Most {
    pub count: usize,
    pub of: Vec<String>,
    /// What a report calls them: "entries".
    #[serde(default)]
    pub called: String,
}

#[derive(Deserialize, Default)]
#[serde(default, deny_unknown_fields)]
pub struct Part {
    /// What it is for. For a person: the recipe prints it.
    #[serde(rename = "role")]
    pub _role: String,
    /// The component.
    pub part: String,
    /// "one", "optional", "one or more", or "2 to 6".
    pub count: String,
    /// Only those with these option values count, such as a button that is the main one.
    pub with: HashMap<String, String>,
    /// It is asked for when the whole has certain option values: a large dialog and its body. A "may be" when it is not there.
    pub asked: Option<Asked>,
    /// It comes after this other part of the same level.
    pub after: Option<String>,
    /// These are never inside it.
    pub never: Vec<Never>,
    /// At most so many of these kinds inside it, counted together.
    pub most: Option<Most>,
    pub inside: Vec<Part>,
    /// What a report calls it, when its options do not say it well: "the main <Button>".
    pub called: String,
    /// It is the last of its kind.
    pub last: bool,
    /// It is not given these options.
    pub without: Vec<String>,
}
