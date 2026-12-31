//! The second reader's half in the core: turns what was read from a drawn page into the same tree. The browser's half is in
//! `drawn/`. An element that carries a name the library wrote becomes that component; every other one stays plain HTML.
use crate::table::Table;
use crate::tree::{At, Drawn, Id, Kind, Prop, Tree};
use serde::Deserialize;
use std::collections::HashMap;

#[derive(Deserialize)]
pub struct Screen {
    pub name: String,
    /// The whole page. Otherwise a part of one, such as a sample.
    pub page: bool,
    pub sample: bool,
    pub states: Vec<State>,
}

/// One look at a screen: at the start, after a press, and so on, at one width.
#[derive(Deserialize)]
pub struct State {
    pub name: String,
    pub camera: String,
    #[serde(default)]
    pub frame: String,
    /// The frame it follows.
    #[serde(default)]
    pub from: Option<String>,
    /// On `open` and `deeper`: the name of what was pressed or pointed at.
    #[serde(default)]
    pub opener: Option<String>,
    /// On `open` and `deeper`, where the walk scrolled to reach the opener: the page as it stood then, before the press.
    #[serde(default)]
    pub was: Option<Box<State>>,
    /// On `scrolled`: where each thing that scrolls stands, and the farthest it can.
    #[serde(default)]
    pub at: HashMap<String, f64>,
    #[serde(default)]
    pub most: HashMap<String, f64>,
    /// How often the tree changed, on a frame that did not come to rest.
    pub changes: Option<u32>,
    /// The parts that changed, on a frame that did not come to rest or a `rest` whose long look saw changes.
    #[serde(default)]
    pub changing: Vec<String>,
    /// The long look: the changes in each tenth of a second of the page's time. On `rest` only.
    #[serde(default)]
    pub long: Vec<u32>,
    /// Where the last of those seconds had changes: in how many tenths there were some in the last five of ten seconds more.
    pub later: Option<u32>,
    #[serde(default)]
    pub window: Window,
    pub nodes: Vec<Read>,
}

/// The window of a frame: where the page is scrolled to.
#[derive(Deserialize, Default)]
pub struct Window {
    pub x: f64,
    pub y: f64,
}

#[derive(Deserialize)]
#[serde(default)]
#[derive(Default)]
pub struct Read {
    pub parent: Option<usize>,
    pub key: u32,
    pub tag: String,
    pub name: Option<String>,
    of: Vec<u32>,
    pub(crate) names: Vec<Named>,
    pub props: HashMap<String, String>,
    pub text: Option<String>,
    #[serde(rename = "box")]
    pub place: [f64; 4],
    pub seen: bool,
    scrolls: bool,
    pub lines: usize,
    pub path: String,
    // What the promises ask, written only where it is not the usual. See `drawn/walk.mjs`.
    /// Cuts off (`c`) or scrolls (`s`) what is in it, sideways and up and down.
    pub over: Option<[String; 2]>,
    pub pos: String,
    pub fill: bool,
    /// A line on all four sides.
    pub framed: bool,
    /// The sides of the box that are drawn, by a line or a shadow, also without a fill: `t`, `r`, `b`, `l`.
    pub edged: String,
    pub contents: bool,
    pub turned: bool,
    pub gone: bool,
    pub clear: bool,
    pub off: bool,
    pub ellipsis: bool,
    pub disabled: bool,
    /// The place that takes a press.
    pub area: Option<[f64; 4]>,
    /// That area lies under what stands beside it in the same parent.
    pub under: bool,
    /// A field's box without its padding and border.
    pub inner: Option<[f64; 4]>,
    /// On `body`: the window without scroll bars, and how far the page reaches.
    pub page: Option<[f64; 4]>,
    pub locked: Option<[bool; 2]>,
    /// On text that stands on more than one line: each line.
    pub rects: Vec<[f64; 4]>,
    /// A word that is broken so that one letter of it stands on a line.
    pub broke: Option<String>,
}

#[derive(Deserialize)]
pub(crate) struct Named {
    pub(crate) name: String,
    pub(crate) options: HashMap<String, String>,
}

/// The names React gives to attributes whose names differ in HTML.
fn option_name(attribute: &str) -> &str {
    match attribute {
        "for" => "htmlFor",
        "class" => "className",
        other => other,
    }
}

pub fn tree(screen: &Screen, state: &State, number: usize, table: &Table) -> Tree {
    let mut tree = Tree::new(screen.name.clone(), At { file: number, offset: 0 });
    tree.page = screen.page;
    // Where each thing that was read ended up. `None`: inside a component that draws all of it by itself. A reader of code
    // never sees that part, and the rules are about what the caller wrote.
    let mut ids: Vec<Option<Id>> = vec![];
    for (i, read) in state.nodes.iter().enumerate() {
        let at = At { file: number, offset: i as u32 };
        let parent = read.parent.map_or(Some(0), |p| ids[p].filter(|_| !state.nodes[p].names.iter().any(|n| table.components.get(&n.name).is_some_and(|f| f.whole))));
        // Text that is not drawn and not read out is nobody's words: a mark for another width, such as a first letter.
        let unsaid = read.text.is_some()
            && !read.seen
            && std::iter::successors(read.parent, |&p| state.nodes[p].parent).any(|p| state.nodes[p].props.get("aria-hidden").is_some_and(|v| v == "true"));
        let Some(parent) = parent.filter(|_| !unsaid) else {
            ids.push(None);
            continue;
        };
        let [x, y, w, h] = read.place;
        let drawn =
            Drawn { key: read.key, name: read.name.clone(), of: read.of.clone(), x, y, w, h, seen: read.seen, scrolls: read.scrolls, lines: read.lines, path: read.path.clone() };
        let id = if let Some(text) = &read.text {
            tree.add(parent, Kind::Text(Prop::Str(text.clone())), at)
        } else {
            let value = |v: &String| Prop::Str(v.clone());
            let shared: Vec<(String, Prop)> = read.props.iter().map(|(n, v)| (option_name(n).to_string(), value(v))).collect();
            // Two components can be one element, as a trigger and its button are. The one that draws nothing goes outside.
            let mut names: Vec<&Named> = read.names.iter().collect();
            names.sort_by_key(|n| !table.components.get(&n.name).is_some_and(|f| f.draws_nothing));
            let mut inner = parent;
            for named in &names {
                let props = shared.iter().cloned().chain(named.options.iter().map(|(n, v)| (n.clone(), value(v)))).collect();
                inner = tree.add(inner, Kind::Element { tag: named.name.clone(), ours: true, props, open: false }, at);
                tree.nodes[inner].drawn = Some(drawn.clone());
            }
            if names.is_empty() { tree.add(parent, Kind::Element { tag: read.tag.clone(), ours: false, props: shared, open: false }, at) } else { inner }
        };
        tree.nodes[id].drawn = Some(drawn);
        ids.push(Some(id));
    }
    tree
}
